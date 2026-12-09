import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { projectRoot } from '@atf-ts/core';
import { assertLibraryPins, auditDocumentation, auditTestChanges, productionDocuments } from '../src/index.js';

const root = projectRoot();
function withFixture(run: (fixture: string) => void): void {
  const target = join(root, 'target');
  mkdirSync(target, { recursive: true });
  const parent = realpathSync(target);
  assert.equal(dirname(parent), realpathSync(root));
  const fixture = mkdtempSync(join(parent, 'governance-'));
  try { run(fixture); }
  finally {
    assert.equal(dirname(realpathSync(fixture)), parent);
    rmSync(fixture, { recursive: true, force: true, maxRetries: 10, retryDelay: 150 });
  }
}
test('consumes the pinned producer artifacts and admits the maintained documentation', () => {
  assertLibraryPins(root);
  const pages = productionDocuments(root);
  assert.ok(pages.includes("docs/testing/ATF_TestingStrategy.md"));
  assert.deepEqual(auditDocumentation(root,pages).findings,[]);
});
test('shared Markdown rejects broken links and gives the owner a repair hint', () => {
  withFixture(fixture => {
    writeFileSync(join(fixture,'README.md'),'# Owner\n\n[Contract](missing.md)\n');
    const finding = auditDocumentation(fixture,['README.md']).findings.find(row => row.rule.includes('LINK'));
    assert.ok(finding?.hint);
    writeFileSync(join(fixture,'missing.md'),'# Contract\n');
    assert.deepEqual(auditDocumentation(fixture,['README.md']).findings,[]);
  });
});

test('the canonical testing strategy route cannot drift or point to a missing file', () => {
  withFixture(fixture => {
    const inventory = 'docs/testing/README.md';
    const strategy = 'docs/testing/ATF_TestingStrategy.md';
    mkdirSync(dirname(join(fixture, inventory)), { recursive: true });
    const destination = join(fixture, inventory);
    writeFileSync(destination, '# Inventory\n');
    assert.ok(auditDocumentation(fixture, [inventory]).findings.some(row => row.rule === 'DOC-TESTING-STRATEGY'));
    writeFileSync(destination, '# Inventory\n\n[Strategy](ATF_TestingStrategy.md)\n');
    assert.ok(auditDocumentation(fixture, [inventory]).findings.some(row => row.rule.includes('LINK')));
    writeFileSync(join(fixture, strategy), '# Testing strategy\n');
    assert.deepEqual(auditDocumentation(fixture, [inventory, strategy]).findings, []);
  });
});

test('the published test-change gate rejects an unregistered protected test change', () => {
  withFixture(fixture => {
    const put = (path: string, value: string) => {
      const file = join(fixture, path);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, value);
    };
    const git = (...arguments_: string[]) => execFileSync('git', ['-C', fixture, ...arguments_], { encoding: 'utf8' }).trim();
    git('init', '-q');
    git('config', 'core.autocrlf', 'false');
    git('remote', 'add', 'origin', join(fixture, '.git', 'fixture-origin.git'));
    put('config/test-change-paths.txt', 'atf-node/test/\n');
    put('docs/feedback/README.md', '# Feedback\n');
    put('docs/governance/ATF_Test_Changes_Baseline.md', '# Baseline\n');
    put('atf-node/test/owned.test.ts', '// Original test\n');
    git('add', '--', '.');
    git('-c', 'user.name=ATF fixture', '-c', 'user.email=atf@example.test', 'commit', '-qm', 'Fixture baseline');
    const base = git('rev-parse', 'HEAD');
    const unchanged = auditTestChanges(base, '-', fixture, root);
    assert.equal(unchanged.exitCode, 0, unchanged.output);
    put('atf-node/test/owned.test.ts', '// Changed test\n');
    const rejected = auditTestChanges(base, '-', fixture, root);
    assert.notEqual(rejected.exitCode, 0);
    assert.match(rejected.output, /TEST-CHANGE-REQUIRED/);
  });
});
test('keeps runtime workspaces free of application and test-runner dependencies', () => {
  const meta = JSON.parse(readFileSync(join(root,'package.json'),'utf8')) as {workspaces:string[]};
  assert.equal(meta.workspaces.length,11);
  for (const path of meta.workspaces) {
    const manifest = JSON.parse(readFileSync(join(root,path,'package.json'),'utf8')) as {
      dependencies: Record<string,string>; devDependencies: Record<string,string>;
    };
    for (const version of Object.values({ ...manifest.dependencies, ...manifest.devDependencies })) {
      assert.doesNotMatch(version, /^(?:file:|link:|git(?:[+:]|hub:)|https?:)|^\.\.?[/\\]/i,
        path + ' must use published dependencies or workspaces owned by this checkout.');
    }
  }
  for (const name of ['atf-core','atf-api','atf-ui','atf-playwright','atf-selenium','atf-reporting','atf-shop-contracts']) {
    const manifest = JSON.parse(readFileSync(join(root,name,'package.json'),'utf8')) as {dependencies:Record<string,string>};
    for (const forbidden of ['@atf-ts/shop','@atf-ts/node','@atf-ts/governance']) {
      assert.equal(Object.hasOwn(manifest.dependencies,forbidden),false,name + ' must not acquire ' + forbidden);
    }
  }
  const rag = JSON.parse(readFileSync(join(root,'atf-rag','package.json'),'utf8')) as { dependencies: Record<string,string> };
  assert.deepEqual(Object.keys(rag.dependencies).sort(), ['@atf-ts/governance','@langchain/langgraph'],
    'Keep review tooling on the published evidence Toolkit and LangGraph.');
});

test('the testing matrix matches the native selections owned by each workspace', () => {
  const { workspaces } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { workspaces: string[] };
  const guide = readFileSync(join(root, 'docs', 'testing', 'README.md'), 'utf8');
  const rows = [...guide.matchAll(/^\| \[(atf-[a-z-]+)\]\(\.\.\/\.\.\/\1\/README\.md\) \| ([✓—]) \| ([✓—]) \| ([✓—]) \|/gm)];
  assert.deepEqual(rows.map(row => row[1]), workspaces, 'DOC-TEST-MATRIX: List each workspace once in manifest order.');
  for (const [, module, ...declared] of rows) {
    const directory = join(root, module!, 'test');
    const files = existsSync(directory) ? readdirSync(directory) : [];
    const owned = ['.test.ts', '.browser.ts', '.e2e.ts'].map(suffix =>
      files.some(name => name.endsWith(suffix)) ? '✓' : '—');
    assert.deepEqual(declared, owned,
      'DOC-TEST-MATRIX: Update ' + module + ' for its default, browser and Shop test files.');
  }
});
