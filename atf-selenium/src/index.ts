import { Builder, By, logging } from 'selenium-webdriver';
import type { WebElement } from 'selenium-webdriver';
import chrome from 'selenium-webdriver/chrome.js';
import { durableTrafficOptions, TrafficJournal } from '@atf-ts/api';
import type { RequestEvidence } from '@atf-ts/api';
import { ABSENT, suppress, toError } from '@atf-ts/core';
import type { RunConfiguration } from '@atf-ts/core';
import { readElement } from '@atf-ts/ui';
import type { UiEngine } from '@atf-ts/ui';

export async function openSelenium(config: RunConfiguration): Promise<UiEngine> {
  const options = new chrome.Options();
  options.addArguments('--disable-dev-shm-usage', '--window-size=' + config.width + ',' + config.height);
  if (config.headless) options.addArguments('--headless=new');
  if (config.browserBinary) options.setChromeBinaryPath(config.browserBinary);
  const logs = new logging.Preferences();
  logs.setLevel(logging.Type.PERFORMANCE, logging.Level.ALL);
  options.setLoggingPrefs(logs);
  const builder = new Builder().disableEnvironmentOverrides().forBrowser('chrome').setChromeOptions(options);
  if (config.driverBinary) builder.setChromeService(new chrome.ServiceBuilder(config.driverBinary));
  const driver = await builder.build() as chrome.Driver;
  try {
    await driver.manage().setTimeouts({ implicit: 0, pageLoad: config.timeoutMs, script: config.timeoutMs });
    const window = driver.manage().window();
    const [frame, viewport] = await Promise.all([
      window.getRect(), driver.executeScript<[number, number]>('return [window.innerWidth, window.innerHeight]')
    ]);
    if (viewport[0] !== config.width || viewport[1] !== config.height) {
      await window.setRect({ width: frame.width + config.width - viewport[0], height: frame.height + config.height - viewport[1] });
    }
    const version: unknown = (await driver.getCapabilities()).get('browserVersion');
    return new SeleniumEngine(driver, config.timeoutMs, 'Selenium Chrome ' + (typeof version === 'string' ? version : ''));
  } catch (problem) {
    const primary = toError(problem);
    try { await driver.quit(); } catch (secondary) { suppress(primary, secondary); }
    throw primary;
  }
}

function locator(selector: string): By {
  return selector.startsWith('xpath=') ? By.xpath(selector.slice(6)) : By.css(selector);
}
type Pending = { request: RequestEvidence; status?: number; type?: string };

class SeleniumEngine implements UiEngine {
  #traffic = new TrafficJournal();
  #requests = new Map<string, Pending>();
  constructor(private readonly driver: chrome.Driver, private readonly timeout: number, readonly description: string) {}

