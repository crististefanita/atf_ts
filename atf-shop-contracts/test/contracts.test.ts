import { test } from 'node:test';
import assert from 'node:assert/strict';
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
