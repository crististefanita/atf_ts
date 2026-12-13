import { AsyncLocalStorage } from 'node:async_hooks';
import { setTimeout as pause } from 'node:timers/promises';
import { suppress, toError } from '@atf-ts/core';
import type { Comparison, NetworkValidation, UiAuditSink } from '@atf-ts/core';
import type { UiEngine } from './engine.js';

type Observation = { expired: boolean };
class ObservationDeadline extends Error {}

export class UiActions {
  #scope = new AsyncLocalStorage<Observation>();
  #pending = new Set<Promise<unknown>>();
  #retired = false;
  #released: Promise<void> | undefined;
  #deferred = false;

  constructor(readonly engine: UiEngine, readonly sink: UiAuditSink, readonly timeoutMs: number) {
    if (!Number.isSafeInteger(timeoutMs) || timeoutMs <= 0) throw new Error('UI timeout must be a positive integer in milliseconds.');
  }

  open(url: string): Promise<void> { return this.action('Open page', url, () => this.engine.navigate(url)); }
  click(title: string, selector: string): Promise<void> { return this.action(title, selector, () => this.engine.click(selector)); }
  fill(title: string, selector: string, value: string): Promise<void> { return this.action(title, selector, () => this.engine.fill(selector, value)); }
  select(title: string, selector: string, label: string): Promise<void> { return this.action(title, selector, () => this.engine.select(selector, label)); }
  readText(title: string, selector: string): Promise<string> {
    return this.#scope.getStore() ? this.call(() => this.engine.text(selector)) : this.action(title, selector, () => this.engine.text(selector));
  }
  observe(selector: string) { return this.call(() => this.engine.observe(selector)); }
  currentUrl() { return this.call(() => this.engine.currentUrl()); }
  captureTraffic(origin: string): Promise<void> {
    this.requireOutsideObservation();
    return this.call(() => this.engine.captureTraffic(origin));
  }
  trafficMarker() { return this.call(() => this.engine.trafficMarker()); }
  trafficSince(marker: number) { return this.call(() => this.engine.trafficSince(marker)); }
  trafficDiagnosticsSince(marker: number) { return this.call(() => this.engine.trafficDiagnosticsSince(marker)); }

  private requireOutsideObservation(): void {
    if (this.#scope.getStore()) throw new Error('Observation callbacks may only use read operations.');
  }

  private async call<T>(operation: () => Promise<T>): Promise<T> {
    if (this.#retired || this.#scope.getStore()?.expired) throw new Error('Browser invocation has been retired.');
    if (this.#pending.size > 0) throw new Error('Browser operations for an invocation must run sequentially.');
    const pending = operation();
    this.#pending.add(pending);
    try { return await pending; } finally { this.#pending.delete(pending); }
  }

  private async action<T>(title: string, target: string, operation: () => Promise<T>): Promise<T> {
    this.requireOutsideObservation();
    const started = process.hrtime.bigint();
    let result: T;
    try {
      result = await this.call(operation);
    } catch (problem) {
      const failure = toError(problem);
      await this.recordFailure(title, failure, { target });
      throw failure;
    }
    await this.sink({ kind: 'ACTION', title, target, elapsedNanos: Number(process.hrtime.bigint() - started) });
    return result;
  }

  async await<T>(
    title: string, target: string, observation: () => Promise<T>, condition: (value: T) => boolean, expected = 'Readiness condition is satisfied'
  ): Promise<T> {
    this.requireOutsideObservation();
    const started = process.hrtime.bigint();
    const scope = { expired: false };
    let observed = 'No observation returned';
    let timer: ReturnType<typeof setTimeout> | undefined;
    const wait = this.#scope.run(scope, async () => {
      while (!scope.expired) {
        const value = await observation();
        if (scope.expired) break;
        observed = summarize(value);
        if (condition(value)) return value;
        await pause(50);
      }
      throw new ObservationDeadline(title + ' exceeded the configured UI observation budget.');
    });
    try {
      const deadline = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          scope.expired = true;
          if (this.#pending.size > 0) this.#retired = true;
          reject(new ObservationDeadline(title + ' exceeded the configured UI observation budget.'));
        }, this.timeoutMs);
      });
      return await Promise.race([wait, deadline]);
    } catch (problem) {
      const failure = toError(problem);
      await this.recordFailure(title, failure, { target, comparisons: [{ name: title, expected, actual: observed, passed: false }],
        elapsedNanos: Number(process.hrtime.bigint() - started) });
      throw failure;
    } finally { clearTimeout(timer); scope.expired = true; }
  }

  async validate(title: string, comparisons: readonly Comparison[], exchanges: readonly NetworkValidation[] = []): Promise<void> {
    this.requireOutsideObservation();
    if (comparisons.length + exchanges.length === 0 || exchanges.some(validation => validation.comparisons.length === 0))
      throw new Error('Validation requires explicit named comparisons.');
    const failed = [...comparisons, ...exchanges.flatMap(validation => validation.comparisons)].filter(row => !row.passed);
    const rejection = failed.length ? new Error(title + ': ' + failed.map(row => row.name).join(', ')) : undefined;
    let screenshot: Uint8Array | undefined;
    try {
      screenshot = rejection ? await this.captureFailureImage() : await this.call(() => this.engine.screenshot());
    } catch (problem) {
      if (!rejection) throw problem;
      suppress(rejection, problem);
    }
    try {
      await this.sink({ kind: 'VALIDATION', title, comparisons, exchanges, screenshot });
    } catch (problem) {
      if (!rejection) throw problem;
      suppress(rejection, problem);
    }
    if (rejection) throw rejection;
  }

  async recordFailure(title: string, failure: Error, fields: {
    target?: string; comparisons?: readonly Comparison[]; elapsedNanos?: number; screenshot?: Uint8Array
  } = {}): Promise<void> {
    try { await this.sink({ kind: 'FAILURE', title, failure, ...fields }); }
    catch (secondary) { suppress(failure, secondary); }
  }

  async captureFailureImage(): Promise<Uint8Array | undefined> {
    return this.#retired ? undefined : this.call(() => this.engine.screenshot());
  }

  async release(onDeferredFailure: (failure: unknown) => void = () => undefined): Promise<boolean> {
    if (this.#released) {
      if (this.#deferred) return false;
      await this.#released;
      return true;
    }
    this.#retired = true;
    this.#deferred = this.#pending.size > 0;
    this.#released = Promise.allSettled([...this.#pending]).then(() => this.engine.close());
    if (this.#deferred) {
      void this.#released.catch(onDeferredFailure);
      return false;
    }
    await this.#released;
    return true;
  }
}

function summarize(value: unknown): string {
  if (Array.isArray(value)) return value.length + ' matching observations';
  if (value && typeof value === 'object') {
    const state = value as { visible?: boolean; count?: number };
    return state.count === undefined ? 'Observed object' : 'Matches: ' + state.count + ', visible: ' + state.visible;
  }
  return String(value).slice(0, 120);
}
