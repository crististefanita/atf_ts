import { auditTestChanges } from '@atf-ts/governance';
const [base, receipts] = process.argv.slice(2);
if (!base) throw new Error('Supply the explicit reviewed base commit and, optionally, the native receipts directory.');
const result = auditTestChanges(base, receipts);
if (result.output) console.log(result.output);
process.exitCode = result.exitCode;
