import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ABSENT, projectRoot } from '@atf-ts/core';
import type { ElementState, UiAuditEvent } from '@atf-ts/core';
import { UiActions, type UiEngine } from '@atf-ts/ui';
import { inspectFirstProduct, observeProductName } from '../src/catalog.js';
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

test('catalog rejects a missing or renamed purchase action for the correct product', async () => {
  const fixture = JSON.parse(readFileSync(resolve(projectRoot(), 'atf-shop-contracts/test/shop-acceptance.json'), 'utf8')) as {
    catalog: { action: string; visible: boolean; accepted: boolean }[];
  };
  const base = 'https://shop.example.test';
  const path = base + '/product/product-a';
  for (const { action, visible, accepted } of fixture.catalog) {
    const recorded: UiAuditEvent[] = [];
    const states = new Map<string, ElementState>([
      [controls.CARDS, { ...ABSENT, visible: true, href: path }],
      [controls.PRODUCT_NAME, { ...ABSENT, visible: true, text: 'Pliers' }],
      [controls.ADD_TO_CART, { ...ABSENT, visible, text: action }]
    ]);
    const ignore = async () => undefined;
    const engine: UiEngine = { description: 'Catalog component', navigate: ignore, click: ignore, fill: ignore, select: ignore,
      observe: async selector => states.get(selector) ?? ABSENT, text: async () => 'Pliers', currentUrl: async () => path,
      screenshot: async () => Uint8Array.of(1), captureTraffic: ignore, trafficMarker: async () => 0,
      trafficSince: async () => [], trafficDiagnosticsSince: async () => [], close: ignore };
    const ui = new UiActions(engine, async event => { recorded.push(event); }, 100);
    if (accepted) await inspectFirstProduct(ui, base);
    else await assert.rejects(inspectFirstProduct(ui, base), /Product detail offers its purchase action/);
    assert.equal(recorded.at(-1)?.comparisons?.at(-1)?.passed, accepted);
  }
});

test('reads the product name separately from the visible ECO badge', async () => {
  for (const [heading, visible, badge, expected] of [
    ['Wood Saw\nECO', true, 'ECO', 'Wood Saw'],
    ['Other Saw ECO', true, 'ECO', 'Other Saw'],
    ['Wood Saw ECO', false, 'ECO', 'Wood Saw ECO'],
    ['Wood Saw ECO', true, 'SALE', 'Wood Saw ECO'],
    ['Wood Saw ECOPRO', true, 'ECO', 'Wood Saw ECOPRO'],
  ] as const) {
    const ui = {
      observe: async (selector: string) => {
        if (selector === controls.PRODUCT_NAME) return { ...ABSENT, visible: true, text: heading };
        assert.equal(selector, controls.PRODUCT_NAME + " > [data-test='eco-badge']");
        return { ...ABSENT, visible, text: badge };
      }
    };
    assert.equal(await observeProductName(ui), expected);
  }
});
