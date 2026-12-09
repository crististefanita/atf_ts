import { createHash } from 'node:crypto';
import { createReadStream, lstatSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compareQualifications, executionSource, inspectQualification, measureEvidence } from '@atf-ts/governance';
import { projectRoot } from '@atf-ts/core';
import { pauseCapturedReview, resumeCapturedReview } from '@atf-ts/rag';
import { inspectPublishedExtent, publicationVerifierPaths, resolvePublicationVerifier } from '@atf-ts/reporting';
import { scenarios } from '@atf-ts/shop';
import { inspectShopCohort } from './shop-cohort.mjs';

const argumentsGiven = process.argv.slice(2);
const admitted = argumentsGiven[0] === '--catalog' && argumentsGiven.length === 2
  ? await inspectShopCohort(resolve(argumentsGiven[1]), scenarios.map(row => row.method)) : undefined;
const [playwright, selenium, ...options] = admitted ? [...admitted.map(row => row.report), '--all'] : argumentsGiven;
const fullSelection = options[0] === '--all';
const comparison = fullSelection ? options.slice(1) : options;
const currentSource = comparison[0] === '--current-source';
const [mode, checkpoint, question, ...extra] = currentSource ? comparison.slice(1) : comparison;
if (!playwright || !selenium || extra.length || ((fullSelection || currentSource) && (mode === '--pause' || mode === '--resume'))
  || ((mode === '--pause' || mode === '--resume') ? !checkpoint || (mode === '--pause' ? !question : !!question)
    : (mode !== undefined && mode !== '--json') || checkpoint !== undefined)) {
  throw new Error('Use --catalog DIRECTORY for a published cohort, or supply both run directories and optionally --all, --current-source and --json. Use --pause or --resume with the archived purchase cohort.');
}

const root = projectRoot();
const reports = join(root, 'artifacts', 'reports');
const catalog = join(reports, 'shop-qualification-20261205.json');
const accepted = JSON.parse(readFileSync(catalog, 'utf8'));
const archive = join(realpathSync(reports), 'accepted');
const qualified = join(realpathSync(reports), 'shop-pliers-20261209');
const selected = fullSelection ? scenarios : scenarios.filter(row => row.policy !== 'catalog');
const directories = [playwright, selenium].map(run => realpathSync(resolve(run)));

function qualification() {
  const manifest = JSON.parse(readFileSync(join(qualified, 'manifest.json'), 'utf8'));
  if (manifest.schemaVersion !== 1 || !/^[a-f0-9]{40}$/.test(manifest.sourceRevision)
    || !Array.isArray(manifest.engines) || manifest.engines.map(row => row.name).sort().join(',') !== 'playwright,selenium') {
    throw new Error('SHOP-PUBLICATION: Restore the declared source revision and both engine records.');
  }
  return manifest;
}

async function inspect(run) {
  if (admitted) {
    const entry = admitted.find(row => row.report === run);
    if (!entry) throw new Error('SHOP-PUBLICATION: use the admitted original run directories');
    const result = await inspectQualification(run, selected);
    const lifecycle = JSON.parse(readFileSync(join(run, 'lifecycle.json'), 'utf8'));
    if (![3, 4].includes(result.receipt.schemaVersion) || result.receipt.sourceHead !== entry.revision
      || result.receipt.runId !== entry.id || result.receipt.engine !== entry.engine
      || lifecycle.engine !== entry.engine || lifecycle.invocations.some(row => row.releaseStatus !== 'RELEASED')
      || JSON.stringify(lifecycle.invocations.map(row => row.identity.split('#').at(-1)).sort())
        !== JSON.stringify(selected.map(row => row.method).sort())) {
      throw new Error('SHOP-PUBLICATION: the native verdict belongs to another run or source revision');
    }
    return result;
  }
  if (dirname(run) === qualified) {
    const manifest = qualification();
    const recorded = manifest.engines.find(row => row.name === basename(run));
    const names = ['audit.json', 'extent-report.html', 'native.json', 'qualification-inputs.json'];
    if (!fullSelection || !recorded || recorded.passed !== scenarios.length
      || JSON.stringify(recorded.caseMethods) !== JSON.stringify(scenarios.map(row => row.method))
      || JSON.stringify(Object.keys(recorded.files).sort()) !== JSON.stringify(names)) {
      throw new Error('SHOP-PUBLICATION: Use --all and restore the exact six cases and their archived files.');
    }
    const native = JSON.parse(readFileSync(join(run, 'native.json'), 'utf8'));
    const result = await inspectQualification(run, selected, native.runId, recorded.files['qualification-inputs.json']);
    const inputs = JSON.parse(readFileSync(join(run, 'qualification-inputs.json'), 'utf8'));
    if (result.files.length !== names.length || result.files.some(file => recorded.files[file.path] !== file.sha256)
      || result.receipt.sourceHead !== manifest.sourceRevision || result.receipt.engine !== recorded.name
      || inputs.sourceRevision !== manifest.sourceRevision || inputs.engine !== recorded.name) {
      throw new Error('SHOP-PUBLICATION: Restore the genuine files, source revision and engine input receipt.');
    }
    return result;
  }
  const archived = accepted.runs.find(row => run === join(archive, row.engine));
  const result = await inspectQualification(run, selected, archived?.runId);
  if (archived && (archived.engine !== result.receipt.engine || JSON.stringify(archived.files) !== JSON.stringify(result.files))) {
    throw new Error('SHOP-PUBLICATION: Restore the original report bytes from the accepted index.');
  }
  return result;
}

