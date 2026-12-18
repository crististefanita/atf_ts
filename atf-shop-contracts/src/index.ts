import { compare } from '@atf-ts/core';
import type { Comparison, NetworkExchange, NetworkValidation } from '@atf-ts/core';

export interface OrderExpectation { readonly unit: number; readonly quantity: number; readonly total: number }

function cents(raw: string): number | undefined {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(raw.trim());
  if (!match) return undefined;
  const amount = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
  return Number.isSafeInteger(amount) ? amount : undefined;
}

export function orderExpectation(price: string, quantity: number): OrderExpectation {
  const unit = cents(price);
  if (!unit || !Number.isSafeInteger(quantity) || quantity <= 0 || !Number.isSafeInteger(unit * quantity))
    throw new Error('Order price and quantity must be positive with an exact decimal total.');
  return Object.freeze({ unit, quantity, total: unit * quantity });
}

export function invoice(confirmation: string): string {
  const matches = [...confirmation.matchAll(/(?<![\p{L}\p{N}_-])INV-\S+/gu)];
  const token = matches[0]?.[0].replace(/[.,;:!?]+$/, '') ?? '';
  return matches.length === 1 && /^INV-[\p{L}\p{N}_-]+$/u.test(token) ? token : '';
}

export function money(name: string, expected: number, actual: string): Comparison {
  const printed = actual.trim();
  const price = printed.slice(1);
  return { name, expected: '$' + (expected / 100).toFixed(2), actual,
    passed: printed.startsWith('$') && price === price.trimStart() && cents(price) === expected };
}

export function matches(name: string, expected: string, actual: unknown, passes: boolean): Comparison {
  return { name, expected, actual: String(actual ?? ''), passed: passes };
}

function row(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
function json(value: string): Record<string, unknown> {
  return row(value ? JSON.parse(value) as unknown : undefined);
}
function cartJson(value: string): Record<string, unknown> {
  return row(value ? JSON.parse(value, (key, member: unknown, context?: { source?: string }): unknown => {
    if (key !== 'quantity' || typeof member !== 'number') return member;
    const source = context?.source ?? '';
    return /^-?(?:0|[1-9]\d*)$/.test(source) && Number.isSafeInteger(member) ? member : source;
  }) as unknown : undefined);
}
function list(value: unknown): Record<string, unknown>[] { return Array.isArray(value) ? value.map(row) : []; }
function text(value: unknown): string { return typeof value === 'string' || typeof value === 'number' ? String(value) : ''; }
function response(exchange: NetworkExchange, status?: number): Comparison[] {
  return [
    matches('API HTTP status', status?.toString() ?? 'HTTP 2xx', exchange.status,
      status === undefined ? exchange.status >= 200 && exchange.status < 300 : exchange.status === status),
    matches('API response content type', 'application/json', exchange.contentType, /application\/json/i.test(exchange.contentType))
  ];
}

export const shopApi = {
  search(exchange: NetworkExchange, name: string, id: string): NetworkValidation {
    const query = json(exchange.requestJson).q ?? new URL(exchange.url).searchParams.get('q');
    const found = list(json(exchange.responseJson).data).some(item => text(item.id) === id && item.name === name);
    return { exchange, comparisons: [...response(exchange, 200), compare('API search query', name, text(query)),
      matches('API selected product belongs to search', name + ' / ' + id, found ? name + ' / ' + id : 'missing from search result', found)] };
  },
  product(exchange: NetworkExchange, name: string, id: string): NetworkValidation {
    const detail = json(exchange.responseJson);
    return { exchange, comparisons: [...response(exchange, 200), compare('API product id', id, text(detail.id)),
      compare('API product name', name, text(detail.name))] };
  },
  registration(exchange: NetworkExchange): NetworkValidation {
    return { exchange, comparisons: [...response(exchange),
      compare('Registration request route', 'POST /users/register', exchange.method + ' ' + new URL(exchange.url).pathname)] };
  },
  login(exchange: NetworkExchange): NetworkValidation {
    const body = json(exchange.responseJson);
    const present = ['access_token', 'accessToken', 'token'].some(key => body[key] === '[redacted]');
    return { exchange, comparisons: [...response(exchange, 200),
      matches('API login token', 'present token, value redacted', present ? 'present token, value redacted' : 'token unavailable', present)] };
  },
  cartAddition(exchange: NetworkExchange, id: string, quantity: number): NetworkValidation {
    const body = cartJson(exchange.requestJson);
    return { exchange, comparisons: [...response(exchange, 200), compare('API cart request product', id, text(body.product_id)),
      compare('API cart request quantity', quantity, body.quantity)] };
  },
  cartState(exchange: NetworkExchange, id: string, quantity: number): NetworkValidation {
    const found = list(cartJson(exchange.responseJson).cart_items).some(item => text(item.product_id) === id && item.quantity === quantity);
    const expected = id + ' quantity=' + quantity;
    return { exchange, comparisons: [...response(exchange, 200),
      matches('API cart contains configured line', expected, found ? expected : 'matching line absent', found)] };
  },
  payment(exchange: NetworkExchange, configured: string): NetworkValidation {
    return { exchange, comparisons: [...response(exchange, 200),
      compare('API payment method', configured.toLowerCase().replaceAll(' ', '-'), text(json(exchange.requestJson).payment_method)),
      compare('API payment confirmation', 'Payment was successful', text(json(exchange.responseJson).message))] };
  },
  order(exchange: NetworkExchange, confirmation: string, expected: OrderExpectation, cart: string): NetworkValidation {
    const body = json(exchange.responseJson);
    const invoiceNumber = text(body.invoice_number);
    const orderId = typeof body.id === 'string' ? body.id : '';
    return { exchange, comparisons: [...response(exchange),
      matches('API order id', 'nonblank text', orderId, orderId.trim().length > 0),
      matches('API invoice number', 'nonblank text', invoiceNumber, invoiceNumber.trim().length > 0),
      compare('UI/API invoice correlation', invoiceNumber, invoice(confirmation)),
      matches('API order total', (expected.total / 100).toFixed(2), body.total, typeof body.total === 'number' && cents(String(body.total)) === expected.total),
      compare('API order uses active cart', cart, text(json(exchange.requestJson).cart_id))] };
  }
};
