import { test } from 'node:test';
import assert from 'node:assert/strict';
import { projectRoot } from '@atf-ts/core';
import { bindScenario, scenarios, shopSettings } from '../src/index.js';
import { controls } from '../src/controls.js';

test('keeps the published Shop scenario identities and checkout controls in a provider-neutral owner', () => {
  const root = projectRoot();
  assert.deepEqual(scenarios.map(scenario => scenario.testClass), [
    'CatalogUiIT', 'ShopPurchaseUiIT', 'ShopUiOnlyPurchaseUiIT', 'ShopSingleFlowUiIT',
    'ShopNewAccountUiIT', 'ShopAuthenticatedUiIT'
  ]);
  assert.equal(new Set(scenarios.map(scenario => scenario.method)).size,6);
  assert.equal(Object.keys(controls).length,64);
  const config = shopSettings(root);
  assert.equal(config.payment,'Cash on Delivery');
  assert.equal(config.quantity,2);
  assert.match(config.accountFile,/\.local\.properties$/);
  for(const scenario of scenarios) assert.equal(bindScenario(scenario,'https://example.test',config).method,scenario.method);
});
