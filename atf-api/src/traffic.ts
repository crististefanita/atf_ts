import type { NetworkExchange } from '@atf-ts/core';
import { publicUrl, redactJson } from './http.js';

export interface TrafficIssue { readonly sequence: number; readonly message: string }
export interface RequestEvidence {
  readonly sequence: number; readonly method: string; readonly url: string; readonly requestJson: string; readonly started: bigint;
}

export const chromiumNetwork = {
  enable: 'Network.enable',
  disable: 'Network.disable',
  readBody: 'Network.getResponseBody',
  events: {
    request: 'Network.requestWillBeSent',
    response: 'Network.responseReceived',
    finished: 'Network.loadingFinished',
    failed: 'Network.loadingFailed'
  }
} as const;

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
  finish(request: RequestEvidence, status: number, type: string, raw?: string, unavailable = false, elapsedNanos = Number(process.hrtime.bigint() - request.started)): void {
    if (!Number.isInteger(status) || status < 100 || status > 599) return;
    this.#entries.push(Object.freeze({ sequence: request.sequence, method: request.method, url: request.url, status,
      requestJson: request.requestJson, responseJson: unavailable ? '{"capture":"unavailable"}' : redactJson(raw), contentType: type,
      elapsedNanos }));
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

export interface NetworkEvent {
  readonly method: string;
  readonly params: {
    readonly requestId?: string;
    readonly timestamp?: number;
    readonly request?: { readonly method: string; readonly url: string; readonly postData?: string; readonly hasPostData?: boolean };
    readonly response?: { readonly status: number; readonly mimeType: string };
  };
}

interface PendingCapture {
  readonly request: RequestEvidence;
  readonly started?: number;
  ended?: number;
  status?: number;
  media: string;
  reads: number;
  metadataObservations: number;
  reading: boolean;
}

const pendingLimit = 256;
const observationLimit = 2;
const bodyLimit = 65_536;
const unavailableBody = '{"capture":"unavailable"}';

export class PassiveTraffic {
  readonly journal = new TrafficJournal();
  readonly #pending = new Map<string, PendingCapture>();

  constructor(origin: string, private readonly readBody: (id: string) => Promise<unknown>) {
    this.journal.capture(origin);
  }

  accept({ method, params }: NetworkEvent): void {
    const id = params.requestId;
    if (!id) return;
    if (method === chromiumNetwork.events.request) {
      this.track(id, params);
      return;
    }
    const current = this.#pending.get(id);
    if (!current) return;
    if (method === chromiumNetwork.events.response && params.response) {
      const { status, mimeType } = params.response;
      if (Number.isInteger(status) && status >= 100 && status <= 599) current.status = status;
      current.media = mimeType;
    } else if (method === chromiumNetwork.events.finished) {
      current.ended = params.timestamp ?? Number.NaN;
    } else if (method === chromiumNetwork.events.failed) {
      this.#pending.delete(id);
      current.ended = params.timestamp;
      this.journal.issue(current.request.sequence, 'Browser request did not complete.');
      if (current.status !== undefined) this.complete(current, undefined, true);
    }
  }

  async flush(): Promise<void> {
    for (const [id, current] of [...this.#pending]) await this.settle(id, current);
  }

  private track(id: string, { request, timestamp }: NetworkEvent['params']): void {
    const previous = this.#pending.get(id);
    this.#pending.delete(id);
    if (previous) this.journal.issue(previous.request.sequence, 'Browser reused the request ID before completion.');
    if (!request) return;
    const recorded = this.journal.request(request.method, request.url,
      request.postData ?? (request.hasPostData ? unavailableBody : undefined));
    if (!recorded) return;
    if (this.#pending.size >= pendingLimit) throw new Error('Pending traffic capture exceeded its budget.');
    this.#pending.set(id, { request: recorded, started: timestamp, media: '', reads: 0, metadataObservations: 0, reading: false });
  }

  private async settle(id: string, current: PendingCapture): Promise<void> {
    if (this.#pending.get(id) !== current || current.ended === undefined || current.reading) return;
    if (current.status === undefined) {
      if (++current.metadataObservations >= observationLimit) {
        this.#pending.delete(id);
        this.journal.issue(current.request.sequence, 'Browser response metadata was unavailable.');
      }
      return;
    }
    let body: string | undefined;
    let unavailable = false;
    if (/\bjson\b/i.test(current.media)) {
      current.reads += 1;
      current.reading = true;
      try { body = decodeOriginal(await this.readBody(id)); }
      catch { unavailable = true; }
      finally { current.reading = false; }
    }
    if (this.#pending.get(id) !== current || (unavailable && current.reads < observationLimit)) return;
    this.#pending.delete(id);
    if (unavailable) this.journal.issue(current.request.sequence, 'Browser response body could not be retained.');
    this.complete(current, body, unavailable);
  }

  private complete(current: PendingCapture, body: string | undefined, unavailable: boolean): void {
    if (current.status === undefined) return;
    const elapsed = current.started !== undefined && current.ended !== undefined
      && Number.isFinite(current.started) && Number.isFinite(current.ended)
      ? Math.max(0, Math.round((current.ended - current.started) * 1_000_000_000)) : undefined;
    this.journal.finish(current.request, current.status, current.media, body, unavailable, elapsed);
  }
}

function decodeOriginal(result: unknown): string {
  if (!result || typeof result !== 'object' || !('body' in result) || typeof result.body !== 'string')
    throw new Error('Original response body is absent.');
  if ('base64Encoded' in result && result.base64Encoded === true) {
    if (result.body.length > Math.ceil(bodyLimit / 3) * 4 || !/^[A-Za-z0-9+/]*={0,2}$/.test(result.body) || result.body.length % 4)
      throw new Error('Invalid original base64 body.');
    const original = Buffer.from(result.body, 'base64');
    if (original.length > bodyLimit) throw new Error('Original response exceeds the evidence budget.');
    return new TextDecoder('utf-8', { fatal: true }).decode(original);
  }
  if (Buffer.byteLength(result.body) > bodyLimit) throw new Error('Original response exceeds the evidence budget.');
  return result.body;
}
