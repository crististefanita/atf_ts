import { spawnSync } from 'node:child_process';
import { constants, copyFileSync, existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadConfiguration, projectRoot } from '@atf-ts/core';
import { assertLibraryPins, executionSource, inspectQualification, measureEvidence } from '@atf-ts/governance';

const [output, scope, ...extra] = process.argv.slice(2);
if (!output || (scope !== undefined && scope !== '--all') || extra.length)
  throw new Error('Supply a new qualified run directory, followed by --all to include catalog.');
const root = projectRoot();
assertLibraryPins(root);
const sources = executionSource(root, undefined, 'sources');
const build = spawnSync(process.execPath, [join(root, 'node_modules', 'typescript', 'bin', 'tsc'), '-b', '--force'], {
  cwd: root, stdio: 'inherit'
});
if (build.error) throw build.error;
if (build.status !== 0) throw new Error('REPORT-SOURCE: the committed TypeScript build failed.');
const source = executionSource(root, sources, 'after-build');
const { scenarios, shopSettings } = await import('@atf-ts/shop');
const selected = scope === '--all' ? scenarios : scenarios.filter(scenario => scenario.policy !== 'catalog');
const settings = shopSettings(root);
if (!existsSync(settings.accountFile)) throw new Error('Prepare the independent existing-account fixture before qualifying the Shop selection.');
const directory = resolve(root, output);
mkdirSync(dirname(directory), { recursive: true });
mkdirSync(directory);
const recorded = join(directory, 'node-reporter.json');
const tap = join(directory, 'node-test.tap');
const config = loadConfiguration(root);
const execution = spawnSync(process.execPath, ['--test','--test-concurrency=1',
  '--test-reporter=' + pathToFileURL(join(root,'scripts','shop-native-reporter.mjs')).href,
  '--test-reporter-destination=' + recorded, '--test-reporter=tap', '--test-reporter-destination=' + tap,
  join(root,'atf-shop','dist','test','shop.e2e.js')], {
  cwd:root, stdio:'inherit', env:{...process.env,ATF_REPORTS_DIRECTORY:directory,ATF_SHOP_CASES:selected.map(row=>row.testClass).join(',')}
});
if (execution.error) throw execution.error;
if (existsSync(tap)) process.stdout.write(readFileSync(tap));
const native = JSON.parse(readFileSync(recorded,'utf8'));
if (native.paths.length !== 1) throw new Error('The native selection did not identify one completed Extent report. Inspect ' + directory);
const html = realpathSync(native.paths[0]);
const run = dirname(html);
const inside = relative(realpathSync(directory), run);
if (!inside || inside.startsWith('..') || isAbsolute(inside) || basename(inside) !== inside || basename(html) !== 'extent-report.html') {
  throw new Error('The native reporter returned a report outside its current owned run.');
}
copyFileSync(tap, join(run, 'node-test.tap'), constants.COPYFILE_EXCL);
const reportFiles = await measureEvidence(run, root);
const htmlSha256 = reportFiles.find(file => file.path === 'extent-report.html')?.sha256;
const auditSha256 = reportFiles.find(file => file.path === 'audit.json')?.sha256;
if (!htmlSha256 || !auditSha256) throw new Error('Retain the original Extent HTML and audit before recording native evidence.');
executionSource(root, source);
const receipt = { schemaVersion:4, engine:config.engine, runId:basename(run), sourceHead:source.sourceCommit,
  executionSource:source, exitCode:execution.status ?? 1, cases:native.cases,
  htmlSha256, auditSha256, reportFiles };
writeFileSync(join(run,'native.json'),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
const qualification = await inspectQualification(run,selected);
for (const item of qualification.findings) console.error(item.rule+' '+item.message+' Repair hint: '+item.hint);
console.log('Retained qualification directory: '+run);
process.exitCode = qualification.findings.length ? 1 : 0;