async function compare(java) {
  const left = await inspect(directories[0]);
  const right = await inspect(directories[1]);
  const findings = compareQualifications(left, right).map(finding =>
    finding.rule + ' ' + finding.message + ' Repair hint: ' + finding.hint);
  if (currentSource && !findings.length) {
    for (const { receipt } of [left, right]) {
      if (receipt.schemaVersion !== 3 && receipt.schemaVersion !== 4)
        throw new Error('REPORT-SOURCE: qualify a new run with a committed execution snapshot.');
      executionSource(root, receipt.executionSource);
    }
  }
  if (!findings.length) findings.push(...directories.flatMap(run => inspectPublishedExtent(root, run, java)));
  return { findings, runs: [left, right] };
}

async function hashFile(path) {
  const digest = createHash('sha256');
  for await (const chunk of createReadStream(path)) digest.update(chunk);
  return digest.digest('hex');
}

async function executable(path) {
  path = realpathSync(path);
  return { path, sha256: await hashFile(path) };
}

async function identify() {
  const paths = [fileURLToPath(import.meta.url), catalog, join(root, 'package-lock.json'),
    ...['rag', 'core', 'governance', 'reporting', 'shop', 'shop-contracts', 'api', 'ui'].map(name =>
      join(root, 'atf-' + name, 'dist', 'src')), ...publicationVerifierPaths(root)];
  const inputs = await Promise.all(paths.map(async path => [
    relative(root, path).replaceAll('\\', '/'), statSync(path).isDirectory()
      ? await measureEvidence(path, root) : await hashFile(path)
  ]));
  const [node, java] = await Promise.all([executable(process.execPath), executable(resolvePublicationVerifier())]);
  return { executables: { node, java }, inputsSha256: createHash('sha256').update(JSON.stringify(inputs)).digest('hex') };
}

if (mode === '--pause' || mode === '--resume') {
  if (directories[0] !== join(archive, 'playwright') || directories[1] !== join(archive, 'selenium')) {
    throw new Error('RAG-EVIDENCE: Select the original Playwright and Selenium directories from the accepted catalog in that order.');
  }
  const checkpointPath = join(realpathSync(dirname(resolve(checkpoint))), basename(checkpoint));
  const within = relative(realpathSync(root), checkpointPath);
  if (!isAbsolute(within) && within !== '..' && !within.startsWith('..' + sep)) {
    throw new Error('RAG-CHECKPOINT: Keep the checkpoint in an existing directory outside the checkout.');
  }
  const verifier = {
    identify,
    async verify(_, identity) {
      const { findings } = await compare(identity.executables.java.path);
      return { verdict: findings.length ? 'BLOCKED' : 'PASS', findings };
    }
  };
  if (mode === '--pause') {
    const result = await pauseCapturedReview(root, question, archive, verifier);
    writeFileSync(checkpointPath, JSON.stringify(result.checkpoint) + '\n', { flag: 'wx' });
    console.log(JSON.stringify({ state: 'PAUSED', citations: result.citations }, null, 2));
  } else {
    if (!lstatSync(checkpointPath).isFile()) throw new Error('RAG-CHECKPOINT: Restore the original checkpoint file.');
    const saved = JSON.parse(readFileSync(checkpointPath, 'utf8'));
    const result = await resumeCapturedReview(root, archive, saved, verifier);
    console.log(JSON.stringify(result, null, 2));
    if (result.native.verdict === 'BLOCKED') process.exitCode = 1;
  }
} else {
  const { findings, runs } = await compare();
  for (const finding of findings) console.error(finding);
  if (findings.length) process.exitCode = 1;
  else if (mode === '--json') {
    console.log(JSON.stringify({ schemaVersion: 1, runs: runs.map(({ receipt, files }) => ({
      engine: receipt.engine, runId: receipt.runId, sourceHead: receipt.sourceHead,
      exitCode: receipt.exitCode, cases: receipt.cases, files
    })) }, null, 2));
  } else console.log('Both engines passed the same ' + selected.length + ' Shop cases with matching checkpoint expectations.');
}
