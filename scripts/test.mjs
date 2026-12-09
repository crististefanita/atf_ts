import { existsSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const mode = process.argv[2] ?? '--default';
if (!['--default','--governance','--browsers','--shop'].includes(mode)) throw new Error('Unknown test selection: ' + mode);
const suffix = mode === '--shop' ? '.e2e.js' : mode === '--browsers' ? '.browser.js' : '.test.js';
const tests = [];
for (const module of readdirSync(root).filter(name => /^atf-[a-z-]+$/.test(name))) {
  if (mode === '--governance' && module !== 'atf-governance') continue;
  const dir = join(root, module, 'dist', 'test');
  if (existsSync(dir)) for (const name of readdirSync(dir).filter(name => name.endsWith(suffix))) tests.push(join(dir, name));
}
if (!tests.length) throw new Error('No compiled files for ' + mode + '. Run the TypeScript build first.');
if (mode === '--default' || mode === '--governance') tests.push(join(root, 'scripts', 'shop-cohort.test.mjs'));
const result = spawnSync(process.execPath, ['--test', '--test-concurrency=1', ...tests], { cwd: root, stdio: 'inherit' });
if (result.error) throw result.error;
if (result.status === 0 && (mode === '--default' || mode === '--governance')) {
  const cohort = join(root, 'artifacts', 'reports', 'shop-pliers-20261209');
  const catalog = spawnSync(process.execPath, [join(root, 'scripts', 'compare-shop.mjs'),
    join(cohort, 'playwright'), join(cohort, 'selenium'), '--all'], { cwd: root, stdio: 'inherit' });
  if (catalog.error) throw catalog.error;
  if (catalog.status !== 0) process.exit(catalog.status ?? 1);
  const qualified = spawnSync(process.execPath, [join(root, 'scripts', 'compare-shop.mjs'), '--catalog',
    join(root, 'artifacts', 'reports', 'shop-pliers-current-source-20261209')], { cwd: root, stdio: 'inherit' });
  if (qualified.error) throw qualified.error;
  process.exit(qualified.status ?? 1);
}
process.exit(result.status ?? 1);
