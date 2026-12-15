import { chromium } from 'playwright';
import type { Browser, BrowserContext, CDPSession, Locator, Page } from 'playwright';
import { chromiumNetwork, durableTrafficOptions, PassiveTraffic } from '@atf-ts/api';
import { ABSENT, suppress, toError } from '@atf-ts/core';
import type { RunConfiguration } from '@atf-ts/core';
import { readElement } from '@atf-ts/ui';
import type { UiEngine } from '@atf-ts/ui';

export async function openPlaywright(config: RunConfiguration): Promise<UiEngine> {
  const browser = await chromium.launch({ headless: config.headless, executablePath: config.browserBinary, timeout: config.timeoutMs });
  let context: BrowserContext | undefined;
  try {
    context = await browser.newContext({ viewport: { width: config.width, height: config.height } });
    const page = await context.newPage();
    page.setDefaultTimeout(config.timeoutMs);
    page.setDefaultNavigationTimeout(config.timeoutMs);
    return new PlaywrightEngine(browser, context, page);
  } catch (problem) {
    const primary = toError(problem);
    await release([() => context?.close(), () => browser.close()], primary);
    throw primary;
  }
}

class PlaywrightEngine implements UiEngine {
  readonly description: string;
  #traffic: PassiveTraffic | undefined;
  #session: CDPSession | undefined;
  #eventPump: CDPSession | undefined;
  #eventFailure: Error | undefined;
  #closing: Promise<void> | undefined;

  constructor(private readonly browser: Browser, private readonly context: BrowserContext, private readonly page: Page) {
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
  async currentUrl() {
    await this.#eventPump?.send('Browser.getVersion');
    return this.page.url();
  }
  async screenshot() { return this.page.screenshot({ fullPage: false, scale: 'css' }); }
  async observe(selector: string) {
    const locator = this.page.locator(selector);
    const count = await locator.count();
    return count ? { ...(await locator.first().evaluate(readElement)), count } : ABSENT;
  }
  async captureTraffic(origin: string) {
    if (this.#closing || this.#traffic) throw new Error('Browser is closed or traffic capture is already active.');
    let session: CDPSession | undefined;
    let pump: CDPSession | undefined;
    let accepting = true;
    try {
      const pageSession = await this.context.newCDPSession(this.page);
      session = pageSession;
      const traffic = new PassiveTraffic(origin, id => pageSession.send(chromiumNetwork.readBody, { requestId: id }));
      for (const method of Object.values(chromiumNetwork.events)) pageSession.on(method, params => {
        if (!accepting || this.#eventFailure) return;
        try { traffic.accept({ method, params }); }
        catch (problem) { this.#eventFailure = toError(problem); }
      });
      await pageSession.send(chromiumNetwork.enable, durableTrafficOptions);
      pump = await this.browser.newBrowserCDPSession();
      await pump.send('Browser.getVersion');
      if (this.#eventFailure) throw this.#eventFailure;
      this.#session = session;
      this.#eventPump = pump;
      this.#traffic = traffic;
    } catch (problem) {
      accepting = false;
      this.#eventFailure = undefined;
      await release([() => session?.detach(), () => pump?.detach()], toError(problem));
    }
  }

  private async observeTraffic(): Promise<PassiveTraffic> {
    if (!this.#traffic || !this.#eventPump) throw new Error('Traffic capture is not active.');
    await this.#eventPump.send('Browser.getVersion');
    if (this.#eventFailure) throw this.#eventFailure;
    await this.#traffic.flush();
    if (this.#eventFailure) throw this.#eventFailure;
    return this.#traffic;
  }

  async trafficMarker() { return (await this.observeTraffic()).journal.marker(); }
  async trafficSince(marker: number) { return (await this.observeTraffic()).journal.since(marker); }
  async trafficDiagnosticsSince(marker: number) { return (await this.observeTraffic()).journal.diagnosticsSince(marker); }
  close() {
    return this.#closing ??= release([
      () => this.#session?.detach(),
      () => this.#eventPump?.detach(),
      () => this.context.close(),
      () => this.browser.close()
    ]);
  }
}

async function release(steps: readonly (() => Promise<void> | undefined)[], primary?: Error): Promise<void> {
  for (const step of steps) {
    try { await step(); }
    catch (problem) {
      if (primary) suppress(primary, problem);
      else primary = toError(problem);
    }
  }
  if (primary) throw primary;
}
