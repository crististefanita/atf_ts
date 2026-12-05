import { existsSync } from 'node:fs';
import { loadConfiguration } from '@atf-ts/core';
import { executeBrowserCase } from '@atf-ts/node';
import { ReportRun } from '@atf-ts/reporting';
import { provisionExistingAccount, shopSettings } from '@atf-ts/shop';

const config = loadConfiguration();
const settings = shopSettings(config.root);
if (existsSync(settings.accountFile)) throw new Error('Existing-account fixture already exists.');
const report = await ReportRun.open(config, 'Shop fixture bootstrap');
try {
  await executeBrowserCase(config, report, {
    testClass: 'ShopFixtureBootstrap', testPackage: 'atf.shop', method: 'prepareExistingAccount',
    title: 'Prepare independent synthetic Shop credentials',
    run: ui => provisionExistingAccount(ui, config.baseUrl, settings)
  });
} finally { await report.close(); }
