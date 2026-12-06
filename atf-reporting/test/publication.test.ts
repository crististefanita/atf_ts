import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { loadConfiguration } from '@atf-ts/core';
import { ReportRun } from '../src/index.js';

test('retains the original renderer and keeps a setup failure terminal', async () => {
  const config = loadConfiguration();
  const report = await ReportRun.open(config,'Interrupted setup contract');
  const directory = dirname(report.path);
  try {
    assert.equal(dirname(directory), config.reportDirectory, 'REPORT-DIRECTORY: Keep report output under the configured directory.');
    assert.match(basename(directory), new RegExp('^' + config.engine + '-[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$'),
      'REPORT-DIRECTORY: Use an engine and UUID without a wall-clock timestamp.');
    const invocation = await report.openCase({testClass:'SetupContract',testPackage:'atf.reporting',
      title:'Browser was not acquired',method:'retainsPrimaryFailure'});
    await invocation.failure('Deliberate setup interruption',new Error('Owned setup failure'));
    await invocation.cleanup('FAIL');
    assert.equal(await invocation.finish('FAIL'),'FAIL');
    await report.flush();
    const html = await readFile(report.path,'utf8');
    assert.match(html,/Deliberate setup interruption/);
    assert.match(html,/Owned setup failure/);
  } finally { await report.close(); }
  const audit = JSON.parse(await readFile(join(directory, 'audit.json'), 'utf8')) as { runId: string };
  assert.equal(audit.runId, basename(directory), 'REPORT-DIRECTORY: Bind the new directory to its native audit.');
});
