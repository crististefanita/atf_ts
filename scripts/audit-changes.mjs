import { runTestChangeCommand } from '@atf-ts/governance';

const args = process.argv.slice(2);
const actions = new Set(['check', 'preflight', 'prepare', 'record', 'node-reporter']);
const action = actions.has(args[0]) ? args.shift() : 'check';
const [base, archive, ...extra] = args;
if (action === 'node-reporter' ? args.length !== 0 : !base) {
  throw new Error('Supply the reviewed base for check, preflight, prepare or record. Use node-reporter to extract the native reporter.');
}
const result = runTestChangeCommand(action, base, archive, extra);
if (result.stdout) process.stdout.write(result.stdout);
if (result.stderr) process.stderr.write(result.stderr);
process.exitCode = result.exitCode;
