import { toError, suppress } from '@atf-ts/core';
import type { Comparison, NetworkExchange, NetworkValidation } from '@atf-ts/core';
import { matches } from '@atf-ts/shop-contracts';
import type { UiActions } from '@atf-ts/ui';
import { controls } from './controls.js';
import type { Control } from './controls.js';

function controlName(control: Control): string { return control.toLowerCase().replaceAll('_', ' '); }
export function route(exchange: NetworkExchange, method: string, pathname: string): boolean {
  return exchange.method === method && new URL(exchange.url).pathname === pathname;
}

export class ShopEvidence {
  #pending: Comparison[] = [];
  #terminal = false;
  constructor(readonly ui: UiActions, private readonly unified: boolean, private readonly diagnostics: boolean) {}

  ready(control: Control) {
    return this.ui.await(controlName(control) + ' appears', controls[control], () => this.ui.observe(controls[control]), state => state.visible);
  }

  async controls(elements: readonly Control[], interactive: readonly Control[] = []): Promise<Comparison[]> {
    const rendered: Comparison[] = [];
    const usable: Comparison[] = [];
    for (const control of elements) {
      const state = await this.ui.observe(controls[control]);
      const name = controlName(control);
      rendered.push(matches('Rendered · ' + name, 'at least one visible element',
        'count=' + state.count + ', visible=' + state.visible, state.count > 0 && state.visible));
      if (interactive.includes(control)) {
        usable.push(matches('Interactive · ' + name, 'visible and enabled',
          'visible=' + state.visible + ', enabled=' + state.enabled, state.visible && state.enabled));
      }
    }
    return [...rendered, ...usable];
  }

  async checkpoint(title: string, rows: readonly Comparison[], network: readonly NetworkValidation[] = []): Promise<void> {
    if (!this.unified) {
      await this.ui.validate(title, rows, network);
      return;
    }
    if (network.length) throw new Error('The consolidated UI-only flow cannot publish API validations.');
    this.#pending.push(...rows.map(row => ({ ...row, name: `${title} · ${row.name}` })));
    if (rows.some(row => !row.passed)) await this.#publish('Purchase flow interrupted');
  }

  async finish(): Promise<void> {
    if (this.unified && !this.#terminal) await this.#publish('Complete guest purchase flow');
  }

  async interrupted(primary: Error): Promise<void> {
    if (!this.unified || this.#terminal || !this.#pending.length) return;
    this.#pending.push(matches('Purchase completion', 'complete journey', 'interrupted before completion', false));
    try { await this.#publish('Purchase flow interrupted'); }
    catch (secondary) { suppress(primary, secondary); }
  }

  async #publish(title: string): Promise<void> {
    this.#terminal = true;
    await this.ui.validate(title, this.#pending);
  }

  async network(marker: number, predicate: (row: NetworkExchange) => boolean, name: string, mutation = false): Promise<NetworkExchange> {
    let found: readonly NetworkExchange[];
    try {
      found = await this.ui.await('Observe ' + name, name,
        async () => (await this.ui.trafficSince(marker)).filter(predicate), rows => rows.length > 0);
    } catch (problem) {
      const primary = toError(problem);
      if (this.diagnostics) {
        try {
          const notes = await this.ui.trafficDiagnosticsSince(marker);
          if (notes.length) suppress(primary, new Error(notes.map(note => note.message).join(' ')));
        } catch (secondary) { suppress(primary, secondary); }
      }
      throw primary;
    }
    if (mutation && found.length !== 1) throw new Error(name + ' requires exactly one original browser mutation.');
    return found[0]!;
  }

  fill(control: Control, value: string) { return this.ui.fill('Enter ' + controlName(control), controls[control], value); }
  click(control: Control, title: string) { return this.ui.click(title, controls[control]); }

  async addressSettles(elements: readonly Control[]): Promise<void> {
    await this.ui.await('Address lookup populates fields', 'postal address', async () => {
      for (const field of elements) if (!(await this.ui.observe(controls[field])).value.trim()) return false;
      return true;
    }, Boolean);
  }
}
