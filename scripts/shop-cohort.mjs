import { lstatSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { measureEvidence } from '@atf-ts/governance';

const engines = ['playwright', 'selenium'];
const originals = ['audit.json', 'extent-report.html', 'lifecycle.json', 'native.json'];

function requireEntries(directory, names, folders) {
  if (!lstatSync(directory).isDirectory() || readdirSync(directory).sort().join('\n') !== [...names].sort().join('\n')
    || names.some(name => {
      const entry = lstatSync(join(directory, name));
      return folders.includes(name) ? !entry.isDirectory() : !entry.isFile();
    })) throw new Error('SHOP-PUBLICATION: unexpected cohort inventory at ' + directory);
}

export async function inspectShopCohort(directory, methods, manifest) {
  requireEntries(directory, ['.gitattributes', 'manifest.json', ...engines], engines);
  manifest ??= JSON.parse(readFileSync(join(directory, 'manifest.json'), 'utf8'));
  const runs = manifest.engines;
  if (manifest.schemaVersion !== 2 || !/^[a-f0-9]{40}$/.test(manifest.sourceRevision)
    || !Array.isArray(runs) || runs.map(run => run.engine).sort().join(',') !== engines.join(',')) {
    throw new Error('SHOP-PUBLICATION: invalid source revision or engine inventory');
  }
  const expected = new Map();
  const admitted = [];
  for (const engine of engines) {
    const run = runs.find(row => row.engine === engine);
    const id = run.runId;
    if (typeof id !== 'string' || !new RegExp('^' + engine + '-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$').test(id)
      || run.passed !== methods.length || run.currentSource !== 'PASSED'
      || JSON.stringify(run.caseMethods) !== JSON.stringify(methods)) {
      throw new Error('SHOP-PUBLICATION: wrong run identity or Shop selection for ' + engine);
    }
    const folder = join(directory, engine);
    const report = join(folder, id);
    requireEntries(folder, ['qualification-inputs.json', id], [id]);
    const reportFiles = Object.hasOwn(run.files, engine + '/' + id + '/node-test.tap')
      ? [...originals, 'node-test.tap'] : originals;
    requireEntries(report, reportFiles, []);
    const inputFile = engine + '/qualification-inputs.json';
    const paths = [inputFile, ...reportFiles.map(name => engine + '/' + id + '/' + name)];
    if (Object.keys(run.files).sort().join('\n') !== paths.sort().join('\n')) {
      throw new Error('SHOP-PUBLICATION: unexpected original files for ' + engine);
    }
    for (const path of paths) expected.set(path, run.files[path]);
    const input = JSON.parse(readFileSync(join(directory, inputFile), 'utf8'));
    if (input.sourceRevision !== manifest.sourceRevision || input.engine !== engine) {
      throw new Error('SHOP-PUBLICATION: the fixture receipt belongs to a different source or engine');
    }
    admitted.push({ engine, report: realpathSync(report), id, revision: manifest.sourceRevision });
  }
  const actual = await measureEvidence(directory);
  const originalsFound = actual.filter(file => !['.gitattributes', 'manifest.json'].includes(file.path));
  if (originalsFound.length !== expected.size || originalsFound.some(file => expected.get(file.path) !== file.sha256)) {
    throw new Error('SHOP-PUBLICATION: retained bytes differ from the original manifest');
  }
  return admitted;
}
