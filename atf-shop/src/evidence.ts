import { toError, suppress } from '@atf-ts/core';
import type { Comparison, NetworkExchange, NetworkValidation } from '@atf-ts/core';
import { matches } from '@atf-ts/shop-contracts';
import type { UiActions } from '@atf-ts/ui';
import { controls } from './controls.js';
import type { Control } from './controls.js';

export function controlName(control: Control): string { return control.toLowerCase().replaceAll('_', ' '); }
export function route(exchange: NetworkExchange, method: string, pathname: string): boolean {
  return exchange.method === method && new URL(exchange.url).pathname === pathname;
}

export class ShopEvidence {
  #pending: Comparison[] = [];
  constructor(readonly ui: UiActions, private readonly unified: boolean, private readonly diagnostics: boolean) {}

  ready(control: Control) {
    return this.ui.await(controlName(control) + ' appears', controls[control], () => this.ui.observe(controls[control]), state => state.visible);
  }

  async controls(elements: readonly Control[], interactive: readonly Control[] = []): Promise<Comparison[]> {
    const rows: Comparison[] = [];
    for (const control of elements) {
      const state = await this.ui.observe(controls[control]);
      const enabled = !interactive.includes(control) || state.enabled;
      rows.push(matches(controlName(control), interactive.includes(control) ? 'visible and enabled' : 'visible',
        'visible=' + state.visible + ', enabled=' + state.enabled, state.visible && enabled));
    }
    return rows;
  }

  async checkpoint(title: string, rows: readonly Comparison[], network: readonly NetworkValidation[] = []): Promise<void> {
    if (!this.unified) {
      await this.ui.validate(title, rows, network);
      return;
    }
    if (network.length) throw new Error('The consolidated UI-only flow cannot publish API validations.');
    if (rows.some(row => !row.passed)) await this.ui.validate(title, [...this.#pending, ...rows]);
    this.#pending.push(...rows);
  }

  async finish(): Promise<void> {
    if (this.unified) await this.ui.validate('Complete configured guest purchase flow', this.#pending);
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
