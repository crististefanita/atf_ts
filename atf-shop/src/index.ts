import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { UiActions } from '@atf-ts/ui';
import { existingAccount, syntheticAccount } from './settings.js';
import type { ShopSettings } from './settings.js';
import { inspectFirstProduct, prepareProduct } from './catalog.js';
import { Checkout } from './checkout.js';
import { ShopEvidence } from './evidence.js';
import { registerAccount, signIn } from './account.js';

export { shopSettings } from './settings.js';

export const scenarios = [
  { testClass: 'CatalogUiIT', method: 'selectedProductKeepsItsIdentityOnTheDetailPage', title: 'Selected product keeps its identity on the detail page', policy: 'catalog' },
  { testClass: 'ShopPurchaseUiIT', method: 'configuredGuestCanCompletePurchase', title: 'Configured guest can complete a demo purchase', policy: 'guest-api' },
  { testClass: 'ShopUiOnlyPurchaseUiIT', method: 'configuredGuestCanCompletePurchaseWithUiEvidenceOnly', title: 'Configured guest completes a purchase using UI evidence only', policy: 'guest-ui' },
  { testClass: 'ShopSingleFlowUiIT', method: 'configuredGuestCompletesOneUiOnlyFlow', title: 'Configured guest completes one auditable UI purchase flow', policy: 'guest-flow' },
  { testClass: 'ShopNewAccountUiIT', method: 'newAccountCanCompletePurchase', title: 'A newly registered and signed-in customer completes a purchase', policy: 'new-account' },
  { testClass: 'ShopAuthenticatedUiIT', method: 'existingAccountCanCompletePurchase', title: 'An existing customer signs in and completes a purchase', policy: 'existing-account' }
] as const;
export type Scenario = typeof scenarios[number];

export function bindScenario(scenario: Scenario, base: string, settings: ShopSettings) {
  const authenticated = scenario.policy === 'new-account' || scenario.policy === 'existing-account';
  const api = authenticated || scenario.policy === 'guest-api';
  let prepared: ShopEvidence | undefined;
  return {
    testClass: scenario.testClass, title: scenario.title, method: scenario.method, testPackage: 'atf.shop',
    async prepare(ui: UiActions): Promise<void> {
      if (scenario.policy === 'catalog') return;
      if (prepared) throw new Error('The Shop invocation cannot be prepared twice.');
      const evidence = new ShopEvidence(ui, scenario.policy === 'guest-flow', api);
      await ui.captureTraffic(settings.api);
      if (authenticated) {
        const account = scenario.policy === 'new-account' ? syntheticAccount() : existingAccount(settings.accountFile);
        if (scenario.policy === 'new-account') await registerAccount(evidence, base, settings, account);
        await signIn(evidence, base, account);
      }
      prepared = evidence;
    },
    async run(ui: UiActions): Promise<void> {
      if (scenario.policy === 'catalog') return inspectFirstProduct(ui, base);
      if (!prepared || prepared.ui !== ui) throw new Error('Prepare the Shop journey in the same browser invocation.');
      const product = await prepareProduct(prepared, base, settings, api);
      await new Checkout(prepared, settings, product, authenticated, api).complete();
      await prepared.finish();
    }
  };
}

export async function provisionExistingAccount(ui: UiActions, base: string, settings: ShopSettings): Promise<void> {
  const account = syntheticAccount();
  await mkdir(dirname(settings.accountFile), { recursive: true });
  const evidence = new ShopEvidence(ui, false, true);
  await ui.captureTraffic(settings.api);
  await registerAccount(evidence, base, settings, account);
  await signIn(evidence, base, account);
  const properties = Object.entries(account).map(([key, value]) => key + '=' + value).join('\n') + '\n';
  await writeFile(settings.accountFile, properties, { flag: 'wx', mode: 0o600 });
}
