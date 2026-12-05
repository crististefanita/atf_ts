import { spawn, spawnSync } from 'node:child_process';
import type { ChildProcessWithoutNullStreams } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { delimiter, join } from 'node:path';
import { createInterface } from 'node:readline';
import { once } from 'node:events';

const jar = 'atf-reporting-1.0.0-j31.jar';
type JsonObject = Record<string, unknown>;
interface Reply { id: number; ok: boolean; data?: JsonObject; result?: JsonObject; error?: string }

export class JavaReportTransport {
  #child: ChildProcessWithoutNullStreams;
  #id = 0;
  #closing = false;
  #tail: Promise<unknown> = Promise.resolve();
  #pending: { id: number; resolve: (value: JsonObject) => void; reject: (problem: Error) => void } | undefined;
  #failure: Error | undefined;
  #stderr = '';

  constructor(root: string, private readonly timeoutMs: number) {
    this.#child = spawn(javaCommand(), ['-cp', classpath(root), 'com.atf.reporting.bridge.Bridge'], { cwd: root, windowsHide: true });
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
    if (hello.protocol !== 1 || hello.coordinate !== 'atf.api:atf-reporting:1.0.0-j31' || hello.jarSha256 !== expected)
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
    if (!pending || pending.id !== reply.id || typeof reply.ok !== 'boolean') {
      this.fail(new Error('Reporting bridge reply has an unexpected id or outcome.'));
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
  }

  send(op: string, payload: JsonObject = {}): Promise<JsonObject> {
    const task = this.#tail.then(async () => {
      if (this.#failure) throw this.#failure;
      if (this.#closing) throw new Error('Reporting bridge is closed.');
      const id = ++this.#id;
      const renderBudgetMs = ['flush', 'audit', 'close'].includes(op) ? Math.max(120_000, this.timeoutMs) : this.timeoutMs;
      const timer = setTimeout(() => {
        this.fail(new Error('Reporting bridge timed out during ' + op));
        this.#child.kill();
      }, renderBudgetMs);
      try {
        return await new Promise<JsonObject>((resolve, reject) => {
          this.#pending = { id, resolve, reject };
          this.#child.stdin.write(JSON.stringify({ version: 1, id, op, payload }) + '\n', 'utf8');
        });
      } finally { clearTimeout(timer); }
    });
    this.#tail = task.catch(() => undefined);
    return task;
  }

  async dispose(): Promise<void> {
    if (this.#closing) return;
    this.#closing = true;
    if (this.#child.exitCode !== null || this.#child.signalCode !== null) return;
    this.#child.stdin.end();
    const timer = setTimeout(() => this.#child.kill(), this.timeoutMs);
    try { await once(this.#child, 'close'); } finally { clearTimeout(timer); }
  }
}

export function inspectPublishedExtent(root: string, directory: string): readonly string[] {
  const result = spawnSync(javaCommand(), ['-cp', classpath(root), 'com.atf.reporting.bridge.PublishedEvidenceAudit', directory], {
    cwd: root, encoding: 'utf8', windowsHide: true, timeout: 120_000
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error('Cannot inspect original published Extent evidence: ' + result.stderr.trim());
  const findings: unknown = JSON.parse(result.stdout);
  if (!Array.isArray(findings) || !findings.every(finding => typeof finding === 'string'))
    throw new Error('The publication auditor returned an invalid response.');
  return findings;
}

function classpath(root: string): string {
  const target = join(root, 'atf-reporting', 'bridge', 'target');
  const bridge = join(target, 'classes');
  const dependencies = join(target, 'lib');
  if (!existsSync(bridge) || !existsSync(dependencies)) throw new Error('Build the Java reporting bridge with npm run build:bridges.');
  return [bridge, join(root, 'lib', jar), ...readdirSync(dependencies).filter(name => name.endsWith('.jar') && name !== jar).sort()
    .map(name => join(dependencies, name))].join(delimiter);
}

export function javaCommand(): string {
  return process.env.JAVA_HOME
    ? join(process.env.JAVA_HOME, 'bin', process.platform === 'win32' ? 'java.exe' : 'java') : 'java';
}
