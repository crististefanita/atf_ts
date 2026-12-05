import { spawn } from 'node:child_process';
import { appendFileSync, existsSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';

const input = createInterface({ input: process.stdin });
const write = (id, result = {}) => console.log(JSON.stringify({ id, ok: true, result }));

input.on('line', line => {
  const { id, op } = JSON.parse(line);
  appendFileSync('operations.txt', op + '\n');
  if (op === 'flush') {
    const timer = setInterval(() => {
      if (!existsSync('release')) return;
      clearInterval(timer);
      write(id);
    }, 20);
    return;
  }
  if (op === 'hold' || op === 'linger') {
    const descendant = spawn(process.execPath, ['-e', 'setInterval(() => {}, 250)'], { stdio: 'ignore', windowsHide: true });
    writeFileSync('descendant.pid', String(descendant.pid));
    if (op === 'linger') write(id);
    return;
  }
  write(id, { pid: process.pid });
});
