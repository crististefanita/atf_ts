import { execFile } from 'node:child_process';
import { realpath } from 'node:fs/promises';
import { isAbsolute, relative } from 'node:path';

const objectId = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/;
const sourceFile = /^100(?:644|755) blob ([a-f0-9]+) +([0-9]+)\t(.+)$/s;
const sourceBudget = 16 * 1024 * 1024;
const maxFileBytes = 262_144;
const generated = new Set(['.git', 'node_modules', 'dist', 'artifacts', 'target']);
const privateSegment = /(^\.env(?:\.|$)|\.local(?:\.|$))/i;
const rootFiles = new Set(['README.md', 'package.json', 'config/atf.properties', 'config/practice-shop.properties']);

export interface GitSnapshot { root: string; commit: string }

function git(root: string, args: string[], input?: string): Promise<Buffer> {
  const env = { ...process.env };
  for (const key of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_COMMON_DIR', 'GIT_INDEX_FILE', 'GIT_OBJECT_DIRECTORY',
    'GIT_ALTERNATE_OBJECT_DIRECTORIES', 'GIT_NAMESPACE', 'GIT_CONFIG', 'GIT_CONFIG_COUNT', 'GIT_CONFIG_PARAMETERS']) {
    delete env[key];
  }
  env.GIT_NO_LAZY_FETCH = '1';
  return new Promise((resolve, reject) => {
    const process = execFile('git', ['--no-optional-locks', '--no-replace-objects', ...args], {
      cwd: root, env, encoding: 'buffer', timeout: 30_000, maxBuffer: sourceBudget + 2 * 1024 * 1024, windowsHide: true
    }, (error, stdout) => {
      if (error) reject(new Error('RAG-SOURCE: Use the root of a Git checkout with readable committed objects.', { cause: error }));
      else resolve(stdout);
    });
    if (input) {
      process.stdin?.on('error', reject);
      process.stdin?.end(input);
    }
  });
}

export async function gitSnapshot(directory: string): Promise<GitSnapshot> {
  const root = await realpath(directory);
  const lines = (await git(root, ['rev-parse', '--show-toplevel', '--verify', 'HEAD^{commit}']))
    .toString('utf8').trimEnd().split(/\r?\n/);
  const [location, commit] = lines;
  if (!location || !isAbsolute(location) || lines.length !== 2 || !commit || !objectId.test(commit)
    || relative(root, await realpath(location)) !== '') {
    throw new Error('RAG-SOURCE: Use the root of a Git checkout with a committed HEAD.');
  }
  return { root, commit };
}

function allowed(path: string): boolean {
  return !/[\\:\u0000-\u001f\ufffd]/u.test(path)
    && path.split('/').every(part => part && part !== '.' && part !== '..' && !generated.has(part.toLowerCase())
      && !privateSegment.test(part))
    && (rootFiles.has(path) || /^docs\/.+\.md$/i.test(path)
      || /^atf-[a-z-]+\/(?:README\.md|package\.json|src\/.+\.ts)$/.test(path));
}

export async function committedSources({ root, commit }: GitSnapshot): Promise<readonly { path: string; bytes: Buffer }[]> {
  const tree = (await git(root, ['ls-tree', '-r', '-l', '-z', '--full-tree', commit])).toString('utf8');
  const inventory = [];
  let total = 0;
  for (const row of tree.split('\0')) {
    const entry = sourceFile.exec(row);
    if (!entry) continue;
    const [, id, size, path] = entry;
    const length = Number(size);
    if (!id || !objectId.test(id) || !path || !allowed(path) || length > maxFileBytes) continue;
    total += length;
    if (total > sourceBudget || inventory.length >= 4096) {
      throw new Error('RAG-SOURCE-LIMIT: Narrow the reviewed source inventory before retrying.');
    }
    inventory.push({ id, path, length });
  }
  if (!inventory.length) return [];
  const batch = await git(root, ['cat-file', '--batch'], inventory.map(file => file.id + '\n').join(''));
  let position = 0;
  const invalid = () => new Error('RAG-SOURCE: Unable to read the exact committed source bytes.');
  const sources = inventory.map(({ id, path, length }) => {
    const end = batch.indexOf(10, position);
    if (end < 0 || batch.toString('ascii', position, end) !== id + ' blob ' + length) throw invalid();
    const first = end + 1;
    position = first + length + 1;
    if (batch[position - 1] !== 10) throw invalid();
    return { path, bytes: batch.subarray(first, position - 1) };
  });
  if (position !== batch.length) throw invalid();
  return sources;
}
