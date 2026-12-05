import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as pause } from 'node:timers/promises';
import { ABSENT, compare } from '@atf-ts/core';
import type { UiAuditEvent } from '@atf-ts/core';
import { UiActions } from '../src/index.js';
import type { UiEngine } from '../src/index.js';

function engine(overrides: Partial<UiEngine> = {}): UiEngine {
  const ignore = async () => undefined;
  return { description:'Owned test double',navigate:ignore,click:ignore,fill:ignore,select:ignore,
    screenshot:async () => Uint8Array.of(1),observe:async () => ABSENT,text:async () => '',
    currentUrl:async () => 'https://example.test',captureTraffic:ignore,trafficMarker:async () => 0,
    trafficSince:async () => [],trafficDiagnosticsSince:async () => [],close:ignore,...overrides };
}

test('actions collect audit context and failed comparisons keep their original values', async () => {
  const events: UiAuditEvent[] = [];
  const ui = new UiActions(engine(),async event => { events.push(event); },100);
  await ui.fill('Enter credentials securely','#password','private-test-value');
  await assert.rejects(ui.validate('Product identity',[compare('Product name','Pliers','Hammer')]),/Product name/);
  assert.equal(events[0]?.target,'#password');
  assert.equal(events[1]?.comparisons?.[0]?.actual,'Hammer');
  assert.doesNotMatch(JSON.stringify(events),/private-test-value/);
  assert.equal(await ui.release(),true);
});

test('never releases a browser while a timed-out read is still active', async () => {
  const events: string[] = [];
  let unblock!: () => void;
  const reading = new Promise<void>(resolve => { unblock = resolve; });
  const ui = new UiActions(engine({observe:async () => {await reading; events.push('read exited'); return ABSENT;},
    close:async () => {events.push('closed');}}),async row => {events.push(row.kind);},30);
  await assert.rejects(ui.await('Page state','#ready',() => ui.observe('#ready'),row => row.visible),/budget/);
  assert.equal(await ui.release(),false);
  assert.deepEqual(events,['FAILURE']);
  unblock();
  await pause(20);
  assert.deepEqual(events,['FAILURE','read exited','closed']);
});
