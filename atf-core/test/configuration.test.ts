import assert from 'node:assert/strict';
import { test } from 'node:test';
import { join } from 'node:path';
import { configurationFrom, loadConfiguration, projectRoot, readProperties } from '../src/index.js';

const root = projectRoot();
const defaults = readProperties(join(root,'config','atf.properties'));
test('rejects invalid overrides before allocation and admits relative paths from the project root', () => {
  const valid = loadConfiguration(root, { ATF_UI_ENGINE: 'selenium', ATF_REPORTS_DIRECTORY: 'target/local-output' });
  assert.equal(valid.engine, 'selenium');
  assert.equal(valid.reportDirectory, join(root,'target','local-output'));
  for (const [key,value] of [
    ['ui.engine','unknown'], ['ui.timeout.seconds','-20'], ['ui.viewport.width','319'],
    ['ui.headless','on'], ['ui.browser.binary','missing-atf-browser.exe'],
    ['app.base.url','https://user:password@localhost'], ['reports.directory','../escaped']
  ] as const) assert.throws(() => configurationFrom(root, { ...defaults, [key]: value }), new RegExp(key.replaceAll('.', '\\.')));
  assert.throws(() => loadConfiguration(root, { ATF_UI_TYPO: '1' }), /Unknown UI setting/);
  for (const value of ['https:localhost', 'https:///localhost', 'https://@localhost', 'https://localhost/a b',
    'https://localhost/a%zz', 'https://localhost/\u0001x', 'https://localhost\\wrong']) {
    assert.throws(() => loadConfiguration(root, { ATF_APP_BASE_URL: value }), /app\.base\.url requires an absolute HTTP/);
  }
  const repaired = loadConfiguration(root, { ATF_APP_BASE_URL: 'http://127.0.0.1:8080/a%20b' });
  assert.equal(repaired.baseUrl, 'http://127.0.0.1:8080/a%20b');
});
