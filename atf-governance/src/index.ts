import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { delimiter, join, relative, resolve } from 'node:path';
import { projectRoot } from '@atf-ts/core';
import { assertEvidenceToolkitPins } from './evidence-toolkit.js';
import { validExecutionSource, type ExecutionSource } from './extent-qualification.js';

export { measureEvidence } from './evidence-toolkit.js';
export * from './extent-qualification.js';

const ignored = new Set(['.git','node_modules','dist','target']);
const bridgeLibs = ['atf-governance-kit-1.0.0-g19.jar','atf-core-1.0.0-c6.jar'];
const kit = 'atf.api:atf-governance-kit:1.0.0-g19';

export interface Finding { rule: string; path: string; message: string; hint: string }
export interface DocumentationAudit { coordinate: string; documents: number; findings: Finding[] }

export function productionDocuments(root: string): string[] {
  const result: string[] = [];
  function visit(parent: string) {
    for (const entry of readdirSync(parent, { withFileTypes: true })) {
      const file = join(parent, entry.name);
      if (entry.isDirectory() && !ignored.has(entry.name)) visit(file);
      if (entry.isFile() && entry.name.endsWith('.md')) result.push(relative(root, file).replaceAll('\\', '/'));
    }
  }
  visit(root);
  return result.sort();
}

function workspaceSourceRoots(root: string): string[] | undefined {
  const manifest = join(root, 'package.json');
  if (!existsSync(manifest)) return undefined;
  const { workspaces } = JSON.parse(readFileSync(manifest, 'utf8')) as { workspaces?: string[] };
  if (!workspaces) return undefined;
  if (!Array.isArray(workspaces) || !workspaces.length
      || workspaces.some(name => typeof name !== 'string' || !/^atf-[a-z-]+$/.test(name))) {
    throw new Error('GOV-COHESION: declare owned workspaces in package.json.');
  }
  return workspaces.flatMap(workspace => existsSync(join(root, workspace, 'test'))
    ? [`${workspace}/src`, `${workspace}/test`]
    : [`${workspace}/src`]);
}

function spawnBridge(entry: string, owner: string, args: readonly string[], input?: string) {
  const target = join(owner, 'atf-governance', 'bridge', 'cli', 'target');
  const dep = join(target, 'lib');
  const classpath = [join(target, 'classes'), ...bridgeLibs.map(name => join(owner, 'lib', name)),
    ...readdirSync(dep).filter(name => name.endsWith('.jar') && !bridgeLibs.includes(name)).sort().map(name => join(dep, name))
  ].join(delimiter);
  const java = process.env.JAVA_HOME
    ? join(process.env.JAVA_HOME, 'bin', process.platform === 'win32' ? 'java.exe' : 'java') : 'java';
  const output = spawnSync(java, ['-cp', classpath, 'com.atf.governance.bridge.' + entry, ...args], {
    cwd: owner, input, encoding: 'utf8', windowsHide: true, timeout: 120_000, maxBuffer: 8 * 1024 * 1024
  });
  if (output.error) throw output.error;
  return output;
}

function bridge(entry: string, input: unknown, owner: string): unknown {
  const output = spawnBridge(entry, owner, [], JSON.stringify(input) + '\n');
  if (output.status !== 0) throw new Error('Java governance bridge failed. Build it with npm run build:bridges.\n' + output.stderr.trim());
  return JSON.parse(output.stdout) as unknown;
}

export function executionSource(root = projectRoot(), expected?: ExecutionSource,
  stage: 'sources' | 'after-build' | 'run' = 'run'): ExecutionSource {
  const sourceOnly = stage === 'sources';
  const snapshot = bridge('SourceInputAudit', { root, selection: 'shop', expected, sourceOnly, afterBuild: stage === 'after-build' }, root);
  if (!validExecutionSource(snapshot, sourceOnly)) throw new Error('REPORT-SOURCE: the bridge returned an invalid source snapshot.');
  return snapshot;
}

export function auditTestChanges(base: string, receipts = '-', root = projectRoot(), owner = projectRoot()) {
  const result = runTestChangeCommand('check', base, receipts, [], root, owner);
  return { exitCode: result.exitCode, output: [result.stdout.trim(), result.stderr.trim()].filter(Boolean).join('\n') };
}

export function runTestChangeCommand(action: string, base: string, receipts = '-', extra: readonly string[] = [],
  root = projectRoot(), owner = projectRoot()) {
  const args = action === 'node-reporter' ? [action] : [action, resolve(root), base, 'docs/feedback',
    'docs/governance/ATF_Test_Changes_Baseline.md', 'config/test-change-paths.txt',
    receipts === '-' ? receipts : resolve(root, receipts), ...extra];
  const result = spawnBridge('TestChangeAudit', owner, args);
  return { exitCode: result.status ?? 1, stdout: result.stdout, stderr: result.stderr };
}

export function auditDocumentation(
  root: string, documents = productionDocuments(root), englishRoot?: string, owner = projectRoot()
): DocumentationAudit {
  const result = bridge('MarkdownLinkAudit', {
    root: resolve(root), documents, englishRoot, sourceRoots: workspaceSourceRoots(root)
  }, owner) as DocumentationAudit;
  if (result.coordinate !== kit || result.documents !== documents.length || !Array.isArray(result.findings))
    throw new Error('The active Markdown audit does not match the pinned Governance Kit.');
  return result;
}

export function auditEditions(englishRoot: string, romanianRoot: string): Finding[] {
  const english = productionDocuments(englishRoot);
  const romanian = productionDocuments(romanianRoot);
  if (JSON.stringify(english) !== JSON.stringify(romanian))
    return [{ rule: 'EDITION-INVENTORY', path: 'docs', message: 'Markdown paths differ between editions.',
      hint: 'Keep one document at the same path in main and main_RO.' }];
  return [...auditDocumentation(englishRoot, english).findings, ...auditDocumentation(romanianRoot, romanian, englishRoot).findings];
}

export function assertLibraryPins(root = projectRoot()): void {
  assertEvidenceToolkitPins(root);
  type Publication = { jar: string; pom: string; jarSha256: string; pomSha256: string; sourceArchive?: string; sourceArchiveSha256?: string };
  const manifest = JSON.parse(readFileSync(join(root, 'lib', 'library-provenance.json'), 'utf8')) as {
    libraries: Publication[]
  };
  const governance = JSON.parse(readFileSync(join(root, 'lib', 'governance-provenance.json'), 'utf8')) as {
    governance: Publication; lexicalCore: Publication
  };
  if (!Array.isArray(manifest.libraries) || manifest.libraries.length < 1) throw new Error('The publication manifest is empty.');
  for (const library of [...manifest.libraries, governance.governance, governance.lexicalCore]) for (const [file, hash] of [
    [library.jar, library.jarSha256], [library.pom, library.pomSha256], [library.sourceArchive, library.sourceArchiveSha256]
  ]) {
    if (!file && !hash) continue;
    if (!file || !hash || !/^lib\/[a-zA-Z0-9._-]+$/.test(file)
      || createHash('sha256').update(readFileSync(join(root, file))).digest('hex') !== hash)
      throw new Error('Publication checksum mismatch. Restore the exact producer file: ' + file);
  }
}
