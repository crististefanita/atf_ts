import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { projectRoot } from '@atf-ts/core';
import { assertLibraryPins, auditDocumentation, productionDocuments } from '../src/index.js';

const root = projectRoot();
test('consumes the pinned producer artifacts and admits the maintained documentation', () => {
  assertLibraryPins(root);
  const pages = productionDocuments(root);
  assert.equal(pages.length,34);
  assert.deepEqual(auditDocumentation(root,pages).findings,[]);
});
test('shared Markdown rejects broken links and gives the owner a repair hint', () => {
  const fixture = mkdtempSync(join(tmpdir(),'atf-ts-doc-'));
  try {
    writeFileSync(join(fixture,'README.md'),'# Owner\n\n[Contract](missing.md)\n');
    const finding = auditDocumentation(fixture,['README.md']).findings.find(row => row.rule.includes('LINK'));
    assert.ok(finding?.hint);
    writeFileSync(join(fixture,'missing.md'),'# Contract\n');
    assert.deepEqual(auditDocumentation(fixture,['README.md']).findings,[]);
  } finally { rmSync(fixture,{recursive:true,force:true}); }
});
test('keeps runtime workspaces free of application and test-runner dependencies', () => {
  const meta = JSON.parse(readFileSync(join(root,'package.json'),'utf8')) as {workspaces:string[]};
  assert.equal(meta.workspaces.length,11);
  for (const name of ['atf-core','atf-api','atf-ui','atf-playwright','atf-selenium','atf-reporting','atf-shop-contracts','atf-rag']) {
    const manifest = JSON.parse(readFileSync(join(root,name,'package.json'),'utf8')) as {dependencies:Record<string,string>};
    for (const forbidden of ['@atf-ts/shop','@atf-ts/node','@atf-ts/governance']) {
      assert.equal(Object.hasOwn(manifest.dependencies,forbidden),false,name + ' must not acquire ' + forbidden);
    }
  }
});
