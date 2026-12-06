import { spawn } from 'node:child_process';
import { appendFileSync, existsSync, renameSync, writeFileSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { createInterface } from 'node:readline';

const directory = process.argv[2];
if (!directory || !isAbsolute(directory)) throw new Error('Supply an absolute evidence directory for this fixture.');
const input = createInterface({ input: process.stdin });
const write = (id, result = {}) => console.log(JSON.stringify({ id, ok: true, result }));
const publish = (name, value) => {
  const pending = join(directory, name + '.pending');
  writeFileSync(pending, value, { flag: 'wx' });
  renameSync(pending, join(directory, name));
};

input.on('line', line => {
  const { id, op } = JSON.parse(line);
  appendFileSync(join(directory, 'operations.txt'), op + '\n');
  if (op === 'flush') {
    const timer = setInterval(() => {
      if (!existsSync(join(directory, 'release'))) return;
      clearInterval(timer);
      write(id);
    }, 20);
    return;
  }
  if (op === 'hold' || op === 'linger') {
    const descendant = spawn(process.execPath, ['-e', 'setInterval(() => {}, 250)'], { stdio: 'ignore', windowsHide: true });
    publish('descendant.pid', String(descendant.pid));
    if (op === 'linger') write(id);
    return;
  }
  write(id, { pid: process.pid });
});

publish('ready', process.cwd());
