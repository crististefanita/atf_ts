import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { loadConfiguration } from '@atf-ts/core';
import { ReportRun } from '@atf-ts/reporting';
import { executeBrowserCase, SkipInvocation } from '../src/index.js';

test('a provider cannot turn failed setup into a native skip', async () => {
  const config = loadConfiguration();
  const report = await ReportRun.open(config, 'Runner lifecycle contract');
  const original = new SkipInvocation('Provider attempted to skip');
  const reject = () => Promise.reject(original);
  try {
    await assert.rejects(executeBrowserCase(config, report, {
      testPackage: 'atf.node', testClass: 'Lifecycle', title: 'Reconcile setup failure', method: 'setupFailure',
      run: () => { assert.fail('The body ran after setup stopped.'); }
    }, { playwright: reject, selenium: reject }),
    { message: 'Setup cannot skip the Node invocation: Provider attempted to skip', cause: original });
  } finally { await report.close(); }
  const lifecycle = JSON.parse(await readFile(join(dirname(report.path), 'lifecycle.json'), 'utf8')) as {
    schemaVersion: number; reportOpenMillis: number; reportCloseMillis: number;
    invocations: { identity: string; acquireMillis: number; releaseStatus: string }[];
  };
  assert.equal(lifecycle.schemaVersion, 2);
  assert.ok(lifecycle.reportOpenMillis >= 0 && lifecycle.reportCloseMillis >= 0);
  assert.equal(lifecycle.invocations.length, 1);
  assert.equal(lifecycle.invocations[0]?.identity, 'atf.node.Lifecycle#setupFailure');
  assert.equal(lifecycle.invocations[0]?.releaseStatus, 'NOT_ACQUIRED');
  assert.ok((lifecycle.invocations[0]?.acquireMillis ?? -1) >= 0);
});
