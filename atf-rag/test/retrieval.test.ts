import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { retrieve, reviewCaptured } from '../src/index.js';

const root = fileURLToPath(new URL('../../../',import.meta.url));
test('cites bounded tracked source without replacing the native verdict', async () => {
  const results = await retrieve(root,'browser timeout configuration',4);
  assert.equal(results.length,4);
  assert.ok(results.every(row => row.lastLine - row.firstLine < 20 && /^[a-f0-9]{64}$/.test(row.sha256)));
  assert.ok(results.every(row => !/node_modules|\.local\.|artifacts|target/.test(row.path)));
  let calls = 0;
  const audit = await reviewCaptured(root,'checkout invoice',async () => {
    calls += 1;
    return {verdict:'BLOCKED',findings:['Missing native receipt']};
  });
  assert.equal(calls,1);
  assert.equal(audit.native.verdict,'BLOCKED');
  await assert.rejects(reviewCaptured(root,'checkout',async () => ({verdict:'PASS',findings:['Failure']})),/unchanged result/);
});
