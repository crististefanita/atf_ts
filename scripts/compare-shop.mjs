import { createHash } from 'node:crypto';
import { createReadStream, lstatSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compareQualifications, inspectQualification, measureEvidence } from '@atf-ts/governance';
import { projectRoot } from '@atf-ts/core';
import { pauseCapturedReview, resumeCapturedReview } from '@atf-ts/rag';
import { inspectPublishedExtent, publicationVerifierPaths, resolvePublicationVerifier } from '@atf-ts/reporting';
import { scenarios } from '@atf-ts/shop';

const [playwright, selenium, ...options] = process.argv.slice(2);
const fullSelection = options[0] === '--all';
const [mode, checkpoint, question, ...extra] = fullSelection ? options.slice(1) : options;
if (!playwright || !selenium || extra.length || (fullSelection && (mode === '--pause' || mode === '--resume'))
  || ((mode === '--pause' || mode === '--resume') ? !checkpoint || (mode === '--pause' ? !question : !!question)
    : (mode !== undefined && mode !== '--json') || checkpoint !== undefined)) {
  throw new Error('Supply both engine directories and optionally --all and --json. Use --pause or --resume with the archived purchase cohort.');
}

const root = projectRoot();
const reports = join(root, 'artifacts', 'reports');
const catalog = join(reports, 'shop-qualification-20261205.json');
const accepted = JSON.parse(readFileSync(catalog, 'utf8'));
const archive = join(realpathSync(reports), 'accepted');
const selected = fullSelection ? scenarios : scenarios.filter(row => row.policy !== 'catalog');
const directories = [playwright, selenium].map(run => realpathSync(resolve(run)));

async function inspect(run) {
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
