import { createHash } from 'node:crypto';
import { lstat, open, readdir, realpath } from 'node:fs/promises';
import { constants } from 'node:fs';
import { relative, join, resolve } from 'node:path';
import { Annotation, END, START, StateGraph } from '@langchain/langgraph';

export interface Citation { path: string; sha256: string; firstLine: number; lastLine: number; excerpt: string; matches: number }
const maxBytes = 262_144;
const ephemeral = new Set(['.git','node_modules','dist','artifacts','target']);
const blocked = (name: string) => ephemeral.has(name) || /(^\.env(?:\.|$)|\.local(?:\.|$))/i.test(name);
const tokenize = (text: string) => new Set((text.normalize('NFD').replace(/\p{M}+/gu, '')
  .replace(/([\p{Ll}\p{N}])([\p{Lu}])/gu, '$1 $2').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []));

async function inventory(root: string): Promise<string[]> {
  const candidates = ['README.md','package.json','config/atf.properties','config/practice-shop.properties'];
  async function visit(scope: string, allowed: RegExp) {
    for (const entry of await readdir(join(root, scope), { withFileTypes: true })) {
      if (blocked(entry.name) || entry.isSymbolicLink()) continue;
      const name = scope + '/' + entry.name;
      if (entry.isDirectory()) await visit(name, allowed);
      if (entry.isFile() && allowed.test(entry.name)) candidates.push(name);
    }
  }
  await visit('docs', /\.md$/i);
  for (const module of await readdir(root, { withFileTypes: true })) {
    if (!module.isDirectory() || !/^atf-[a-z-]+$/.test(module.name)) continue;
    await visit(module.name + '/src', /\.ts$/i);
    for (const candidate of ['README.md','package.json']) candidates.push(module.name + '/' + candidate);
  }
  return candidates.sort();
}

export async function retrieve(root: string, query: string, limit = 8): Promise<readonly Citation[]> {
  if (!query.trim() || query.length > 200 || !Number.isInteger(limit) || limit < 1 || limit > 20)
    throw new Error('RAG-QUERY: Use a focused question and 1..20 citations.');
  const base = await realpath(root);
  const terms = [...tokenize(query)].filter(term => term === 'ui' || term.length > 2);
  const ranked: Citation[] = [];
  for (const file of await inventory(base)) {
    const path = resolve(base, file);
    const canonical = await realpath(path).catch(() => undefined);
    if (canonical !== path || relative(base, path).includes('..')) continue;
    const metadata = await lstat(path);
    if (!metadata.isFile() || metadata.size > maxBytes) continue;
    const source = await open(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
    let bytes: Buffer;
    try {
      const buffer = Buffer.alloc(maxBytes + 1);
      const { bytesRead } = await source.read(buffer);
      if (bytesRead > maxBytes) continue;
      bytes = buffer.subarray(0, bytesRead);
    } finally { await source.close(); }
    const lines = new TextDecoder('utf-8', { fatal: true }).decode(bytes).split(/\r?\n/);
    const sha256 = createHash('sha256').update(bytes).digest('hex');
    for (let first = 0; first < lines.length; first += 20) {
      const last = Math.min(first + 20, lines.length);
      const excerpt = lines.slice(first, last).join('\n');
      const words = tokenize(excerpt);
      const matches = terms.filter(term => words.has(term)).length;
      if (matches) ranked.push({ path: file, sha256, firstLine: first + 1, lastLine: last, excerpt, matches });
    }
  }
  return ranked.sort((a,b) => b.matches - a.matches || a.path.localeCompare(b.path, 'en') || a.firstLine - b.firstLine).slice(0, limit);
}

export interface NativeVerdict { readonly verdict: 'PASS' | 'BLOCKED'; readonly findings: readonly string[] }
const state = Annotation.Root({
  question: Annotation<string>(),
  citations: Annotation<readonly Citation[]>(),
  native: Annotation<NativeVerdict | undefined>()
});

export async function reviewCaptured(
  root: string, question: string, verify: () => Promise<NativeVerdict>
): Promise<{ citations: readonly Citation[]; native: NativeVerdict }> {
  const graph = new StateGraph(state)
    .addNode('source_citations', async current => ({ citations: await retrieve(root, current.question) }))
    .addNode('native_verdict', async () => ({ native: await verify() }))
    .addEdge(START, 'source_citations')
    .addEdge('source_citations', 'native_verdict')
    .addEdge('native_verdict', END)
    .compile();
  const result = await graph.invoke({ question, citations: [] });
  if (!result.native || !Array.isArray(result.native.findings)
    || !['PASS','BLOCKED'].includes(result.native.verdict)
    || (result.native.verdict === 'PASS') !== (result.native.findings.length === 0))
    throw new Error('RAG-NATIVE-VERDICT: Return the unchanged result from the owner of the captured evidence.');
  return { citations: result.citations, native: result.native };
}
