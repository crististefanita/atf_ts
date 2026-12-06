import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Annotation, END, START, StateGraph } from '@langchain/langgraph';
import { measureEvidence } from '@atf-ts/governance';
import { committedSources, gitSnapshot, type GitSnapshot } from './git-sources.js';

export interface Citation { path: string; sha256: string; firstLine: number; lastLine: number; excerpt: string; matches: number }
const tokenize = (text: string) => new Set((text.normalize('NFD').replace(/\p{M}+/gu, '')
  .replace(/([\p{Ll}\p{N}])([\p{Lu}])/gu, '$1 $2').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []));
const digest = (data: string | Uint8Array) => createHash('sha256').update(data).digest('hex');
const toolkitRoot = fileURLToPath(new URL('../../../', import.meta.url));
const checkpointLimit = 8 * 1024 * 1024;

function validateQuery(query: string, limit: number): void {
  if (!query.trim() || query.length > 200 || !Number.isInteger(limit) || limit < 1 || limit > 20)
    throw new Error('RAG-QUERY: Use a focused question and 1..20 citations.');
}

async function rank(snapshot: GitSnapshot, query: string, limit: number): Promise<readonly Citation[]> {
  const terms = [...tokenize(query)].filter(term => term === 'ui' || term.length > 2);
  const ranked: Citation[] = [];
  for (const { path, bytes } of await committedSources(snapshot)) {
    const lines = new TextDecoder('utf-8', { fatal: true }).decode(bytes).split(/\r?\n/);
    const sha256 = digest(bytes);
    for (let first = 0; first < lines.length; first += 20) {
      const last = Math.min(first + 20, lines.length);
      const excerpt = lines.slice(first, last).join('\n');
      const words = tokenize(excerpt);
      const matches = terms.filter(term => words.has(term)).length;
      if (matches) ranked.push({ path, sha256, firstLine: first + 1, lastLine: last, excerpt, matches });
    }
  }
  return ranked.sort((a,b) => b.matches - a.matches || a.path.localeCompare(b.path, 'en') || a.firstLine - b.firstLine).slice(0, limit);
}

export async function retrieve(root: string, query: string, limit = 8): Promise<readonly Citation[]> {
  validateQuery(query, limit);
  return rank(await gitSnapshot(root), query, limit);
}

export interface NativeVerdict { readonly verdict: 'PASS' | 'BLOCKED'; readonly findings: readonly string[] }
interface ReviewResult { citations: readonly Citation[]; native: NativeVerdict }
export interface ReviewCheckpoint { readonly version: 1 | 2; readonly payload: string; readonly sha256: string }
export interface VerifierIdentity {
  readonly executables: Readonly<Record<string, { readonly path: string; readonly sha256: string }>>;
  readonly inputsSha256: string;
}
export interface CapturedVerifier {
  identify(): Promise<VerifierIdentity>;
  verify(directory: string, identity: VerifierIdentity): Promise<NativeVerdict>;
}

const state = Annotation.Root({
  citations: Annotation<readonly Citation[]>(),
  native: Annotation<NativeVerdict | undefined>()
});

export async function reviewCaptured(
  root: string, question: string, verify: () => Promise<NativeVerdict>
): Promise<ReviewResult> {
  return reviewGraph(() => retrieve(root, question), verify);
}

async function reviewGraph(cite: () => Promise<readonly Citation[]>, verify: () => Promise<NativeVerdict>): Promise<ReviewResult> {
  const graph = new StateGraph(state)
    .addNode('source_citations', async () => ({ citations: await cite() }))
    .addNode('native_verdict', async () => ({ native: await verify() }))
    .addEdge(START, 'source_citations')
    .addEdge('source_citations', 'native_verdict')
    .addEdge('native_verdict', END)
    .compile();
  const result = await graph.invoke({ citations: [] });
  if (!result.native || !Array.isArray(result.native.findings)
    || !['PASS','BLOCKED'].includes(result.native.verdict)
    || (result.native.verdict === 'PASS') !== (result.native.findings.length === 0))
    throw new Error('RAG-NATIVE-VERDICT: Return the unchanged result from the owner of the captured evidence.');
  return { citations: result.citations, native: result.native };
}

async function captureReview(root: string, question: string, evidenceDirectory: string,
  verifier?: Pick<CapturedVerifier, 'identify'>) {
  validateQuery(question, 8);
  const source = await gitSnapshot(root);
  const [citations, evidence, identity] = await Promise.all([
    rank(source, question, 8), measureEvidence(evidenceDirectory, toolkitRoot), verifier?.identify()
  ]);
  if ((await gitSnapshot(root)).commit !== source.commit) {
    throw new Error('RAG-INPUT-CHANGED: The source commit moved during capture. Capture a new review.');
  }
  const payload = JSON.stringify({
    question, sourceHead: source.commit, citationsSha256: digest(JSON.stringify(citations)), evidence, verifier: identity
  });
  if (Buffer.byteLength(payload) > checkpointLimit) throw new Error('RAG-EVIDENCE: Narrow the captured evidence inventory.');
  return { citations, evidence, identity, payload };
}

export async function pauseCapturedReview(root: string, question: string, evidenceDirectory: string,
  verifier?: Pick<CapturedVerifier, 'identify'>): Promise<{ checkpoint: ReviewCheckpoint; citations: readonly Citation[] }> {
  const { citations, evidence, payload } = await captureReview(root, question, evidenceDirectory, verifier);
  if (!evidence.length) throw new Error('RAG-EVIDENCE: Supply an owned directory with captured native evidence.');
  return { checkpoint: { version: verifier ? 2 : 1, payload, sha256: digest(payload) }, citations };
}

export async function resumeCapturedReview(root: string, evidenceDirectory: string, checkpoint: ReviewCheckpoint,
  verify: CapturedVerifier | ((evidenceDirectory: string) => Promise<NativeVerdict>)): Promise<ReviewResult> {
  const verifier = typeof verify === 'function' ? undefined : verify;
  if (checkpoint?.version !== (verifier ? 2 : 1) || typeof checkpoint.payload !== 'string'
    || Buffer.byteLength(checkpoint.payload) > checkpointLimit || checkpoint.sha256 !== digest(checkpoint.payload)) {
    throw new Error('RAG-CHECKPOINT: Restore the original captured review checkpoint.');
  }
  const { payload } = checkpoint;
  const directory = resolve(evidenceDirectory);
  let saved: { question?: unknown; verifier?: unknown } | null;
  try {
    saved = JSON.parse(payload) as typeof saved;
  } catch (error) {
    throw new Error('RAG-CHECKPOINT: Restore the original captured review checkpoint.', { cause: error });
  }
  const question = saved?.question;
  if (typeof question !== 'string') throw new Error('RAG-CHECKPOINT: Restore the original captured question.');
  const exactCapture = async () => {
    const captured = await captureReview(root, question, directory, verifier);
    if (verifier && JSON.stringify(captured.identity) !== JSON.stringify(saved?.verifier)) {
      throw new Error('RAG-VERIFIER-CHANGED: Restore the recorded executables and verifier inputs or capture a new review.');
    }
    if (captured.payload !== payload) {
      throw new Error('RAG-INPUT-CHANGED: The committed source, citations or evidence differ. Capture a new review.');
    }
    return captured;
  };
  const captured = await exactCapture();
  const result = await reviewGraph(() => Promise.resolve(captured.citations), () => {
    if (typeof verify === 'function') return verify(directory);
    if (!captured.identity) throw new Error('RAG-CHECKPOINT: Capture a new review with the native verifier.');
    return verify.verify(directory, captured.identity);
  });
  await exactCapture();
  return result;
}
