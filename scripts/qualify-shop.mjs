import { spawnSync, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadConfiguration, projectRoot } from '@atf-ts/core';
import { assertLibraryPins, inspectQualification, measureEvidence } from '@atf-ts/governance';
import { scenarios, shopSettings } from '@atf-ts/shop';

const [output, scope, ...extra] = process.argv.slice(2);
if (!output || (scope !== undefined && scope !== '--all') || extra.length)
  throw new Error('Supply a new qualified run directory, followed by --all to include catalog.');
const root = projectRoot();
assertLibraryPins(root);
const selected = scope === '--all' ? scenarios : scenarios.filter(scenario => scenario.policy !== 'catalog');
const settings = shopSettings(root);
if (!existsSync(settings.accountFile)) throw new Error('Prepare the independent existing-account fixture before qualifying the Shop selection.');
const directory = resolve(root, output);
mkdirSync(dirname(directory), { recursive: true });
mkdirSync(directory);
const recorded = join(directory, 'node-reporter.json');
const config = loadConfiguration(root);
const sourceHead = execFileSync('git', ['-C',root,'rev-parse','HEAD'], { encoding:'utf8' }).trim();
const execution = spawnSync(process.execPath, ['--test','--test-concurrency=1','--test-reporter=spec',
  '--test-reporter-destination=stdout','--test-reporter=' + pathToFileURL(join(root,'scripts','shop-native-reporter.mjs')).href,
  '--test-reporter-destination=' + recorded, join(root,'atf-shop','dist','test','shop.e2e.js')], {
  cwd:root, stdio:'inherit', env:{...process.env,ATF_REPORTS_DIRECTORY:directory,ATF_SHOP_CASES:selected.map(row=>row.testClass).join(',')}
});
if (execution.error) throw execution.error;
const native = JSON.parse(readFileSync(recorded,'utf8'));
if (native.paths.length !== 1) throw new Error('The native selection did not identify one completed Extent report. Inspect ' + directory);
const html = realpathSync(native.paths[0]);
const run = dirname(html);
const inside = relative(realpathSync(directory), run);
if (!inside || inside.startsWith('..') || isAbsolute(inside) || basename(inside) !== inside || basename(html) !== 'extent-report.html') {
  throw new Error('The native reporter returned a report outside its current owned run.');
}
const reportFiles = await measureEvidence(run, root);
const htmlSha256 = reportFiles.find(file => file.path === 'extent-report.html')?.sha256;
const auditSha256 = reportFiles.find(file => file.path === 'audit.json')?.sha256;
if (!htmlSha256 || !auditSha256) throw new Error('Retain the original Extent HTML and audit before recording native evidence.');
const receipt = { schemaVersion:2, engine:config.engine, runId:basename(run), sourceHead, exitCode:execution.status ?? 1, cases:native.cases,
  htmlSha256, auditSha256, reportFiles };
writeFileSync(join(run,'native.json'),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
const qualification = await inspectQualification(run,selected);
for (const item of qualification.findings) console.error(item.rule+' '+item.message+' Repair hint: '+item.hint);
console.log('Retained qualification directory: '+run);
process.exitCode = qualification.findings.length ? 1 : 0;
