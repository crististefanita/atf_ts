import type { NetworkExchange } from '@atf-ts/core';
import { publicUrl, redactJson } from './http.js';

export interface TrafficIssue { readonly sequence: number; readonly message: string }
export interface RequestEvidence {
  readonly sequence: number; readonly method: string; readonly url: string; readonly requestJson: string; readonly started: bigint;
}

export const durableTrafficOptions = Object.freeze({
  maxTotalBufferSize: 8_388_608, maxResourceBufferSize: 262_144, maxPostDataSize: 262_144, enableDurableMessages: true
});

export class TrafficJournal {
  #sequence = 0;
  #entries: NetworkExchange[] = [];
  #issues: TrafficIssue[] = [];
  #origin: string | undefined;

  capture(origin: string): void {
    this.#origin = new URL(origin).origin;
    this.#entries = [];
    this.#issues = [];
    this.#sequence += 1;
  }
  get active(): boolean { return this.#origin !== undefined; }
  marker(): number { return this.#sequence; }
  admits(url: string): boolean {
    try { return this.#origin === new URL(url).origin; } catch { return false; }
  }
  request(method: string, url: string, body?: string): RequestEvidence | undefined {
    if (!this.admits(url)) return undefined;
    return { sequence: ++this.#sequence, method: method.toUpperCase(), url: publicUrl(url), requestJson: redactJson(body), started: process.hrtime.bigint() };
  }
  finish(request: RequestEvidence, status: number, type: string, raw?: string, unavailable = false): void {
    if (!Number.isInteger(status) || status < 100 || status > 599) return;
    this.#entries.push(Object.freeze({ sequence: request.sequence, method: request.method, url: request.url, status,
      requestJson: request.requestJson, responseJson: unavailable ? '{"capture":"unavailable"}' : redactJson(raw), contentType: type,
      elapsedNanos: Number(process.hrtime.bigint() - request.started) }));
    if (this.#entries.length > 512) this.#entries.shift();
  }
  issue(sequence: number, message: string): void {
    this.#issues.push({ sequence, message });
    if (this.#issues.length > 128) this.#issues.shift();
  }
  since(marker: number): readonly NetworkExchange[] {
    return this.#entries.filter(entry => entry.sequence > marker).sort((a, b) => a.sequence - b.sequence);
  }
  diagnosticsSince(marker: number): readonly TrafficIssue[] {
    return this.#issues.filter(entry => entry.sequence > marker);
  }
}
