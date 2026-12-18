import { execFile, spawn, spawnSync } from 'node:child_process';
import type { ChildProcessWithoutNullStreams } from 'node:child_process';
import { createHash } from 'node:crypto';
import { accessSync, constants, existsSync, readFileSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { basename, delimiter, join, resolve } from 'node:path';
import { createInterface } from 'node:readline';

const jar = 'atf-reporting-1.0.0-j35.jar';
const renderOperations = new Set(['flush', 'audit', 'close']);
const terminationBudgetMs = 5_000;
const windowsTreeBudgetMs = 20_000;
const publicationAuditBudgetMs = 120_000;
type JsonObject = Record<string, unknown>;
interface Reply { id: number; ok: boolean; data?: JsonObject; result?: JsonObject; error?: string }
interface BridgeCommand { executable: string; args: readonly string[] }
interface PendingReply {
  id: number;
  deadline: number;
  expired: Error;
  resolve: (value: JsonObject) => void;
  reject: (problem: Error) => void;
}

export class JavaReportTransport {
  #child: ChildProcessWithoutNullStreams;
  #id = 0;
  #closing = false;
  #tail: Promise<unknown> = Promise.resolve();
  #pending: PendingReply | undefined;
  #failure: Error | undefined;
  #stderr = '';
  #closed: Promise<void>;
  #termination: Promise<void> | undefined;
  #disposal: Promise<void> | undefined;

  constructor(root: string, private readonly timeoutMs: number, command?: BridgeCommand,
    private readonly finalizeTimeoutMs = 240_000) {
    if (![timeoutMs, finalizeTimeoutMs].every(budget => Number.isInteger(budget) && budget > 0 && budget <= 2_147_483_647))
      throw new Error('REPORT-DEADLINE: Use a positive deadline within the Node timer range.');
    const bridge = command ?? { executable: javaCommand(), args: ['-cp', classpath(root), 'com.atf.reporting.bridge.Bridge'] };
    this.#child = spawn(bridge.executable, bridge.args, { cwd: root, windowsHide: true, detached: process.platform !== 'win32' });
    this.#closed = new Promise(resolve => this.#child.once('close', () => resolve()));
    const output = createInterface({ input: this.#child.stdout });
    output.on('line', line => this.accept(line));
    this.#child.stderr.setEncoding('utf8').on('data', (text: string) => { this.#stderr = (this.#stderr + text).slice(-4096); });
    this.#child.on('error', error => this.fail(error));
    this.#child.on('exit', (code, signal) => {
      if (!this.#closing || this.#pending)
        this.fail(new Error('Reporting bridge exited (' + (code ?? signal) + '). ' + this.#stderr.trim()));
    });
    this.#child.stdin.on('error', error => this.fail(error));
  }

  async verify(root: string): Promise<void> {
    const hello = await this.send('hello');
    const expected = createHash('sha256').update(readFileSync(join(root, 'lib', jar))).digest('hex');
    if (hello.protocol !== 1 || hello.coordinate !== 'atf.api:atf-reporting:1.0.0-j35' || hello.jarSha256 !== expected)
      throw new Error('The active renderer differs from the pinned Reporting JAR.');
  }

  private accept(line: string): void {
    let reply: Reply;
    try { reply = JSON.parse(line) as Reply; }
    catch {
      this.fail(new Error('Reporting bridge sent an invalid protocol message.'));
      return;
    }
    const pending = this.#pending;
    if (!pending || !reply || pending.id !== reply.id || typeof reply.ok !== 'boolean') {
      this.fail(new Error('Reporting bridge reply has an unexpected id or outcome.'));
      return;
    }
    if (performance.now() >= pending.deadline) {
      this.fail(pending.expired);
      return;
    }
    this.#pending = undefined;
    if (reply.ok) pending.resolve(reply.result ?? reply.data ?? {});
    else pending.reject(new Error('Reporting bridge rejected the operation: ' + reply.error));
  }

  private fail(error: Error): void {
    this.#failure ??= error;
    const pending = this.#pending;
    this.#pending = undefined;
    pending?.reject(this.#failure);
    // Disposal observes any failure to terminate without replacing the original protocol error.
    void this.stopBridge().catch(() => undefined);
  }

  send(op: string, payload: JsonObject = {}): Promise<JsonObject> {
    if (this.#failure) return Promise.reject(this.#failure);
    if (this.#closing) return Promise.reject(new Error('Reporting bridge is closed.'));
    const budget = renderOperations.has(op) ? this.finalizeTimeoutMs : this.timeoutMs;
    const deadline = performance.now() + budget;
    const expired = new Error('REPORT-DEADLINE: ' + op + ' exceeded its queue and response budget of ' + budget + ' ms.');
    let activeId: number | undefined;
    let timer: NodeJS.Timeout;
    const expiration = new Promise<JsonObject>((_, reject) => {
      timer = setTimeout(() => {
        if (activeId !== undefined && this.#pending?.id === activeId) this.fail(expired);
        reject(expired);
      }, budget);
    });
    const task = this.#tail.then(async () => {
      if (this.#failure) throw this.#failure;
      if (this.#closing) throw new Error('Reporting bridge is closed.');
      if (performance.now() >= deadline) throw expired;
      const id = ++this.#id;
      const request = JSON.stringify({ version: 1, id, op, payload }) + '\n';
      if (performance.now() >= deadline) throw expired;
      activeId = id;
      return new Promise<JsonObject>((resolve, reject) => {
        this.#pending = { id, deadline, expired, resolve, reject };
        this.#child.stdin.write(request, 'utf8', failure => {
          if (failure) this.fail(failure);
        });
      });
    });
    this.#tail = task.catch(() => undefined);
    return Promise.race([task, expiration]).finally(() => clearTimeout(timer));
  }

  dispose(): Promise<void> {
    return this.#disposal ??= this.releaseBridge();
  }

  private async releaseBridge(): Promise<void> {
    this.#closing = true;
    if (this.#termination) return this.#termination;
    this.#child.stdin.end();
    if (!await this.waitForClose(this.timeoutMs)) return this.stopBridge();
    return this.#termination;
  }

  private stopBridge(): Promise<void> {
    return this.#termination ??= this.terminateAndWait();
  }

  private async terminateAndWait(): Promise<void> {
    try {
      await terminateProcessTree(this.#child);
      if (!await this.waitForClose(terminationBudgetMs))
        throw new Error('The bridge did not close its streams.');
    } catch (problem) {
      this.#child.kill('SIGKILL');
      throw new Error('REPORT-TREE: Could not confirm release of the owned bridge process tree.', { cause: problem });
    }
  }

  private async waitForClose(budget: number): Promise<boolean> {
    let timer: NodeJS.Timeout;
    const expired = new Promise<false>(resolve => { timer = setTimeout(() => resolve(false), budget); });
    return Promise.race([this.#closed.then(() => true), expired]).finally(() => clearTimeout(timer));
  }
}

async function terminateProcessTree(child: ChildProcessWithoutNullStreams): Promise<void> {
  const pid = child.pid;
  if (!pid) return;
  if (process.platform !== 'win32') {
    try { process.kill(-pid, 'SIGKILL'); }
    catch (problem) { if ((problem as NodeJS.ErrnoException).code !== 'ESRCH') throw problem; }
    return;
  }
  if (child.exitCode !== null || child.signalCode !== null) return;
  const systemRoot = process.env.SystemRoot;
  const taskkill = systemRoot ? join(systemRoot, 'System32', 'taskkill.exe') : 'taskkill.exe';
  return new Promise((resolve, reject) => {
    execFile(taskkill, ['/PID', String(pid), '/T', '/F'], { windowsHide: true, timeout: windowsTreeBudgetMs }, error => {
      if (error) reject(error);
      else resolve();
    });
  });
}

export function inspectPublishedExtent(root: string, directory: string, executable = javaCommand()): readonly string[] {
  const run = basename(resolve(root, directory));
  const result = spawnSync(executable, ['-cp', classpath(root), 'com.atf.reporting.bridge.PublishedEvidenceAudit', directory], {
    cwd: root, encoding: 'utf8', windowsHide: true, timeout: publicationAuditBudgetMs
  });
  if (result.error && 'code' in result.error && result.error.code === 'ETIMEDOUT')
    throw new Error(`EXTENT-VERIFY-TIMEOUT: ${run} exceeded ${publicationAuditBudgetMs / 1000}s during offline verification. Rerun the catalog check against the same report.`, { cause: result.error });
  if (result.error)
    throw new Error(`EXTENT-VERIFY-PROCESS: Cannot start or read the verifier for ${run}: ${result.error.message}`, { cause: result.error });
  if (result.status !== 0)
    throw new Error(`EXTENT-VERIFY-PROCESS: The verifier failed for ${run}: ${result.stderr.trim() || result.signal || result.status}`);
  const findings: unknown = JSON.parse(result.stdout);
  if (!Array.isArray(findings) || !findings.every(finding => typeof finding === 'string'))
    throw new Error('The publication auditor returned an invalid response.');
  return findings;
}

function classpath(root: string): string {
  return publicationVerifierPaths(root).join(delimiter);
}

export function publicationVerifierPaths(root: string): readonly string[] {
  const target = join(root, 'atf-reporting', 'bridge', 'target');
  const bridge = join(target, 'classes');
  const dependencies = join(target, 'lib');
  if (!existsSync(bridge) || !existsSync(dependencies)) throw new Error('Build the Java reporting bridge with npm run build:bridges.');
  return [bridge, join(root, 'lib', jar), ...readdirSync(dependencies).filter(name => name.endsWith('.jar') && name !== jar).sort()
    .map(name => join(dependencies, name))];
}

export function resolvePublicationVerifier(): string {
  if (process.env.JAVA_HOME) return realpathSync(javaCommand());
  const name = process.platform === 'win32' ? 'java.exe' : 'java';
  for (const directory of (process.env.PATH ?? '').split(delimiter).filter(Boolean)) {
    const candidate = join(directory, name);
    try {
      accessSync(candidate, constants.X_OK);
      if (statSync(candidate).isFile()) return realpathSync(candidate);
    } catch (problem) {
      if (!['ENOENT', 'ENOTDIR', 'EACCES', 'EPERM'].includes((problem as NodeJS.ErrnoException).code ?? '')) {
        throw problem;
      }
    }
  }
  throw new Error('Set JAVA_HOME or PATH to the Java executable for the Extent verifier.');
}

function javaCommand(): string {
  return process.env.JAVA_HOME
    ? join(process.env.JAVA_HOME, 'bin', process.platform === 'win32' ? 'java.exe' : 'java') : 'java';
}
