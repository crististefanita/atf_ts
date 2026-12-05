export type Outcome = 'PASS' | 'FAIL' | 'SKIP';
export interface Comparison {
  readonly name: string;
  readonly expected: string;
  readonly actual: string;
  readonly passed: boolean;
}

export function compare(name: string, expected: unknown, actual: unknown): Comparison {
  if (!name.trim()) throw new Error('A comparison requires a name.');
  return Object.freeze({ name, expected: String(expected), actual: String(actual), passed: Object.is(expected, actual) });
}

export interface ElementState {
  readonly count: number;
  readonly visible: boolean;
  readonly enabled: boolean;
  readonly readOnly: boolean;
  readonly selected: boolean;
  readonly selectedText: string;
  readonly display: string;
  readonly visibility: string;
  readonly text: string;
  readonly value: string;
  readonly href: string;
}

export const ABSENT: ElementState = Object.freeze({
  count: 0, visible: false, enabled: false, readOnly: false, selected: false,
  selectedText: '', display: '', visibility: '', text: '', value: '', href: ''
});

export interface NetworkExchange {
  readonly method: string;
  readonly url: string;
  readonly status: number;
  readonly requestJson: string;
  readonly responseJson: string;
  readonly contentType: string;
  readonly elapsedNanos: number;
  readonly sequence: number;
}

export interface NetworkValidation {
  readonly exchange: NetworkExchange;
  readonly comparisons: readonly Comparison[];
}

export interface UiAuditEvent {
  readonly kind: 'ACTION' | 'VALIDATION' | 'FAILURE';
  readonly title: string;
  readonly target?: string;
  readonly comparisons?: readonly Comparison[];
  readonly screenshot?: Uint8Array;
  readonly elapsedNanos?: number;
  readonly failure?: Error;
  readonly exchanges?: readonly NetworkValidation[];
}

export type UiAuditSink = (event: UiAuditEvent) => Promise<void>;
export function toError(failure: unknown): Error {
  return failure instanceof Error ? failure : new Error(String(failure));
}

export function suppress(primary: Error, failure: unknown): void {
  const error = toError(failure);
  if (error === primary) return;
  const current = primary as Error & { suppressed?: Error[] };
  (current.suppressed ??= []).push(error);
}
