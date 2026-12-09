import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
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

test('admits original Node TAP only when its test points and report match', () => fixture(async root => {
  const run = evidence(root, 'playwright', productA);
  const fixturePath = join(root, 'node-selection.mjs');
  writeFileSync(fixturePath, [
    "import { after, test } from 'node:test';",
    `after(() => process.stdout.write(${JSON.stringify('Extent: ' + join(run, 'extent-report.html') + '\n')}));`,
    `test(${JSON.stringify(scenarios[0]!.method)}, () => {});`
  ].join('\n'));
  const tapPath = join(run, 'node-test.tap');
  const nativePath = join(root, 'node-reporter.json');
  const reporter = pathToFileURL(join(projectRoot(), 'scripts', 'shop-native-reporter.mjs')).href;
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const native = spawnSync(process.execPath, ['--test', '--test-concurrency=1',
    '--test-reporter=' + reporter, '--test-reporter-destination=' + nativePath,
    '--test-reporter=tap', '--test-reporter-destination=' + tapPath, fixturePath], { encoding: 'utf8', env });
  assert.ifError(native.error);
  assert.equal(native.status, 0, native.stderr);
  const original = readFileSync(tapPath, 'utf8');
  const receiptPath = join(run, 'native.json');
  const receipt = JSON.parse(readFileSync(receiptPath, 'utf8'));
  const observed = JSON.parse(readFileSync(nativePath, 'utf8'));
  assert.deepEqual(observed.paths, [join(run, 'extent-report.html')]);
  receipt.cases = observed.cases;
  receipt.schemaVersion = 4;
  receipt.executionSource = { sourceCommit: receipt.sourceHead, inputPolicy: 'selected-owner-inputs-v2', selection: 'shop',
    sourceInputs: { 'atf-shop/test/shop.e2e.ts': '4'.repeat(64) }, runtimeInputs: { 'test-runtime': '5'.repeat(64) } };
  async function inspect(tap: string) {
    writeFileSync(tapPath, tap);
    receipt.reportFiles = (await measureEvidence(run)).filter(file => file.path !== 'native.json');
    writeFileSync(receiptPath, JSON.stringify(receipt));
    return (await inspectQualification(run, scenarios)).findings;
  }
  assert.deepEqual(await inspect(original), []);
  for (const changed of [original.replace('ok 1 -', 'not ok 1 -'), original.replace('extent-report.html', 'other.html')]) {
    assert.ok((await inspect(changed)).some(row => row.rule === 'SHOP-REPORT-TAP'));
  }
}));

