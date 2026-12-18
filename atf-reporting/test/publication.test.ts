import assert from 'node:assert/strict';
import childProcess from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';
import { test } from 'node:test';
import { mkdir, readFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { loadConfiguration } from '@atf-ts/core';
import { inspectPublishedExtent, ReportRun } from '../src/index.js';

test('names an offline verifier timeout without reading its partial output', context => {
  const failure = Object.assign(new Error('Verifier exceeded deadline'), { code: 'ETIMEDOUT' });
  context.mock.method(childProcess, 'spawnSync', () => ({ error: failure, stdout: '[' }));
  syncBuiltinESMExports();
  try {
    assert.throws(() => inspectPublishedExtent(process.cwd(), join('retained', 'playwright-original')),
      { message: /^EXTENT-VERIFY-TIMEOUT: playwright-original exceeded 120s/, cause: failure });
  } finally {
    context.mock.restoreAll();
    syncBuiltinESMExports();
  }
});

test('retains the original renderer and keeps a setup failure terminal', async () => {
  const config = loadConfiguration();
  const report = await ReportRun.open(config,'Interrupted setup contract');
  const directory = dirname(report.path);
  try {
    assert.equal(dirname(directory), config.reportDirectory, 'REPORT-DIRECTORY: Keep report output under the configured directory.');
    assert.match(basename(directory), new RegExp('^' + config.engine + '-[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$'),
      'REPORT-DIRECTORY: Use an engine and UUID without a wall-clock timestamp.');
    const identity = {testClass:'SetupContract',testPackage:'atf.reporting',
      title:'Browser was not acquired',method:'retainsPrimaryFailure'};
    const opening = report.openCase(identity);
    await assert.rejects(report.openCase(identity), /Finish the active invocation/);
    const invocation = await opening;
    await invocation.failure('Deliberate setup interruption',new Error('Owned setup failure'));
    await invocation.cleanup('FAIL');
    assert.equal(await invocation.finish('FAIL'),'FAIL');
    await report.flush();
    const html = await readFile(report.path,'utf8');
    assert.match(html,/Deliberate setup interruption/);
    assert.match(html,/Owned setup failure/);
  } finally {
    const closing = report.close();
    assert.equal(report.close(), closing);
    await closing;
  }
  const audit = JSON.parse(await readFile(join(directory, 'audit.json'), 'utf8')) as { runId: string };
  assert.equal(audit.runId, basename(directory), 'REPORT-DIRECTORY: Bind the new directory to its native audit.');
});

test('a failed report finalization remains failed on close', async () => {
  const report = await ReportRun.open(loadConfiguration(), 'Publication failure contract');
  try {
    const invocation = await report.openCase({ testClass: 'PublicationContract', testPackage: 'atf.reporting',
      title: 'The audit cannot be retained', method: 'rejectFailedPublication' });
    await invocation.failure('Deliberate setup interruption', new Error('Owned setup failure'));
    await invocation.cleanup('FAIL');
    await invocation.finish('FAIL');
    await mkdir(join(dirname(report.path), 'audit.json'));
    await assert.rejects(report.flush(), /Cannot retain source-authored report evidence/);
  } finally {
    await assert.rejects(report.close(), /Report finalization already failed: Cannot retain source-authored report evidence/);
  }
});
