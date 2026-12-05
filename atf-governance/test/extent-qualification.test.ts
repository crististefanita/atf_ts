import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { test } from 'node:test';
import { projectRoot } from '@atf-ts/core';
import { compareQualifications, inspectQualification, measureEvidence, type NativeReceipt } from '../src/index.js';

const scenarios = [{ testClass: 'FixtureShop', method: 'checksShop', title: 'Checks Shop', policy: 'guest-api' }];
const fingerprint = (text: string) => createHash('sha256').update(text).digest('hex');
const productA = '01J00000000000000000000001';
const productB = '01J00000000000000000000002';

async function fixture(run: (root: string) => Promise<void>): Promise<void> {
  const checkout = realpathSync(projectRoot());
  mkdirSync(join(checkout, 'target'), { recursive: true });
  const parent = realpathSync(join(checkout, 'target'));
  assert.equal(dirname(parent), checkout);
  const root = mkdtempSync(join(parent, 'extent-qualification-'));
  try { await run(root); } finally {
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

test('pairs original engine results while normalizing only approved generated identities', () => fixture(async root => {
  const one = await inspectQualification(evidence(root, 'playwright', productA), scenarios);
  const two = await inspectQualification(evidence(root, 'selenium', productB), scenarios);
  assert.deepEqual(compareQualifications(one, two), []);
  const otherAmount = await inspectQualification(evidence(root, 'selenium', productB, { amount: '£5.00' }), scenarios);
  assert.ok(compareQualifications(one, otherAmount).some(row => row.rule === 'SHOP-REPORT-ENGINE-PARITY'));
  const otherSource = await inspectQualification(evidence(root, 'selenium', productB, { source: '3'.repeat(40) }), scenarios);
  assert.ok(compareQualifications(one, otherSource).some(row => row.rule === 'SHOP-REPORT-ENGINE-PARITY'));
}));

test('rejects a stale report, a native skip and a missing browser release', () => fixture(async root => {
  const path = evidence(root, 'playwright', productA, { skip: true, release: false });
  writeFileSync(join(path, 'extent-report.html'), '<main>Different report</main>');
  const result = await inspectQualification(path, scenarios);
  assert.ok(result.findings.some(row => row.rule === 'SHOP-REPORT-ORIGIN' && row.hint.includes('original report')));
  assert.ok(result.findings.some(row => row.rule === 'SHOP-REPORT-OUTCOME' && row.hint.includes('browser release')));
}));

test('binds the shared report inventory to the original native verdict and refuses file changes', () => fixture(async root => {
  const path = evidence(root, 'playwright', productA);
  const receiptPath = join(path, 'native.json');
  const legacy = JSON.parse(readFileSync(receiptPath, 'utf8')) as NativeReceipt;
  const attachment = join(path, 'diagnostic.txt');
  writeFileSync(attachment, 'kept');
  const reportFiles = (await measureEvidence(path)).filter(file => file.path !== 'native.json');
  writeFileSync(receiptPath, JSON.stringify({ ...legacy, schemaVersion: 2, reportFiles }));
  const original = await inspectQualification(path, scenarios);
  assert.deepEqual(original.findings, []);
  assert.deepEqual(original.receipt.cases, legacy.cases);
  assert.deepEqual(original.files.find(file => file.path === 'diagnostic.txt'),
    { path: 'diagnostic.txt', bytes: 4, sha256: fingerprint('kept') });

  const refusesInventory = async () => {
    const result = await inspectQualification(path, scenarios);
    assert.ok(result.findings.some(row => row.rule === 'SHOP-REPORT-INVENTORY' && row.hint.includes('original files')));
  };
  writeFileSync(attachment, 'edit');
  await refusesInventory();
  rmSync(attachment);
  await refusesInventory();
  writeFileSync(attachment, 'kept');
  writeFileSync(join(path, 'unrecorded.txt'), 'extra');
  await refusesInventory();
}));

test('refuses a modified loader before executing it', () => fixture(async root => {
  const source = projectRoot();
  const descriptor = readFileSync(join(source, 'lib', 'evidence-toolkit.json'));
  const { loader } = JSON.parse(descriptor.toString('utf8')) as { loader: string };
  mkdirSync(join(root, 'lib'));
  writeFileSync(join(root, 'lib', 'evidence-toolkit.json'), descriptor);
  writeFileSync(join(root, loader), "throw new Error('Untrusted loader ran');");
  await assert.rejects(measureEvidence(root, root), /GOV-TOOLS-PIN: restore the exact J0 evidence Toolkit file/);
}));