test('a purchase receipt cannot qualify a selection that includes catalog', () => fixture(async root => {
  const path = evidence(root, 'playwright', productA);
  const catalog = { testClass: 'CatalogUiIT', method: 'selectedProductKeepsItsIdentityOnTheDetailPage',
    title: 'Selected product keeps its identity on the detail page', policy: 'catalog' };
  assert.deepEqual((await inspectQualification(path, scenarios)).findings, []);
  assert.ok((await inspectQualification(path, [catalog, ...scenarios])).findings.some(row => row.rule === 'SHOP-REPORT-SELECTION'));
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

  const source = { inputPolicy: 'selected-owner-inputs-v2', selection: 'shop', sourceCommit: legacy.sourceHead,
    sourceInputs: { 'src/shop.ts': fingerprint('committed') }, runtimeInputs: { 'dist/shop.js': fingerprint('build') } };
  writeFileSync(receiptPath, JSON.stringify({ ...legacy, schemaVersion: 3, reportFiles, executionSource: source }));
  assert.deepEqual((await inspectQualification(path, scenarios)).findings, []);
  writeFileSync(receiptPath, JSON.stringify({ ...legacy, schemaVersion: 3, reportFiles,
    executionSource: { ...source, runtimeInputs: {} } }));
  assert.ok((await inspectQualification(path, scenarios)).findings.some(row => row.rule === 'REPORT-SOURCE'));
  writeFileSync(receiptPath, JSON.stringify({ ...legacy, schemaVersion: 2, reportFiles }));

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

test('the public Shop catalog binds both original runs to the accepted index', async () => {
  const reports = join(projectRoot(), 'artifacts', 'reports');
  const catalog = readFileSync(join(reports, 'README.md'), 'utf8');
  const index = JSON.parse(readFileSync(join(reports, 'shop-qualification-20261205.json'), 'utf8')) as {
    schemaVersion: number;
    runs: (Pick<NativeReceipt, 'engine' | 'runId' | 'sourceHead' | 'exitCode' | 'cases'> & {
      files: Awaited<ReturnType<typeof measureEvidence>>;
    })[];
  };
  assert.equal(index.schemaVersion, 1, 'SHOP-PUBLICATION: Keep the accepted evidence index format.');
  assert.deepEqual(index.runs.map(run => run.engine), ['playwright', 'selenium'],
    'SHOP-PUBLICATION: Retain both accepted engine runs in index order.');
  const accepted = join(reports, 'accepted');
  assert.deepEqual(readdirSync(accepted).sort(), index.runs.map(run => run.engine).sort(),
    'SHOP-PUBLICATION: Keep one timestamp-free archive directory per indexed engine.');
  for (const { files, ...run } of index.runs) {
    assert.match(run.runId, new RegExp('^' + run.engine + '-[0-9]{8}-[0-9]{9}-[a-f0-9]{8}$'),
      'SHOP-PUBLICATION: Keep the original portable engine run ID.');
    const directory = join(accepted, run.engine);
    assert.deepEqual(files.map(file => file.path), ['audit.json', 'extent-report.html', 'native.json'],
      'SHOP-PUBLICATION: List the HTML, audit and native receipt.');
    assert.deepEqual(await measureEvidence(directory), files,
      'SHOP-PUBLICATION: Restore the exact original bytes for ' + run.runId + '.');
    const { engine, runId, sourceHead, exitCode, cases } = JSON.parse(
      readFileSync(join(directory, 'native.json'), 'utf8')) as NativeReceipt;
    assert.deepEqual({ engine, runId, sourceHead, exitCode, cases }, run,
      'SHOP-PUBLICATION: Keep the recorded source and native verdicts.');
    for (const { path } of files) {
      assert.ok(catalog.includes('](accepted/' + run.engine + '/' + path + ')'),
        'SHOP-PUBLICATION: Link the original ' + path + ' from the catalog for ' + run.engine + '.');
    }
  }
});

test('quality publications retain the native baseline failure and the verified repair', () => {
  const reports = join(projectRoot(), 'artifacts', 'reports');
  const root = join(reports, 'quality');
  const catalog = readFileSync(join(reports, 'README.md'), 'utf8');
  const runs = [
    ['01-baseline', ['typescript', 'eslint'], ['PASS', 'FAIL']],
    ['02-verified', ['typescript', 'eslint'], ['PASS', 'PASS']],
    ['03-knip-baseline', ['knip'], ['FAIL']],
    ['04-knip-verified', ['knip'], ['PASS']],
    ['extent-cleanup-en', ['extent-cleanup'], ['PASS']],
    ['extent-cleanup-ro', ['extent-cleanup'], ['PASS']]
  ] as const;
  for (const [run, checks, outcomes] of runs) {
    const directory = join(root, run);
    for (const file of ['extent-report.html', 'quality-receipt.json', 'publication.json']) {
      assert.ok(catalog.includes('](quality/' + run + '/' + file + ')'),
        'QUALITY-PUBLICATION: Link the original ' + file + ' from the catalog for ' + run + '.');
    }
    const receiptBytes = readFileSync(join(directory, 'quality-receipt.json'));
    const reportBytes = readFileSync(join(directory, 'extent-report.html'));
    const publication = JSON.parse(readFileSync(join(directory, 'publication.json'), 'utf8')) as {
      nativeSha256: string; htmlSha256: string; outcomes: string[]; renderedComparisons: number;
    };
    const receipt = JSON.parse(receiptBytes.toString('utf8')) as {
      checks: { id: string; exitCode: number; findings: unknown[]; platform?: string;
        trials?: { iteration: number; exitCode: number; cases: { outcome: string }[] }[] }[];
    };
    assert.deepEqual(receipt.checks.map(check => check.id), checks,
      'QUALITY-PUBLICATION: Retain the recorded analyzers in order.');
    assert.deepEqual(publication.outcomes, outcomes,
      'QUALITY-PUBLICATION: Preserve the distinct baseline and repaired outcomes.');
    assert.deepEqual(receipt.checks.map(check => check.exitCode === 0 && !check.findings.length ? 'PASS' : 'FAIL'),
      publication.outcomes, 'QUALITY-PUBLICATION: Keep the exact native verdicts in Extent.');
    assert.ok(publication.renderedComparisons >= 2 * checks.length,
      'QUALITY-PUBLICATION: Retain each analyzer’s exit code and diagnostic count.');
    assert.equal(publication.nativeSha256, createHash('sha256').update(receiptBytes).digest('hex'),
      'QUALITY-PUBLICATION: Restore the original native receipt.');
    assert.equal(publication.htmlSha256, createHash('sha256').update(reportBytes).digest('hex'),
      'QUALITY-PUBLICATION: Restore the original Extent HTML.');
    for (const check of receipt.checks.filter(row => row.id === 'extent-cleanup')) {
      const trials = check.trials ?? [];
      assert.equal(check.platform, 'win32', 'EXTENT-CLEANUP: Qualify the retained evidence on Windows.');
      assert.deepEqual(trials.map(trial => [trial.iteration, trial.cases.length]),
        [[1, 3], [2, 3], [3, 3], [4, 3], [5, 3], [6, 3], [1, 1]],
        'EXTENT-CLEANUP: Retain six transport trials and one real publisher check.');
      assert.ok(trials.every(trial => trial.exitCode === 0 && trial.cases.every(row => row.outcome === 'PASS')),
        'EXTENT-CLEANUP: Publish only a complete passing run without retries between recorded trials.');
      assert.equal(publication.renderedComparisons, 21, 'EXTENT-CLEANUP: Show all 19 outcomes plus the native summary.');
    }
  }
});
