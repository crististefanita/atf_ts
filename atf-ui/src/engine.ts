import type { ElementState, Engine, NetworkExchange, RunConfiguration } from '@atf-ts/core';
import type { TrafficIssue } from '@atf-ts/api';

export interface UiEngine {
  readonly description: string;
  navigate(url: string): Promise<void>;
  click(selector: string): Promise<void>;
  fill(selector: string, value: string): Promise<void>;
  select(selector: string, label: string): Promise<void>;
  observe(selector: string): Promise<ElementState>;
  text(selector: string): Promise<string>;
  currentUrl(): Promise<string>;
  screenshot(): Promise<Uint8Array>;
  captureTraffic(origin: string): Promise<void>;
  trafficMarker(): Promise<number>;
  trafficSince(marker: number): Promise<readonly NetworkExchange[]>;
  trafficDiagnosticsSince(marker: number): Promise<readonly TrafficIssue[]>;
  close(): Promise<void>;
}

export type UiProvider = (configuration: RunConfiguration) => Promise<UiEngine>;

export function openBrowser(config: RunConfiguration, providers: Readonly<Record<Engine, UiProvider>>): Promise<UiEngine> {
  return providers[config.engine](config);
}

// Kept self-contained because both browsers serialize the function into the page.
export function readElement(element: Element): Omit<ElementState, 'count'> {
  const box = element.getBoundingClientRect();
  const style = getComputedStyle(element);
  const control = element as HTMLInputElement;
  return {
    visible: box.width > 0 && box.height > 0 && style.visibility !== 'hidden' && style.visibility !== 'collapse',
    enabled: !element.matches(':disabled, [aria-disabled="true"]') && !element.closest('[inert]'),
    readOnly: !!control.readOnly || element.getAttribute('aria-readonly') === 'true',
    selected: !!control.checked || (element as HTMLOptionElement).selected === true || element.getAttribute('aria-selected') === 'true',
    selectedText: element instanceof HTMLSelectElement ? element.selectedOptions[0]?.text.trim() ?? '' : '',
    display: style.display, visibility: style.visibility,
    text: ((element as HTMLElement).innerText ?? element.textContent ?? '').replace(/\s+/g, ' ').trim(),
    value: control.value ?? '', href: (element as HTMLAnchorElement).href ?? ''
  };
}
