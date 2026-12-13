import { writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { suppress, toError } from '@atf-ts/core';
import type { Outcome, RunConfiguration, UiAuditEvent } from '@atf-ts/core';
import { JavaReportTransport } from './transport.js';

export { inspectPublishedExtent, publicationVerifierPaths, resolvePublicationVerifier } from './transport.js';

export interface CaseIdentity { readonly testClass: string; readonly testPackage: string; readonly title: string; readonly method: string }
export interface InvocationTiming {
  identity: string;
  acquireMillis: number;
  prepareMillis: number;
  releaseMillis: number;
  releaseStatus: 'NOT_ACQUIRED' | 'RELEASED' | 'DEFERRED' | 'FAILED';
}

export class ReportRun {
  #active: ReportCase | undefined;
  #opening: Promise<ReportCase> | undefined;
  #disposal: Promise<void> | undefined;
  readonly #invocations: InvocationTiming[] = [];
  private constructor(private readonly transport: JavaReportTransport, readonly path: string,
    private readonly config: RunConfiguration, private readonly reportOpenMillis: number) {}

  static async open(config: RunConfiguration, suite: string): Promise<ReportRun> {
    const started = performance.now();
    const transport = new JavaReportTransport(config.root, Math.max(30_000, config.timeoutMs), undefined,
      config.reportFinalizeTimeoutMs);
    try {
      await transport.verify(config.root);
      const opened = await transport.send('open', { root: config.root, engine: config.engine, headless: config.headless,
        timeoutNanos: config.timeoutMs * 1_000_000, width: config.width, height: config.height,
        baseUrl: config.baseUrl, directory: config.reportDirectory, suite });
      if (typeof opened.path !== 'string') throw new Error('The Reporting bridge did not return the output path.');
      return new ReportRun(transport, opened.path, config, performance.now() - started);
    } catch (problem) {
      const failure = toError(problem);
      try { await transport.dispose(); } catch (secondary) { suppress(failure, secondary); }
      throw failure;
    }
  }

  async openCase(identity: CaseIdentity): Promise<ReportCase> {
    if (this.#disposal || this.#opening || this.#active && !this.#active.finished)
      throw new Error('Finish the active invocation before opening another case.');
    this.#opening = this.transport.send('case', { ...identity }).then(() => {
      this.#active = new ReportCase(this.transport);
      return this.#active;
    });
    try { return await this.#opening; }
    finally { this.#opening = undefined; }
  }
  recordLifecycle(timing: InvocationTiming): void { this.#invocations.push({ ...timing }); }
  async flush(): Promise<void> { await this.transport.send('flush'); }
  async audit(path = this.path): Promise<Record<string, unknown>> { return this.transport.send('audit', { path: resolve(this.config.root, path) }); }
  close(): Promise<void> { return this.#disposal ??= this.release(); }
  private async release(): Promise<void> {
    const started = performance.now();
    let primary: Error | undefined;
    try { await this.#opening; } catch (failure) { primary = toError(failure); }
    try {
      if (this.#active && !this.#active.finished) await this.#active.abandon();
      await this.transport.send('close');
    } catch (failure) { if (primary) suppress(primary, failure); else primary = toError(failure); }
    try { await this.transport.dispose(); }
    catch (failure) { if (!primary) throw failure; suppress(primary, failure); }
    if (primary) throw primary;
    if (this.#invocations.length) await writeFile(join(dirname(this.path), 'lifecycle.json'), JSON.stringify({
      schemaVersion: 2, engine: this.config.engine, clock: 'performance.now',
      reportOpenMillis: this.reportOpenMillis, reportCloseMillis: performance.now() - started,
      invocations: this.#invocations
    }, null, 2) + '\n', { flag: 'wx' });
  }
}

export class ReportCase {
  #outcome: Outcome | undefined;
  #cleaning = false;
  constructor(private readonly transport: JavaReportTransport) {}
  get finished(): boolean { return this.#outcome !== undefined; }
  async beginPreparation(browser: string) { await this.transport.send('begin-preparation', { browser }); }
  async completePreparation() { await this.transport.send('complete-preparation'); }
  async accept(event: UiAuditEvent) {
    await this.transport.send('event', {
      kind: event.kind, title: event.title, target: event.target || event.title,
      comparisons: event.comparisons ?? [], screenshot: Buffer.from(event.screenshot ?? []).toString('base64'),
      elapsedNanos: event.elapsedNanos ?? 0, failure: event.failure ? describe(event.failure) : undefined,
      exchanges: (event.exchanges ?? []).map(row => ({ ...row.exchange, comparisons: row.comparisons }))
    });
  }
  async failure(title: string, failure: Error, screenshot?: Uint8Array) {
    await this.transport.send('failure', { title, failure: describe(failure), screenshot: Buffer.from(screenshot ?? []).toString('base64') });
  }
  async skip(reason: string) { await this.transport.send('skip', { reason }); }
  async cleanup(outcome: Outcome) {
    await this.transport.send('cleanup', { outcome });
    this.#cleaning = true;
  }
  async released(browser: string) { await this.transport.send('released', { browser }); }
  async finish(outcome: Outcome): Promise<Outcome> {
    if (this.#outcome) return this.#outcome;
    const response = await this.transport.send('finish', { outcome });
    if (response.outcome !== 'PASS' && response.outcome !== 'FAIL' && response.outcome !== 'SKIP')
      throw new Error('The Reporting bridge did not return a valid test verdict.');
    return (this.#outcome = response.outcome);
  }
  async abandon(): Promise<void> {
    await this.failure('Invocation was not completed', new Error('A report case requires a terminal outcome.'));
    if (!this.#cleaning) await this.cleanup('FAIL');
    await this.finish('FAIL');
  }
}

function describe(error: Error): string {
  const hidden = (error as Error & { suppressed?: Error[] }).suppressed;
  return [error.stack ?? error.message, ...(hidden ?? []).map(next => 'Suppressed: ' + next.message)].join('\n');
}
