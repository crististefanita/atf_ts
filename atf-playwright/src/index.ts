import { chromium } from 'playwright';
import type { Browser, Locator, Page, Request } from 'playwright';
import { TrafficJournal } from '@atf-ts/api';
import type { RequestEvidence } from '@atf-ts/api';
import { ABSENT, suppress, toError } from '@atf-ts/core';
import type { RunConfiguration } from '@atf-ts/core';
import { readElement } from '@atf-ts/ui';
import type { UiEngine } from '@atf-ts/ui';

export async function openPlaywright(config: RunConfiguration): Promise<UiEngine> {
  const browser = await chromium.launch({ headless: config.headless, executablePath: config.browserBinary, timeout: config.timeoutMs });
  try {
    const page = await browser.newPage({ viewport: { width: config.width, height: config.height } });
    page.setDefaultTimeout(config.timeoutMs);
    page.setDefaultNavigationTimeout(config.timeoutMs);
    return new PlaywrightEngine(browser, page);
  } catch (problem) {
    const primary = toError(problem);
    try { await browser.close(); } catch (secondary) { suppress(primary, secondary); }
    throw primary;
  }
}

class PlaywrightEngine implements UiEngine {
  readonly description: string;
  #traffic = new TrafficJournal();
  #requests = new WeakMap<Request, RequestEvidence>();
  #listening = false;

  constructor(private readonly browser: Browser, private readonly page: Page) {
    this.description = 'Playwright Chromium ' + browser.version();
  }
  private first(selector: string): Locator { return this.page.locator(selector).first(); }
  async navigate(url: string) { await this.page.goto(url, { waitUntil: 'domcontentloaded' }); }
  async click(selector: string) { await this.first(selector).click(); }
  async fill(selector: string, value: string) { await this.first(selector).fill(value); }
  async select(selector: string, label: string) {
    const chosen = await this.first(selector).selectOption({ label });
    if (!chosen.length) throw new Error('No matching option for ' + selector);
  }
  async text(selector: string) { return (await this.first(selector).innerText()).replace(/\s+/g, ' ').trim(); }
  async currentUrl() { return this.page.url(); }
  async screenshot() { return this.page.screenshot({ fullPage: false, scale: 'css' }); }
  async observe(selector: string) {
    const locator = this.page.locator(selector);
    const count = await locator.count();
    return count ? { ...(await locator.first().evaluate(readElement)), count } : ABSENT;
  }
  async captureTraffic(origin: string) {
    this.#traffic.capture(origin);
    this.#requests = new WeakMap();
    if (this.#listening) return;
    this.#listening = true;
    this.page.on('request', request => {
      const entry = this.#traffic.request(request.method(), request.url(), request.postData() ?? undefined);
      if (entry) this.#requests.set(request, entry);
    });
    this.page.on('requestfailed', request => {
      const entry = this.#requests.get(request);
      if (entry) this.#traffic.issue(entry.sequence, 'Browser request did not complete.');
    });
    this.page.on('requestfinished', async request => {
      const entry = this.#requests.get(request);
      if (!entry) return;
      const response = await request.response();
      if (!response) return;
      const type = response.headers()['content-type'] ?? '';
      let body: string | undefined;
      if (/\bjson\b/i.test(type)) {
        try {
          const length = Number(response.headers()['content-length']);
          if (!Number.isFinite(length) || length <= 65_536) {
            const bytes = await response.body();
            if (bytes.length <= 65_536) body = bytes.toString('utf8');
          }
        } catch { this.#traffic.issue(entry.sequence, 'Browser response body could not be retained.'); }
      }
      if (this.#requests.get(request) === entry) this.#traffic.finish(entry, response.status(), type, body);
    });
  }
  async trafficMarker() { return this.#traffic.marker(); }
  async trafficSince(marker: number) { return this.#traffic.since(marker); }
  async trafficDiagnosticsSince(marker: number) { return this.#traffic.diagnosticsSince(marker); }
  async close() { await this.browser.close(); }
}
