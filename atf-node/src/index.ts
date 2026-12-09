import { openPlaywright } from '@atf-ts/playwright';
import { openSelenium } from '@atf-ts/selenium';
import { suppress, toError } from '@atf-ts/core';
import type { Outcome, RunConfiguration } from '@atf-ts/core';
import type { CaseIdentity, InvocationTiming, ReportRun } from '@atf-ts/reporting';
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
  const timing: InvocationTiming = {
    identity: invocation.testPackage + '.' + invocation.testClass + '#' + invocation.method,
    acquireMillis: 0, prepareMillis: 0, releaseMillis: 0, releaseStatus: 'NOT_ACQUIRED'
  };
  let browser: Awaited<ReturnType<UiProvider>> | undefined;
  let ui: UiActions | undefined;
  let primary: Error | undefined;
  let requested: Outcome = 'PASS';
  let inBody = false;
  const attempt = async (operation: () => Promise<unknown>) => {
    try { await operation(); }
    catch (failure) { if (primary) suppress(primary, failure); else primary = toError(failure); }
  };
  let started = performance.now();
  try {
    try { browser = await openBrowser(configuration, engines); }
    finally { timing.acquireMillis = performance.now() - started; }
    started = performance.now();
    try {
      ui = new UiActions(browser, observation => owned.accept(observation), configuration.timeoutMs);
      await owned.beginPreparation(browser.description);
      await invocation.prepare?.(ui);
      await owned.completePreparation();
    } finally { timing.prepareMillis = performance.now() - started; }
    inBody = true;
    await invocation.run(ui);
  } catch (failure) {
    if (failure instanceof SkipInvocation && inBody) {
      requested = 'SKIP';
      await attempt(() => owned.skip(failure.message));
    } else {
      requested = 'FAIL';
      const original = failure instanceof SkipInvocation
        ? new Error('Setup cannot skip the Node invocation: ' + failure.message, { cause: failure }) : toError(failure);
      primary = original;
      let screenshot: Uint8Array | undefined;
      await attempt(async () => { screenshot = await ui?.captureFailureImage(); });
      await attempt(() => owned.failure(inBody ? 'Test failure diagnostic' : 'Setup failed; test body was not executed', original, screenshot));
    }
  } finally {
    await attempt(() => owned.cleanup(primary ? 'FAIL' : requested));
    if (browser) {
      const claimed = browser;
      const actions = ui;
      await attempt(async () => {
        started = performance.now();
        try {
          if (actions)
            timing.releaseStatus = await actions.release(failure => process.emitWarning(toError(failure))) ? 'RELEASED' : 'DEFERRED';
          else {
            await claimed.close();
            timing.releaseStatus = 'RELEASED';
          }
        } catch (failure) {
          timing.releaseStatus = 'FAILED';
          throw failure;
        } finally { timing.releaseMillis = performance.now() - started; }
        if (timing.releaseStatus === 'RELEASED') await owned.released(claimed.description);
        if (timing.releaseStatus === 'DEFERRED' && !primary) {
          const failure = new Error('Browser release is waiting for an active operation');
          primary = failure;
          await attempt(() => owned.failure('Browser cleanup is incomplete', failure));
        }
      });
    }
    await attempt(async () => {
      const verdict = await owned.finish(primary ? 'FAIL' : requested);
      if (verdict === 'FAIL' && !primary) throw new Error('Reporting rejected a missing or failed independent comparison.');
    });
    report.recordLifecycle(timing);
  }
  if (primary) throw primary;
  return requested;
}
