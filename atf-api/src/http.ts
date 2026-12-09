import { httpUrl } from '@atf-ts/core';
import type { NetworkExchange } from '@atf-ts/core';

const secret = /password|passphrase|authorization|cookie|secret|token|api[-_]?key|email|address|postal.?code|phone|first.?name|last.?name/i;
const maximum = 65_536;
const maxTimeoutMs = 2_147_483_647;

export function publicUrl(raw: string): string {
  const url = httpUrl(raw, 'Network URL');
  url.hash = '';
  for (const key of [...url.searchParams.keys()]) if (secret.test(key)) url.searchParams.set(key, '[redacted]');
  return url.href;
}

function sanitize(key: string, value: unknown, context?: { source?: string }): unknown {
  if (secret.test(key)) return '[redacted]';
  // Preserve the wire representation so a consumer can distinguish integer and decimal JSON tokens.
  const { rawJSON } = JSON as JSON & { rawJSON(source: string): object };
  return typeof value === 'number' && context?.source !== undefined ? rawJSON(context.source) : value;
}

export function redactJson(body: string | undefined): string {
  if (!body?.trim() || Buffer.byteLength(body) > maximum) return '';
  try { return JSON.stringify(JSON.parse(body, sanitize) as unknown); } catch { return ''; }
}

export type HttpResult = Omit<NetworkExchange, 'sequence'> & { readonly data: unknown };
export async function exchange(
  url: string, timeoutMs: number, request: RequestInit = {}, fetcher: typeof fetch = fetch
): Promise<HttpResult> {
  httpUrl(url, 'API URL');
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > maxTimeoutMs)
    throw new Error('API timeout must be a positive integer in milliseconds up to ' + maxTimeoutMs + '.');
  const started = process.hrtime.bigint();
  const deadline = AbortSignal.timeout(timeoutMs);
  const signal = request.signal ? AbortSignal.any([request.signal, deadline]) : deadline;
  signal.throwIfAborted();
  const response = await fetcher(url, { ...request, redirect: 'error', signal });
  const reader = response.body?.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  if (reader) {
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        length += value.byteLength;
        if (length > maximum) throw new Error('API response exceeds the 64 KiB observation budget.');
        chunks.push(value);
      }
    } finally {
      // A stream cancellation may wait for its producer. Keep the original result or rejection bounded.
      void reader.cancel().catch(() => undefined);
      reader.releaseLock();
    }
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  const type = response.headers.get('content-type') ?? '';
  const data: unknown = raw && /\bjson\b/i.test(type) ? JSON.parse(raw) as unknown : undefined;
  return Object.freeze({
    method: (request.method ?? 'GET').toUpperCase(), url: publicUrl(url), status: response.status,
    requestJson: redactJson(typeof request.body === 'string' ? request.body : undefined), responseJson: redactJson(raw),
    contentType: type, elapsedNanos: Number(process.hrtime.bigint() - started), data
  });
}
