import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { delimiter, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const pattern = 'atf-*/{src,test}/**/*.ts';
const inputPath = /^(?:atf-[a-z-]+\/(?:src|test)\/.+\.(?:ts|mjs)|(?:atf-[a-z-]+\/)?(?:tsconfig(?:\.base)?\.json|package(?:-lock)?\.json|\.gitignore)|config\/(?:eslint\.config\.mjs|knip\.jsonc|tsconfig\.lint\.json|atf\.properties)|scripts\/.+\.mjs|lib\/library-provenance\.json|atf-reporting\/bridge\/.+\/[^/]+\.java)$/;
const sourcePath = /^atf-[a-z-]+\/(?:src|test)\/.+\.ts$/;
const compiler = 'node_modules/typescript/bin/tsc';
const linter = 'node_modules/eslint/bin/eslint.js';
const knip = 'node_modules/knip/bin/knip.js';
const cleanupChecks = [
  { file: 'atf-reporting/dist/test/transport.test.js', repetitions: 6, names: [
    'a queued deadline expires without sending the stale request or stopping the active render',
    'an active deadline rejects pending work and terminates the owned process tree',
    'concurrent disposal shares one bounded cleanup of a lingering process tree'
  ] },
  { file: 'atf-reporting/dist/test/publication.test.js', repetitions: 1,
    names: ['retains the original renderer and keeps a setup failure terminal'] }
];
const cleanupPlan = cleanupChecks.flatMap(({ file, repetitions, names }) =>
  Array.from({ length: repetitions }, (_, index) => ({ file, names, iteration: index + 1 })));
const digest = value => createHash('sha256').update(value).digest('hex');
const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
const captureOptions = { cwd: root, encoding: 'utf8', windowsHide: true, timeout: 600_000, maxBuffer: 8 * 1024 * 1024 };

function portable(path) {
  const owned = relative(root, path);
  if (!owned || isAbsolute(owned) || owned === '..' || owned.startsWith('..' + sep))
    throw new Error('QUALITY-SOURCE: Use source paths owned by this project.');
  return owned.split(sep).join('/');
}

function captureInputs() {
  const listed = execFileSync('git', ['ls-files', '-c', '-o', '--exclude-standard', '-z'], captureOptions);
  return [...new Set(listed.split('\0').filter(path => inputPath.test(path)))].sort().flatMap(path => {
    const file = join(root, path);
    const stat = lstatSync(file, { throwIfNoEntry: false });
    if (!stat) return [];
    if (!stat.isFile()) throw new Error('QUALITY-SOURCE: Restore an ordinary input file at ' + path);
    return [{ path, sha256: digest(readFileSync(file)) }];
  });
}

function runNode(args) {
  const start = performance.now();
  const result = spawnSync(process.execPath, args, captureOptions);
  if (result.error) throw result.error;
  if (!Number.isInteger(result.status)) throw new Error('QUALITY-TOOL: Analyzer ended without a native exit code.');
  return { exitCode: result.status, stdout: result.stdout, stderr: result.stderr, durationMs: Math.round(performance.now() - start) };
}

function diagnosticText(text) {
  return text.replaceAll(root.slice(0, -1), '.').replaceAll(root.slice(0, -1).replaceAll('\\', '/'), '.').trim();
}

function compile() {
  const args = [compiler, '-b', '--pretty', 'false'];
  const { stdout, stderr, ...native } = runNode(args);
  const output = diagnosticText(stdout + stderr);
  const findings = output.split(/\r?\n/).filter(Boolean).map(line => {
    const diagnostic = /^(.+?)\((\d+),(\d+)\): error (TS\d+): (.+)$/.exec(line);
    return diagnostic ? { location: diagnostic[1] + ':' + diagnostic[2] + ':' + diagnostic[3],
      rule: diagnostic[4], message: diagnostic[5] }
      : { location: 'TypeScript', rule: 'compiler-output', message: line };
  });
  return { id: 'typescript', title: 'TypeScript strict build', version: readJson(join(root, 'node_modules/typescript/package.json')).version,
    command: ['node', ...args], ...native, findings };
}

function lint(inputs) {
  const args = [linter, '--config', 'config/eslint.config.mjs', pattern, '--format=json', '--max-warnings=0'];
  const { stdout, stderr, ...native } = runNode(args);
  if (native.exitCode > 1) throw new Error('QUALITY-LINT: ' + diagnosticText(stderr || stdout));
  const results = JSON.parse(stdout);
  const files = results.map(row => portable(row.filePath)).sort();
  assert.deepEqual(files, inputs.map(file => file.path).filter(path => sourcePath.test(path)),
    'QUALITY-SCOPE: Check every workspace source and test with exactly one lint profile.');
  const findings = results.flatMap(row => row.messages.map(message => ({
    location: portable(row.filePath) + ':' + (message.line ?? 0) + ':' + (message.column ?? 0),
    rule: message.ruleId ?? 'parse-error', severity: message.severity, message: message.message
  }))).sort((a, b) => a.location.localeCompare(b.location, 'en') || a.rule.localeCompare(b.rule, 'en'));
  return { id: 'eslint', title: 'ESLint typed rules', version: readJson(join(root, 'node_modules/eslint/package.json')).version,
    rulePackVersion: readJson(join(root, 'node_modules/typescript-eslint/package.json')).version,
    command: ['node', ...args], ...native, files: files.length, findings };
}

function knipFindings(report) {
  assert.ok(Array.isArray(report.issues), 'QUALITY-KNIP: Restore the native JSON issue list.');
  return report.issues.flatMap(({ file, owners, ...categories }) => {
    assert.equal(file, portable(resolve(root, file)), 'QUALITY-KNIP: Keep issue paths relative to the project.');
    return Object.entries(categories).flatMap(([rule, occurrences]) => occurrences.map(occurrence => {
      const symbols = Array.isArray(occurrence) ? occurrence : [occurrence];
      assert.ok(symbols.length && symbols.every(symbol => typeof symbol.name === 'string'),
        'QUALITY-KNIP: Restore the native names for ' + rule + '.');
      const first = symbols[0];
      return {
        location: first.line ? file + ':' + first.line + ':' + (first.col ?? 1) : file,
        rule,
        message: symbols.map(symbol => symbol.namespace ? symbol.namespace + '.' + symbol.name : symbol.name)
          .join(rule === 'cycles' ? ' → ' : ', ')
      };
    }));
  });
}

function scanUnused() {
  const args = [knip, '--config', 'config/knip.jsonc', '--no-progress', '--treat-config-hints-as-errors', '--reporter', 'json', '--reporter', 'symbols'];
  const { stdout, stderr, ...native } = runNode(args);
  const details = stdout.split(/\r?\n/);
  const index = details.findIndex(line => line.startsWith('{"issues":'));
  if (native.exitCode > 1 || index < 0) throw new Error('QUALITY-KNIP: ' + diagnosticText(stderr || stdout));
  const [json] = details.splice(index, 1);
  const nativeReport = JSON.parse(json);
  const findings = knipFindings(nativeReport);
  const diagnostics = diagnosticText([...details, stderr].join('\n'));
  return { id: 'knip', title: 'Knip workspace analysis', version: readJson(join(root, 'node_modules/knip/package.json')).version,
    command: ['node', ...args], ...native, findings, nativeReport, diagnostics };
}

function reporting(mode, directory) {
  const pinned = readJson(join(root, 'lib/library-provenance.json')).libraries
    .find(library => library.coordinate.startsWith('atf.api:atf-reporting:'));
  const jar = join(root, pinned.jar);
  assert.equal(digest(readFileSync(jar)), pinned.jarSha256, 'QUALITY-REPORT: Restore the pinned Reporting JAR.');
  const target = join(root, 'atf-reporting/bridge/target');
  const shared = join(target, 'lib');
  const classpath = [join(target, 'classes'), jar, ...readdirSync(shared).filter(name => name.endsWith('.jar')
    && !name.startsWith('atf-reporting-')).sort().map(name => join(shared, name))].join(delimiter);
  const java = process.env.JAVA_HOME
    ? join(process.env.JAVA_HOME, 'bin', process.platform === 'win32' ? 'java.exe' : 'java') : 'java';
  const args = ['-cp', classpath, 'com.atf.reporting.bridge.QualityPublication', mode, directory];
  const audit = JSON.parse(execFileSync(java, args, captureOptions));
  assert.equal(audit.rendererSha256, pinned.jarSha256, 'QUALITY-REPORT: The active renderer must match the pinned JAR.');
  return audit;
}

function cleanupFindings(trials) {
  assert.deepEqual(trials.map(({ file, iteration }) => ({ file, iteration })),
    cleanupPlan.map(({ file, iteration }) => ({ file, iteration })), 'QUALITY-CLEANUP: Restore the original native trial plan.');
  return trials.flatMap(({ cases, exitCode, file, iteration }, index) => {
    assert.deepEqual(cases.map(row => row.name), cleanupPlan[index].names,
      'QUALITY-CLEANUP: Retain every original test outcome in runner order.');
    assert.ok(cases.every(row => ['PASS', 'FAIL', 'SKIP'].includes(row.outcome) && Number.isFinite(row.durationMs)
      && row.durationMs >= 0), 'QUALITY-CLEANUP: Restore native trial verdicts and durations.');
    assert.equal(exitCode === 0, cases.every(row => row.outcome !== 'FAIL'),
      'QUALITY-CLEANUP: Retain the native test process verdict.');
    return cases.filter(row => row.outcome !== 'PASS').map(row => ({
      location: file, rule: 'trial-' + iteration, message: row.name + ' · ' + row.outcome
    }));
  });
}

function qualifyCleanup() {
  const build = compile();
  assert.equal(build.exitCode, 0, 'QUALITY-CLEANUP: Build the current test sources before collecting native evidence.');
  assert.deepEqual(build.findings, [], 'QUALITY-CLEANUP: Resolve compiler diagnostics before collecting native evidence.');
  const reporter = 'scripts/shop-native-reporter.mjs';
  const reporterOption = '--test-reporter=./' + reporter;
  const command = ['node', '--test', '--test-concurrency=1', '--test-reporter=spec', '--test-reporter-destination=stderr',
    reporterOption, '--test-reporter-destination=stdout'];
  const resolvedReporter = '--test-reporter=' + pathToFileURL(join(root, reporter)).href;
  const trials = cleanupPlan.map(({ file, iteration }) => {
    const args = [...command.slice(1).map(option => option === reporterOption ? resolvedReporter : option), file];
    const { stdout, stderr, exitCode, durationMs } = runNode(args);
    const { cases } = JSON.parse(stdout);
    return { file, iteration, exitCode, durationMs, cases, diagnostic: diagnosticText(stderr) };
  });
  const findings = cleanupFindings(trials);
  return { id: 'extent-cleanup', title: 'Extent cleanup and report directories', version: process.version,
    platform: process.platform, build, command, exitCode: trials.some(trial => trial.exitCode !== 0) ? 1 : 0,
    durationMs: trials.reduce((total, trial) => total + trial.durationMs, 0), findings, trials };
}

const args = process.argv.slice(2);
if (args.length === 2 && args[0] === '--verify') {
  const directory = resolve(root, args[1]);
  portable(directory);
  const receipt = readJson(join(directory, 'quality-receipt.json'));
  assert.equal(digest(JSON.stringify(receipt.inputs)), receipt.inputsSha256,
    'QUALITY-SOURCE: Restore the recorded source inventory.');
  for (const check of receipt.checks.filter(check => check.id === 'knip'))
    assert.deepEqual(check.findings, knipFindings(check.nativeReport), 'QUALITY-KNIP: Restore the native findings.');
  for (const check of receipt.checks.filter(check => check.id === 'extent-cleanup')) {
    assert.deepEqual([check.build.id, check.build.exitCode, check.build.findings], ['typescript', 0, []],
      'QUALITY-CLEANUP: Restore the successful test build before the native trials.');
    assert.deepEqual(check.findings, cleanupFindings(check.trials), 'QUALITY-CLEANUP: Restore the native trial outcomes.');
    assert.equal(check.exitCode, check.trials.some(trial => trial.exitCode !== 0) ? 1 : 0,
      'QUALITY-CLEANUP: Restore the aggregate native exit code.');
  }
  const current = reporting('inspect', directory);
  assert.deepEqual(current, readJson(join(directory, 'publication.json')),
    'QUALITY-REPORT: Restore the exact native receipt and Extent report from the same run.');
  console.log('Quality publication verified: ' + portable(directory));
} else if ((args.length === 1 && !args[0].startsWith('-')) || (args.length === 2 && ['--knip', '--cleanup'].includes(args[0]))) {
  const directory = resolve(root, args.at(-1));
  portable(directory);
  if (existsSync(directory)) throw new Error('QUALITY-REPORT: Choose a fresh output directory.');
  const inputs = captureInputs();
  const sourceHead = execFileSync('git', ['rev-parse', 'HEAD'], captureOptions).trim();
  const checks = args[0] === '--knip' ? [scanUnused()]
    : args[0] === '--cleanup' ? [qualifyCleanup()] : [compile(), lint(inputs), scanUnused()];
  assert.deepEqual(captureInputs(), inputs, 'QUALITY-SOURCE: Source files changed during analysis. Start a fresh run.');
  assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], captureOptions).trim(), sourceHead,
    'QUALITY-SOURCE: Git HEAD changed during analysis. Start a fresh run.');
  const receipt = { schemaVersion: 1, sourceHead, node: process.version, inputsSha256: digest(JSON.stringify(inputs)), inputs, checks };
  mkdirSync(dirname(directory), { recursive: true });
  mkdirSync(directory);
  writeFileSync(join(directory, 'quality-receipt.json'), JSON.stringify(receipt, null, 2) + '\n', { flag: 'wx' });
  const audit = reporting('render', directory);
  writeFileSync(join(directory, 'publication.json'), JSON.stringify(audit, null, 2) + '\n', { flag: 'wx' });
  console.log('Extent: ' + portable(join(directory, 'extent-report.html')));
  for (const check of checks) console.log(check.title + ': ' + check.exitCode + ' exit, ' + check.findings.length + ' diagnostics');
  if (checks.some(check => check.exitCode !== 0 || check.findings.length)) process.exitCode = 1;
} else {
  throw new Error('Use npm run quality -- [--knip|--cleanup] <new-project-directory> or npm run quality -- --verify <existing-directory>.');
}
