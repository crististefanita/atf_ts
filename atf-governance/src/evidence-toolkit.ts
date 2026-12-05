import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { projectRoot } from '@atf-ts/core';

export interface EvidenceFile { path: string; bytes: number; sha256: string }

interface ToolkitDescriptor {
  api: number;
  version: string;
  archive: string;
  archiveSha256: string;
  loader: string;
  loaderSha256: string;
}

interface ToolkitLoader {
  loadToolkit(options: { projectRoot: string; descriptor: ToolkitDescriptor }): Promise<{
    load(entry: 'tools/evidence/evidence-inventory.mjs'): Promise<{
      inventoryEvidence(directory: string): Promise<EvidenceFile[]>;
    }>;
  }>;
}

function assertPinnedFile(root: string, file: string, sha256: string): string {
  const lib = join(realpathSync(root), 'lib');
  const path = join(root, file);
  if (!/^lib\/atf-governance-kit-[\da-z.-]+-tools(?:-loader\.mjs|\.zip)$/.test(file)
    || !/^[a-f0-9]{64}$/.test(sha256)
    || !lstatSync(path).isFile() || dirname(realpathSync(path)) !== lib
    || createHash('sha256').update(readFileSync(path)).digest('hex') !== sha256) {
    throw new Error('GOV-TOOLS-PIN: restore the exact J0 evidence Toolkit file: ' + file);
  }
  return path;
}

function readDescriptor(root: string): ToolkitDescriptor {
  return JSON.parse(readFileSync(join(root, 'lib', 'evidence-toolkit.json'), 'utf8')) as ToolkitDescriptor;
}

export function assertEvidenceToolkitPins(root: string): void {
  const descriptor = readDescriptor(root);
  assertPinnedFile(root, descriptor.loader, descriptor.loaderSha256);
  assertPinnedFile(root, descriptor.archive, descriptor.archiveSha256);
}

export async function measureEvidence(directory: string, root = projectRoot()): Promise<EvidenceFile[]> {
  const descriptor = readDescriptor(root);
  const loader = assertPinnedFile(root, descriptor.loader, descriptor.loaderSha256);
  const { loadToolkit } = await import(pathToFileURL(loader).href) as ToolkitLoader;
  const toolkit = await loadToolkit({ projectRoot: root, descriptor });
  const { inventoryEvidence } = await toolkit.load('tools/evidence/evidence-inventory.mjs');
  return inventoryEvidence(directory);
}
