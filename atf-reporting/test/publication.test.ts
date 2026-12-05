import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { loadConfiguration } from '@atf-ts/core';
import { ReportRun } from '../src/index.js';

test('retains the original renderer and keeps a setup failure terminal', async () => {
  const config = loadConfiguration();
  const report = await ReportRun.open(config,'Interrupted setup contract');
  try {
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
});
