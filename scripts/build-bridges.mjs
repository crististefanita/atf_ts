import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const cwd = fileURLToPath(new URL('../', import.meta.url));
const windows = process.platform === 'win32';
const offline = process.argv.includes('--offline') ? ['-o'] : [];
for (const bridge of ['atf-reporting/bridge/pom.xml', 'atf-governance/bridge/pom.xml']) {
  const args = [...offline, '-B', '-ntp', '-f', bridge, 'package'];
  // Command-line values are internal literals. Windows runs the Maven batch shim through cmd.
  const result = windows
    ? spawnSync('cmd.exe', ['/d', '/c', 'mvn.cmd ' + args.join(' ')], { cwd, stdio: 'inherit' })
    : spawnSync('mvn', args, { cwd, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
