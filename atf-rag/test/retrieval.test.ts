import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pauseCapturedReview, resumeCapturedReview, retrieve, reviewCaptured, type CapturedVerifier, type ReviewCheckpoint, type VerifierIdentity } from '../src/index.js';

const root = fileURLToPath(new URL('../../../',import.meta.url));

async function fixture(run: (fixture: { source: string; evidence: string; git: (...args: string[]) => string }) => Promise<void>) {
  const target = join(root, 'target');
  await mkdir(target, { recursive: true });
  const directory = await mkdtemp(join(target, 'rag-check-'));
  try {
    const source = join(directory, 'owned project');
    const evidence = join(directory, 'native evidence');
    await mkdir(join(source, 'docs'), { recursive: true });
    await mkdir(evidence);
    const git = (...args: string[]) => execFileSync('git', args, { cwd: source, encoding: 'utf8' }).trim();
    git('init', '-q');
    git('config', 'core.autocrlf', 'false');
    git('config', 'user.name', 'ATF RAG test');
    git('config', 'user.email', 'atf-rag@example.test');
    await writeFile(join(source, 'docs', 'source.md'), 'Quartz checkout source\n');
    await writeFile(join(source, 'docs', 'fixture.local.md'), 'Private quartz fixture\n');
    await writeFile(join(evidence, 'native.json'), '{"outcome":"PASS"}\n');
    git('add', '.');
    const blob = git('hash-object', 'docs/source.md');
    git('update-index', '--add', '--cacheinfo', '120000,' + blob + ',docs/linked.md');
    git('commit', '-qm', 'Capture source');
    await run({ source, evidence, git });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

test('cites bounded tracked source without replacing the native verdict', async () => {
  const results = await retrieve(root,'browser timeout configuration',4);
  assert.equal(results.length,4);
  assert.ok(results.every(row => row.lastLine - row.firstLine < 20 && /^[a-f0-9]{64}$/.test(row.sha256)));
  assert.ok(results.every(row => !/node_modules|\.local\.|artifacts|target/.test(row.path)));
  let calls = 0;
  const audit = await reviewCaptured(root,'checkout invoice',async () => {
    calls += 1;
    return {verdict:'BLOCKED',findings:['Missing native receipt']};
  });
  assert.equal(calls,1);
  assert.equal(audit.native.verdict,'BLOCKED');
  await assert.rejects(reviewCaptured(root,'checkout',async () => ({verdict:'PASS',findings:['Failure']})),/unchanged result/);
});

test('cites committed Git blobs while excluding staged additions, private paths and Git links', () => fixture(async ({ source, git }) => {
  await writeFile(join(source, 'docs', 'source.md'), 'Working copy quartz edit\n');
  await writeFile(join(source, 'docs', 'untracked.md'), 'Untracked quartz text\n');
  await writeFile(join(source, 'docs', 'staged.md'), 'Staged quartz text\n');
  git('add', 'docs/staged.md');
  const result = await retrieve(source, 'quartz');
  assert.deepEqual(result.map(citation => [citation.path, citation.excerpt]), [
    ['docs/source.md', 'Quartz checkout source\n']
  ]);
  await assert.rejects(retrieve(join(source, 'docs'), 'quartz'), /RAG-SOURCE/);
}));

test('resumes a serialized capture with original verdicts and refuses changed inputs before verification', () => fixture(async ({ source, evidence, git }) => {
  const paused = await pauseCapturedReview(source, 'quartz', evidence);
  const checkpoint = JSON.parse(JSON.stringify(paused.checkpoint)) as ReviewCheckpoint;
  const native = { verdict: 'BLOCKED' as const, findings: ['Missing native check'] };
  let calls = 0;
  const verify = async (directory: string) => {
    assert.equal(directory, evidence);
    calls += 1;
    return native;
  };
  assert.deepEqual(await resumeCapturedReview(source, evidence, checkpoint, verify), {
    citations: paused.citations, native
  });
  await assert.rejects(resumeCapturedReview(source, evidence, { ...checkpoint, payload: '{}'}, verify), /RAG-CHECKPOINT/);
  const proof = join(evidence, 'native.json');
  await writeFile(proof, '{"outcome":"FAIL"}\n');
  await assert.rejects(resumeCapturedReview(source, evidence, checkpoint, verify), /RAG-INPUT-CHANGED/);
  await rm(proof);
  await assert.rejects(resumeCapturedReview(source, evidence, checkpoint, verify), /RAG-INPUT-CHANGED/);
  await writeFile(proof, '{"outcome":"PASS"}\n');
  await writeFile(join(evidence, 'extra.json'), '{}');
  await assert.rejects(resumeCapturedReview(source, evidence, checkpoint, verify), /RAG-INPUT-CHANGED/);
  await rm(join(evidence, 'extra.json'));
  await writeFile(join(source, 'docs', 'source.md'), 'Changed quartz source\n');
  git('add', 'docs/source.md');
  git('commit', '-qm', 'Advance source');
  await assert.rejects(resumeCapturedReview(source, evidence, checkpoint, verify), /RAG-INPUT-CHANGED/);
  assert.equal(calls, 1);
}));

test('refuses to publish a verdict if evidence changes inside the native check', () => fixture(async ({ source, evidence }) => {
  const { checkpoint } = await pauseCapturedReview(source, 'quartz', evidence);
  await assert.rejects(resumeCapturedReview(source, evidence, checkpoint, async directory => {
    await writeFile(join(directory, 'native.json'), '{"outcome":"FAIL"}\n');
    return { verdict: 'PASS', findings: [] };
  }), /RAG-INPUT-CHANGED/);
}));

test('pins the native verifier before execution and rechecks it before returning the verdict', () => fixture(async ({ source, evidence }) => {
  const folder = join(source, 'test-verifier');
  await mkdir(folder);
  const original = join(folder, 'node-original');
  const alternate = join(folder, 'node-alternative');
  const contents = 'owned verifier fixture';
  await writeFile(original, contents);
  await writeFile(alternate, contents);
  let current = original;
  let calls = 0;
  let driftDuringVerification = false;
  const verifier: CapturedVerifier = {
    async identify(): Promise<VerifierIdentity> {
      return {
        executables: { node: { path: current, sha256: createHash('sha256').update(await readFile(current)).digest('hex') } },
        inputsSha256: 'a'.repeat(64)
      };
    },
    async verify(directory, identity) {
      assert.equal(directory, evidence);
      assert.equal(identity.executables.node?.path, original);
      calls += 1;
      if (driftDuringVerification) await writeFile(original, contents + ' changed during verification');
      return { verdict: 'PASS', findings: [] };
    }
  };

  const { checkpoint, citations } = await pauseCapturedReview(source, 'quartz', evidence, verifier);
  const saved = JSON.parse(JSON.stringify(checkpoint)) as ReviewCheckpoint;
  assert.equal(saved.version, 2);
  current = alternate;
  await assert.rejects(resumeCapturedReview(source, evidence, saved, verifier), /RAG-VERIFIER-CHANGED/);
  current = original;
  await writeFile(original, contents + ' changed bytes');
  await assert.rejects(resumeCapturedReview(source, evidence, saved, verifier), /RAG-VERIFIER-CHANGED/);
  assert.equal(calls, 0);

  await writeFile(original, contents);
  assert.deepEqual(await resumeCapturedReview(source, evidence, saved, verifier), {
    citations, native: { verdict: 'PASS', findings: [] }
  });
  const legacy = await pauseCapturedReview(source, 'quartz', evidence);
  await assert.rejects(resumeCapturedReview(source, evidence, legacy.checkpoint, verifier), /RAG-CHECKPOINT/);
  driftDuringVerification = true;
  await assert.rejects(resumeCapturedReview(source, evidence, saved, verifier), /RAG-VERIFIER-CHANGED/);
  assert.equal(calls, 2);
}));