  async navigate(url: string) { await this.driver.get(url); }
  async click(selector: string) { await (await this.actionable(selector)).click(); }
  async fill(selector: string, value: string) {
    const element = await this.actionable(selector, true);
    if (await element.getDomAttribute('type') === 'date') {
      await this.driver.executeScript((input: HTMLInputElement, date: string) => {
        if (input.matches(':disabled') || input.readOnly) throw new Error('Date input is no longer editable.');
        input.value = date;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }, element, value);
      return;
    }
    await element.clear();
    await element.sendKeys(value);
  }
  async select(selector: string, label: string) {
    const element = await this.actionable(selector);
    const option = await this.driver.executeScript<WebElement | null>(
      (select: HTMLSelectElement, text: string) => Array.from(select.options ?? []).find(candidate =>
        candidate.text.trim() === text && !candidate.matches(':disabled')) ?? null,
      element, label
    );
    if (!option) throw new Error('No matching enabled option for ' + selector);
    await option.click();
  }
  private async actionable(selector: string, editable = false): Promise<WebElement> {
    const element = await this.driver.wait(async () => {
      const first = (await this.driver.findElements(locator(selector)))[0];
      if (!first) return false;
      const state = await this.driver.executeScript<Omit<ReturnType<typeof readElement>, 'count'>>(readElement, first);
      return state.visible && state.enabled && (!editable || !state.readOnly) ? first : false;
    }, this.timeout, 'First matching control is unavailable: ' + selector, 50);
    if (!element) throw new Error('First matching control is unavailable: ' + selector);
    return element;
  }
  async observe(selector: string) {
    const matches = await this.driver.findElements(locator(selector));
    const first = matches[0];
    return first ? { ...await this.driver.executeScript<ReturnType<typeof readElement>>(readElement, first), count: matches.length } : ABSENT;
  }
  async text(selector: string) {
    await this.driver.wait(async () => (await this.observe(selector)).visible, this.timeout, 'No visible text for ' + selector, 50);
    return (await this.observe(selector)).text;
  }
  async currentUrl() { return this.driver.getCurrentUrl(); }
  async screenshot() { return Buffer.from(await this.driver.takeScreenshot(), 'base64'); }
  async captureTraffic(origin: string) {
    await this.driver.sendAndGetDevToolsCommand('Network.enable', durableTrafficOptions);
    await this.driver.manage().logs().get(logging.Type.PERFORMANCE);
    this.#requests.clear();
    this.#traffic.capture(origin);
  }
  async trafficMarker() {
    await this.drain();
    return this.#traffic.marker();
  }
  async trafficSince(marker: number) {
    await this.drain();
    return this.#traffic.since(marker);
  }
  async trafficDiagnosticsSince(marker: number) {
    await this.drain();
    return this.#traffic.diagnosticsSince(marker);
  }
  async close() { await this.driver.quit(); }

  private async drain(): Promise<void> {
    if (!this.#traffic.active) return;
    const entries = await this.driver.manage().logs().get(logging.Type.PERFORMANCE);
    for (const entry of entries) {
      const { message } = JSON.parse(entry.message) as { message?: ChromeEvent };
      const params = message?.params;
      const id = params?.requestId;
      if (!id || !message) continue;
      if (message.method === 'Network.requestWillBeSent' && params.request) {
        const { method, url, postData } = params.request;
        const request = this.#traffic.request(method, url, postData);
        if (request) {
          this.#requests.set(id, { request });
          if (this.#requests.size > 512) {
            const oldest = this.#requests.keys().next().value;
            if (oldest) this.#requests.delete(oldest);
          }
        } else this.#requests.delete(id);
        continue;
      }
      const pending = this.#requests.get(id);
      if (!pending) continue;
      if (message.method === 'Network.responseReceived' && params.response) {
        pending.status = params.response.status;
        pending.type = params.response.mimeType;
      }
      if (message.method === 'Network.loadingFinished') {
        this.#requests.delete(id);
        if (pending.status !== undefined) await this.finish(id, pending, pending.status);
      }
      if (message.method === 'Network.loadingFailed') {
        this.#requests.delete(id);
        this.#traffic.issue(pending.request.sequence, 'Browser request did not complete.');
      }
    }
  }

  private async finish(id: string, pending: Pending, status: number): Promise<void> {
    let body: string | undefined;
    let unavailable = false;
    const type = pending.type ?? '';
    if (/\bjson\b/i.test(type)) {
      try {
        const result: unknown = await this.driver.sendAndGetDevToolsCommand('Network.getResponseBody', { requestId: id });
        if (result && typeof result === 'object' && 'body' in result && typeof result.body === 'string') {
          const base64 = 'base64Encoded' in result && result.base64Encoded === true;
          if (result.body.length <= (base64 ? 87_384 : 65_536))
            body = base64 ? Buffer.from(result.body, 'base64').toString('utf8') : result.body;
        }
        unavailable = body === undefined;
      } catch { unavailable = true; }
    }
    if (unavailable) this.#traffic.issue(pending.request.sequence, 'Browser response body could not be retained.');
    this.#traffic.finish(pending.request, status, type, body, unavailable);
  }
}

interface ChromeEvent {
  method: string;
  params: {
    requestId?: string;
    request?: { method: string; url: string; postData?: string };
    response?: { status: number; mimeType: string };
  };
}
