import { resolve } from 'node:path';
import { compareQualifications, inspectQualification } from '@atf-ts/governance';
import { projectRoot } from '@atf-ts/core';
import { inspectPublishedExtent } from '@atf-ts/reporting';
import { scenarios } from '@atf-ts/shop';
const [playwright, selenium, output, ...extra] = process.argv.slice(2);
if (!playwright || !selenium || output && output !== '--json' || extra.length) {
  throw new Error('Supply both owned engine run directories, followed optionally by --json.');
}
const selected = scenarios.filter(row => row.policy !== 'catalog');
const left = await inspectQualification(resolve(playwright), selected);
const right = await inspectQualification(resolve(selenium), selected);
const findings = compareQualifications(left, right);
for (const finding of findings) console.error(finding.rule+' '+finding.message+' Repair hint: '+finding.hint);
const layoutFindings = findings.length ? [] : [playwright,selenium].flatMap(run => inspectPublishedExtent(projectRoot(),resolve(run)));
for (const finding of layoutFindings) console.error(finding);
if (findings.length || layoutFindings.length) process.exitCode = 1;
else if (output === '--json') {
  const runs = [left, right].map(({ receipt, files }) => ({
    engine: receipt.engine, runId: receipt.runId, sourceHead: receipt.sourceHead,
    exitCode: receipt.exitCode, cases: receipt.cases, files
  }));
  console.log(JSON.stringify({ schemaVersion: 1, runs }, null, 2));
}
else console.log('Both engines passed the same five original Shop cases with matching checkpoint expectations.');
