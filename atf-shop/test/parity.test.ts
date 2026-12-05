import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { projectRoot } from '@atf-ts/core';
import { bindScenario, scenarios, shopSettings } from '../src/index.js';
import { controls } from '../src/controls.js';

test('keeps the Java scenario identities and all checkout controls in a provider-neutral owner', () => {
  const root = projectRoot();
  const mapping = JSON.parse(readFileSync(join(root,'config','parity.json'),'utf8')) as {scenarios:string[]};
  assert.deepEqual(scenarios.map(scenario => scenario.testClass),mapping.scenarios);
  assert.equal(new Set(scenarios.map(scenario => scenario.method)).size,6);
  assert.equal(Object.keys(controls).length,64);
  const config = shopSettings(root);
  assert.equal(config.payment,'Cash on Delivery');
  assert.equal(config.quantity,2);
  assert.match(config.accountFile,/\.local\.properties$/);
  for(const scenario of scenarios) assert.equal(bindScenario(scenario,'https://example.test',config).method,scenario.method);
});
