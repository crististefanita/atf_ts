import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { scenarios } from '@atf-ts/shop';
import { inspectShopCohort } from './shop-cohort.mjs';

test('rejects a changed digest in the retained Shop cohort', async () => {
  const directory = fileURLToPath(new URL('../artifacts/reports/shop-pliers-current-source-20261209/', import.meta.url));
  const manifest = JSON.parse(readFileSync(join(directory, 'manifest.json'), 'utf8'));
  const [engine] = manifest.engines;
  engine.files[engine.engine + '/qualification-inputs.json'] = '0'.repeat(64);
  await assert.rejects(inspectShopCohort(directory, scenarios.map(row => row.method), manifest), /retained bytes differ/);
});
