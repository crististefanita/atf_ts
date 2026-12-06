import { openPlaywright } from '@atf-ts/playwright';
import { openSelenium } from '@atf-ts/selenium';
import { suppress, toError } from '@atf-ts/core';
import type { Outcome, RunConfiguration } from '@atf-ts/core';
import type { CaseIdentity, ReportRun } from '@atf-ts/reporting';
import { openBrowser, UiActions } from '@atf-ts/ui';
import type { UiProvider } from '@atf-ts/ui';

export const providers = Object.freeze({ playwright: openPlaywright, selenium: openSelenium });

/**
 * Records an intentional skip from a custom browser invocation.
 * @public
 */
export class SkipInvocation extends Error {}
export interface BrowserCase extends CaseIdentity {
  readonly prepare?: (ui: UiActions) => Promise<void>;
  readonly run: (ui: UiActions) => Promise<void>;
}

export async function executeBrowserCase(
  configuration: RunConfiguration, report: ReportRun, invocation: BrowserCase,
  engines: Readonly<typeof providers> = providers
): Promise<Outcome> {
  const owned = await report.openCase(invocation);
  let browser: Awaited<ReturnType<UiProvider>> | undefined;
  let ui: UiActions | undefined;
  let primary: Error | undefined;
  let requested: Outcome = 'PASS';
  let inBody = false;
  const attempt = async (operation: () => Promise<unknown>) => {
    try { await operation(); }
    catch (failure) { if (primary) suppress(primary, failure); else primary = toError(failure); }
  };
  try {
    browser = await openBrowser(configuration, engines);
    ui = new UiActions(browser, observation => owned.accept(observation), configuration.timeoutMs);
    await owned.beginPreparation(browser.description);
    await invocation.prepare?.(ui);
    await owned.completePreparation();
    inBody = true;
    await invocation.run(ui);
  } catch (failure) {
    if (failure instanceof SkipInvocation) {
      requested = 'SKIP';
      await attempt(() => owned.skip(failure.message));
    } else {
      requested = 'FAIL';
      const original = toError(failure);
      primary = original;
      let screenshot: Uint8Array | undefined;
      await attempt(async () => { screenshot = await ui?.captureFailureImage(); });
      await attempt(() => owned.failure(inBody ? 'Test failure diagnostic' : 'Setup failed; test body was not executed', original, screenshot));
    }
  } finally {
    await attempt(() => owned.cleanup(primary ? 'FAIL' : requested));
    if (browser && ui) {
      const claimed = browser;
      const actions = ui;
      await attempt(async () => {
        if (await actions.release(failure => process.emitWarning(toError(failure))))
          await owned.released(claimed.description);
      });
    } else if (browser) {
      const acquired = browser;
      await attempt(() => acquired.close());
    }
    await attempt(async () => {
      const verdict = await owned.finish(primary ? 'FAIL' : requested);
      if (verdict === 'FAIL' && !primary) throw new Error('Reporting rejected a missing or failed independent comparison.');
    });
  }
  if (primary) throw primary;
  return requested;
}
