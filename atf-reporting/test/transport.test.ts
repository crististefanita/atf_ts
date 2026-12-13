import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { projectRoot, suppress, toError } from '@atf-ts/core';
import { JavaReportTransport } from '../src/transport.js';

const fixture = fileURLToPath(new URL('../../test/fixtures/bridge-process.mjs', import.meta.url));

async function eventually<T>(check: () => Promise<T | undefined>): Promise<T> {
  const deadline = performance.now() + 8_000;
  for (;;) {
    const result = await check();
    if (result !== undefined) return result;
    assert.ok(performance.now() < deadline, 'The owned process did not reach the expected state.');
    await delay(25);
  }
}

async function readOptional(file: string): Promise<string | undefined> {
  try { return await readFile(file, 'utf8'); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw error;
  }
}

async function isAlive(pid: number): Promise<boolean> {
  try { process.kill(pid, 0); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ESRCH') return false;
    throw error;
  }
  if (process.platform !== 'linux') return true;
  const state = await readOptional('/proc/' + pid + '/stat');
  return state !== undefined && !/\) Z /.test(state);
}

async function ownedBridge(run: (transport: JavaReportTransport, root: string) => Promise<void>,
  finalizeTimeoutMs?: number): Promise<void> {
  const project = await realpath(projectRoot());
  const target = join(project, 'target');
  await mkdir(target, { recursive: true });
  assert.equal(await realpath(target), target);
  const root = await mkdtemp(join(target, 'bridge-deadline-'));
  const transport = new JavaReportTransport(project, 3_000, { executable: process.execPath, args: [fixture, root] },
    finalizeTimeoutMs);
  let failure: Error | undefined;
  const retain = (problem: unknown) => {
    if (failure) suppress(failure, problem);
    else failure = toError(problem);
  };
  try {
    const cwd = await eventually(() => readOptional(join(root, 'ready')));
    assert.equal(cwd, project, 'Keep the fixture process working directory outside the disposable evidence.');
    await run(transport, root);
  } catch (problem) { retain(problem); }
  try { await transport.dispose(); }
  catch (problem) { retain(problem); }
  try {
    const pid = Number(await readOptional(join(root, 'descendant.pid')));
    if (Number.isSafeInteger(pid) && pid > 0 && await isAlive(pid)) {
      try { process.kill(pid, 'SIGKILL'); }
      catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ESRCH') throw error; }
      await eventually(async () => await isAlive(pid) ? undefined : true);
    }
    assert.equal(dirname(await realpath(root)), target);
    await rm(root, { force: true, recursive: true, maxRetries: process.platform === 'win32' ? 5 : 0, retryDelay: 50 });
  } catch (problem) { retain(problem); }
  if (failure) throw failure;
}

test('report finalization uses its own deadline', () => ownedBridge(async bridge => {
  await assert.rejects(bridge.send('flush'), /REPORT-DEADLINE.*flush.*budget of 200 ms/);
}, 200));

test('a queued deadline expires without sending the stale request or stopping the active render', () => ownedBridge(async (bridge, root) => {
  const render = bridge.send('flush');
  // Keep the active operation observed even if an earlier assertion fails.
  void render.catch(() => undefined);
  await eventually(async () => (await readOptional(join(root, 'operations.txt')))?.includes('flush\n') || undefined);
  await assert.rejects(bridge.send('expired-while-queued'), /REPORT-DEADLINE.*expired-while-queued/);
  await writeFile(join(root, 'release'), '');
  await render;
  await bridge.send('after-expiration');
  assert.equal(await readFile(join(root, 'operations.txt'), 'utf8'), 'flush\nafter-expiration\n');
}));

test('an active deadline rejects pending work and terminates the owned process tree', () => ownedBridge(async (bridge, root) => {
  const active = assert.rejects(bridge.send('hold'), /REPORT-DEADLINE.*hold/);
  const queued = assert.rejects(bridge.send('flush'), /REPORT-DEADLINE.*hold/);
  const pid = Number(await eventually(() => readOptional(join(root, 'descendant.pid'))));
  assert.ok(Number.isSafeInteger(pid) && pid > 0);
  await Promise.all([active, queued]);
  await bridge.dispose();
  await eventually(async () => await isAlive(pid) ? undefined : true);
  assert.equal(await readFile(join(root, 'operations.txt'), 'utf8'), 'hold\n');
}));

test('concurrent disposal shares one bounded cleanup of a lingering process tree', () => ownedBridge(async (bridge, root) => {
  await bridge.send('linger');
  const pid = Number(await readFile(join(root, 'descendant.pid'), 'utf8'));
  const first = bridge.dispose();
  assert.equal(bridge.dispose(), first);
  await first;
  await eventually(async () => await isAlive(pid) ? undefined : true);
  await assert.rejects(bridge.send('after-disposal'), /bridge is closed/);
}));
