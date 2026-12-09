import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { projectRoot } from '@atf-ts/core';
import type { NetworkExchange } from '@atf-ts/core';
import { invoice, money, orderExpectation, shopApi } from '../src/index.js';

const original: NetworkExchange = {method:'POST',url:'https://shop.example/invoices/guest',status:201,contentType:'application/json',
  requestJson:'{"cart_id":"c-1"}',responseJson:'{"id":"order-1","invoice_number":"INV-1","total":45.14}',elapsedNanos:2000,sequence:7};
test('compares one confirmed invoice with an independent, exact order total', () => {
  const expected = orderExpectation('22.57',2);
  assert.equal(expected.total,4514);
  assert.equal(invoice('Thanks for your order! INV-1.'),'INV-1');
  assert.equal(invoice('INV-1 and INV-2'),'');
  assert.equal(money('Total',expected.total,'$45.14').passed,true);
  assert.equal(money('Total',expected.total,'USD 45.14').passed,false);
  assert.ok(shopApi.order(original,'Thanks for your order! INV-1',expected,'c-1').comparisons.every(row => row.passed));
  const wrong = shopApi.order(original,'Thanks for your order! INV-2',expected,'different');
  assert.deepEqual(wrong.comparisons.filter(row => !row.passed).map(row => row.name),
    ['UI/API invoice correlation','API order uses active cart']);
});

test('matches the Java fixtures for the cart and order', () => {
  const fixture = JSON.parse(readFileSync(resolve(projectRoot(), 'atf-shop-contracts/test/shop-acceptance.json'), 'utf8')) as {
    schemaVersion: number;
    cart: { quantity: string; product: string; accepted: boolean }[];
    orders: { orderId: string | null; cart: string; invoice: string; accepted: boolean }[];
  };
  assert.equal(fixture.schemaVersion, 1);
  for (const { quantity, product, accepted } of fixture.cart) {
    const line = '{"product_id":' + JSON.stringify(product) + ',"quantity":' + quantity + '}';
    const event = { ...original, status: 200, requestJson: line, responseJson: '{"cart_items":[' + line + ']}' };
    assert.equal(shopApi.cartAddition(event, 'product-a', 1).comparisons.every(row => row.passed), accepted, line);
    assert.equal(shopApi.cartState(event, 'product-a', 1).comparisons.every(row => row.passed), accepted, line);
  }
  for (const { orderId, cart, invoice: number, accepted } of fixture.orders) {
    const requestJson = JSON.stringify({ cart_id: cart });
    const responseJson = JSON.stringify({ id: orderId, invoice_number: number, total: 10 });
    const result = shopApi.order({ ...original, requestJson, responseJson }, 'Thanks for your order! INV-123', orderExpectation('10.00', 1), 'cart-a');
    assert.equal(result.comparisons.every(row => row.passed), accepted, responseJson);
  }
});
