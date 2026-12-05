import { chromium } from 'playwright';
import type { Browser, CDPSession, Locator, Page } from 'playwright';
import { durableTrafficOptions, TrafficJournal } from '@atf-ts/api';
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
  #requests = new Map<string, { request: RequestEvidence; status?: number; type?: string }>();
  #capturing = new Set<Promise<void>>();
  #session: CDPSession | undefined;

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
    await this.#session?.detach();
    this.#traffic.capture(origin);
    this.#requests.clear();
    const session = await this.page.context().newCDPSession(this.page);
    this.#session = session;
    session.on('Network.requestWillBeSent', ({ requestId, request }) => {
      const entry = this.#traffic.request(request.method, request.url, request.postData);
      if (entry) this.#requests.set(requestId, { request: entry });
      else this.#requests.delete(requestId);
    });
    session.on('Network.responseReceived', ({ requestId, response }) => {
      const pending = this.#requests.get(requestId);
      if (!pending) return;
      pending.status = response.status;
      pending.type = response.mimeType;
    });
    session.on('Network.loadingFailed', ({ requestId }) => {
      const pending = this.#requests.get(requestId);
      this.#requests.delete(requestId);
      if (pending) this.#traffic.issue(pending.request.sequence, 'Browser request did not complete.');
    });
    session.on('Network.loadingFinished', ({ requestId }) => {
      const pending = this.#requests.get(requestId);
      this.#requests.delete(requestId);
      if (!pending || pending.status === undefined) return;
      const capture = this.finish(session, requestId, pending.request, pending.status, pending.type ?? '');
      this.#capturing.add(capture);
      void capture.finally(() => this.#capturing.delete(capture));
    });
    await session.send('Network.enable', durableTrafficOptions);
  }

  private async finish(session: CDPSession, requestId: string, request: RequestEvidence, status: number, type: string) {
    let body: string | undefined;
    let unavailable = false;
    if (/\bjson\b/i.test(type)) {
      try {
        const response = await session.send('Network.getResponseBody', { requestId });
        if (response.body.length <= (response.base64Encoded ? 87_384 : 65_536))
          body = response.base64Encoded ? Buffer.from(response.body, 'base64').toString('utf8') : response.body;
        unavailable = body === undefined;
      } catch { unavailable = true; }
    }
    if (this.#session !== session) return;
    if (unavailable) this.#traffic.issue(request.sequence, 'Browser response body could not be retained.');
    this.#traffic.finish(request, status, type, body, unavailable);
  }
  async trafficMarker() { return this.#traffic.marker(); }
  async trafficSince(marker: number) {
    await Promise.all([...this.#capturing]);
    return this.#traffic.since(marker);
  }
  async trafficDiagnosticsSince(marker: number) { return this.#traffic.diagnosticsSince(marker); }
  async close() { await this.browser.close(); }
}
