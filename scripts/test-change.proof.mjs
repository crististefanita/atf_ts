import assert from 'node:assert/strict';
import { test } from 'node:test';
import { auditTestChanges } from '@atf-ts/governance';

test('accepts reviewed test changes', () => {
  const stamp = process.env.ATF_CHANGE_PROOF;
  const base = process.env.ATF_CHANGE_BASE;
  assert.match(stamp ?? '', /^[a-f0-9]{64}$/, 'Prepare a fresh test-change scope before running the native proof.');
  assert.match(base ?? '', /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/, 'Supply the immutable review base used to prepare the scope.');
  console.log('ATF_CHANGE_PROOF ' + stamp);
  const result = auditTestChanges(base, process.env.ATF_CHANGE_ARCHIVE ?? '-', process.cwd());
  assert.equal(result.exitCode, 0, result.output);
});
