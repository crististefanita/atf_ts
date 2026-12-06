import { resolve } from 'node:path';
import { suppress, toError } from '@atf-ts/core';
import type { Outcome, RunConfiguration, UiAuditEvent } from '@atf-ts/core';
import { JavaReportTransport } from './transport.js';

export { inspectPublishedExtent, publicationVerifierPaths, resolvePublicationVerifier } from './transport.js';

export interface CaseIdentity { readonly testClass: string; readonly testPackage: string; readonly title: string; readonly method: string }

export class ReportRun {
  #active: ReportCase | undefined;
  #closed = false;
  private constructor(private readonly transport: JavaReportTransport, readonly path: string, private readonly root: string) {}

  static async open(config: RunConfiguration, suite: string): Promise<ReportRun> {
    const transport = new JavaReportTransport(config.root, Math.max(30_000, config.timeoutMs));
    try {
      await transport.verify(config.root);
      const opened = await transport.send('open', { root: config.root, engine: config.engine, headless: config.headless,
        timeoutNanos: config.timeoutMs * 1_000_000, width: config.width, height: config.height,
        baseUrl: config.baseUrl, directory: config.reportDirectory, suite });
      if (typeof opened.path !== 'string') throw new Error('The Reporting bridge did not return the output path.');
      return new ReportRun(transport, opened.path, config.root);
    } catch (problem) {
      const failure = toError(problem);
      try { await transport.dispose(); } catch (secondary) { suppress(failure, secondary); }
      throw failure;
    }
  }

  async openCase(identity: CaseIdentity): Promise<ReportCase> {
    if (this.#closed || this.#active && !this.#active.finished) throw new Error('Finish the active invocation before opening another case.');
    await this.transport.send('case', { ...identity });
    this.#active = new ReportCase(this.transport);
    return this.#active;
  }
  async flush(): Promise<void> { await this.transport.send('flush'); }
  async audit(path = this.path): Promise<Record<string, unknown>> { return this.transport.send('audit', { path: resolve(this.root, path) }); }
  async close(): Promise<void> {
    if (this.#closed) return;
    this.#closed = true;
    let primary: Error | undefined;
    try {
      if (this.#active && !this.#active.finished) await this.#active.abandon();
      await this.transport.send('close');
    } catch (failure) { primary = toError(failure); }
    try { await this.transport.dispose(); }
    catch (failure) { if (!primary) throw failure; suppress(primary, failure); }
    if (primary) throw primary;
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
