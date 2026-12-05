import { after, before, test } from 'node:test';
import { loadConfiguration } from '@atf-ts/core';
import { executeBrowserCase } from '@atf-ts/node';
import { bindScenario, scenarios, shopSettings } from '../src/index.js';
import { ReportRun } from '@atf-ts/reporting';

const config = loadConfiguration();
const settings = shopSettings(config.root);
const selected = new Set((process.env.ATF_SHOP_CASES ?? '').split(',').map(value => value.trim()).filter(Boolean));
if ([...selected].some(key => !scenarios.some(scenario => scenario.testClass === key)))
  throw new Error('ATF_SHOP_CASES must contain declared Shop case names.');
let report: ReportRun;
before(async () => { report = await ReportRun.open(config, 'Practice Shop'); });
after(async () => {
  if (report) {
    try { await report.close(); }
    finally { process.stdout.write('Extent: ' + report.path + '\n'); }
  }
});
for (const scenario of scenarios.filter(candidate => !selected.size || selected.has(candidate.testClass))) {
  test(scenario.method, async context => {
    const verdict = await executeBrowserCase(config, report, bindScenario(scenario, config.baseUrl, settings));
    if (verdict === 'SKIP') context.skip('Invocation was skipped.');
  });
}
