import { auditEditions } from '@atf-ts/governance';
const [english, romanian] = process.argv.slice(2);
if (!english || !romanian) throw new Error('Supply the English and Romanian checkout paths.');
const findings = auditEditions(english, romanian);
for (const finding of findings) console.error(finding.rule + ' ' + finding.path + ': ' + finding.message + ' Repair hint: ' + finding.hint);
if (findings.length) process.exitCode = 1;
else console.log('EN/RO Markdown inventory, structure and narrative passed.');
