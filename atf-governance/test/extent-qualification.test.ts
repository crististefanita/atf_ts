import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { test } from 'node:test';
import { projectRoot } from '@atf-ts/core';
import { compareQualifications, inspectQualification } from '../src/index.js';

const scenarios = [{ testClass: 'FixtureShop', method: 'checksShop', title: 'Checks Shop', policy: 'guest-api' }];
const fingerprint = (text: string) => createHash('sha256').update(text).digest('hex');
const productA = '01J00000000000000000000001';
const productB = '01J00000000000000000000002';

function fixture(run: (root: string) => void): void {
  const checkout = realpathSync(projectRoot());
  mkdirSync(join(checkout, 'target'), { recursive: true });
  const parent = realpathSync(join(checkout, 'target'));
  assert.equal(dirname(parent), checkout);
  const root = mkdtempSync(join(parent, 'extent-qualification-'));
  try { run(root); } finally {
    assert.equal(dirname(realpathSync(root)), parent);
    rmSync(root, { force: true, recursive: true });
  }
}

function evidence(root: string, engine: 'playwright' | 'selenium', id: string, amend?: {
  amount?: string; skip?: boolean; release?: boolean; source?: string
}) {
  const path = join(root, engine);
  mkdirSync(path, { recursive: true });
  const identity = scenarios[0]!;
  const html = '<main>Owned fixture ' + engine + '</main>';
  const cases = [{ ...identity, outcome: 'PASS', releaseStatus: amend?.release === false ? 'UNCONFIRMED' : 'RELEASED', events: [{
    kind: 'VALIDATION', title: 'Catalog identity', phase: 'TEST BODY', target: 'Practice Shop', screenshotSha256: '1'.repeat(64),
    comparisons: [{ name: 'Order total', expected: amend?.amount ?? '£4.00', actual: '£4.00', passed: true }],
    exchanges: [
      { method: 'GET', url: 'https://shop.invalid/products/' + id, comparisons: [
        { name: 'API product id', expected: id, actual: id, passed: true }
      ] },
      { method: 'GET', url: 'https://shop.invalid/carts/' + id.toLowerCase(), comparisons: [
        { name: 'API order uses active cart', expected: id.toLowerCase(), actual: id.toLowerCase(), passed: true }
      ] }
    ]
  }] }];
  const raw = JSON.stringify({ schemaVersion: 2, engine, viewportWidth: 1100, viewportHeight: 790,
    runId: basename(path), htmlSha256: fingerprint(html), cases });
  const receipt = { schemaVersion: 1, engine, runId: basename(path), sourceHead: amend?.source ?? '2'.repeat(40),
    exitCode: 0, cases: [{ name: identity.method, outcome: amend?.skip ? 'SKIP' : 'PASS', durationMs: 200 }],
    htmlSha256: fingerprint(html), auditSha256: fingerprint(raw) };
  writeFileSync(join(path, 'extent-report.html'), html);
  writeFileSync(join(path, 'audit.json'), raw);
  writeFileSync(join(path, 'native.json'), JSON.stringify(receipt));
  return path;
}

test('pairs original engine results while normalizing only approved generated identities', () => fixture(root => {
  const one = inspectQualification(evidence(root, 'playwright', productA), scenarios);
  const two = inspectQualification(evidence(root, 'selenium', productB), scenarios);
  assert.deepEqual(compareQualifications(one, two), []);
  const otherAmount = inspectQualification(evidence(root, 'selenium', productB, { amount: '£5.00' }), scenarios);
  assert.ok(compareQualifications(one, otherAmount).some(row => row.rule === 'SHOP-REPORT-ENGINE-PARITY'));
  const otherSource = inspectQualification(evidence(root, 'selenium', productB, { source: '3'.repeat(40) }), scenarios);
  assert.ok(compareQualifications(one, otherSource).some(row => row.rule === 'SHOP-REPORT-ENGINE-PARITY'));
}));

test('rejects a stale report, a native skip and a missing browser release', () => fixture(root => {
  const path = evidence(root, 'playwright', productA, { skip: true, release: false });
  writeFileSync(join(path, 'extent-report.html'), '<main>Different report</main>');
  const result = inspectQualification(path, scenarios);
  assert.ok(result.findings.some(row => row.rule === 'SHOP-REPORT-ORIGIN' && row.hint.includes('original report')));
  assert.ok(result.findings.some(row => row.rule === 'SHOP-REPORT-OUTCOME' && row.hint.includes('browser release')));
}));
