# Extent report catalog

<a id="read-shop-report"></a>

## How to read a Shop report

Download the Extent report from the [Shop results](#shop-pliers-flow-parity) and open it in your browser. Find the scenario by title.

- **Actions.** Follow the browser steps from setup to the test body. Locate the first failed event when a run is interrupted.
- **Validations.** Compare expected and observed values for each assertion. The single UI-only flow groups its comparisons in one validation.
- **API evidence.** In scenarios with API checks, read the browser request, response and the comparisons made on them.
- **Verdict.** Match the scenario to its entry in Node TAP. Audit JSON preserves the ordered steps and comparisons for independent inspection.

<a id="shop-configured-product"></a>

## Shop with a configured product

The six scenarios passed on each engine. Purchases used two in-stock Slip Joint Pliers. Each engine used a fresh synthetic account and passed source verification.

[Run manifest](shop-configured-product/manifest.json)

| Engine | Report | Native result | Audit and timing |
| --- | --- | --- | --- |
| Playwright · 6/6 | [Extent](shop-configured-product/playwright/playwright-1601925c-2fe6-4456-a00f-991d99c55941/extent-report.html) | [Node TAP](shop-configured-product/playwright/playwright-1601925c-2fe6-4456-a00f-991d99c55941/node-test.tap) | [Audit JSON](shop-configured-product/playwright/playwright-1601925c-2fe6-4456-a00f-991d99c55941/audit.json) · [Lifecycle](shop-configured-product/playwright/playwright-1601925c-2fe6-4456-a00f-991d99c55941/lifecycle.json) |
| Selenium · 6/6 | [Extent](shop-configured-product/selenium/selenium-f7769a0e-ebde-469a-8884-fad4054fc5f3/extent-report.html) | [Node TAP](shop-configured-product/selenium/selenium-f7769a0e-ebde-469a-8884-fad4054fc5f3/node-test.tap) | [Audit JSON](shop-configured-product/selenium/selenium-f7769a0e-ebde-469a-8884-fad4054fc5f3/audit.json) · [Lifecycle](shop-configured-product/selenium/selenium-f7769a0e-ebde-469a-8884-fad4054fc5f3/lifecycle.json) |

<a id="shop-pliers-flow-parity"></a>

## Shop flow qualification

The six scenarios passed on each engine. Purchases used two in-stock Pliers and the account scenarios used fresh synthetic accounts. The source of each run was verified.

[Run manifest](shop-pliers-flow-parity/manifest.json)

| Engine | Extent | Native result | Audit and timing |
| --- | --- | --- | --- |
| Playwright | [Extent](shop-pliers-flow-parity/playwright/playwright-8b15f89b-8a41-4ca0-bfa1-36e3a11ec828/extent-report.html) | [Node TAP](shop-pliers-flow-parity/playwright/playwright-8b15f89b-8a41-4ca0-bfa1-36e3a11ec828/node-test.tap) | [Audit JSON](shop-pliers-flow-parity/playwright/playwright-8b15f89b-8a41-4ca0-bfa1-36e3a11ec828/audit.json) · [Lifecycle](shop-pliers-flow-parity/playwright/playwright-8b15f89b-8a41-4ca0-bfa1-36e3a11ec828/lifecycle.json) |
| Selenium | [Extent](shop-pliers-flow-parity/selenium/selenium-821daab2-ccd8-4e0d-a3da-161b2af9515a/extent-report.html) | [Node TAP](shop-pliers-flow-parity/selenium/selenium-821daab2-ccd8-4e0d-a3da-161b2af9515a/node-test.tap) | [Audit JSON](shop-pliers-flow-parity/selenium/selenium-821daab2-ccd8-4e0d-a3da-161b2af9515a/audit.json) · [Lifecycle](shop-pliers-flow-parity/selenium/selenium-821daab2-ccd8-4e0d-a3da-161b2af9515a/lifecycle.json) |

<a id="shop-pliers-native-evidence"></a>

## Shop evidence by browser

All six scenarios passed on each engine, with in-stock Pliers and a fresh synthetic account for each run.

The original Node TAP, structured outcomes and Extent report belong to the same selection.

Source verification confirmed that the result came from the recorded code and runtime. [Run manifest](shop-pliers-native-evidence/manifest.json)

| Engine | Extent | Original evidence |
| --- | --- | --- |
| Playwright | [Extent](shop-pliers-native-evidence/playwright/playwright-94757e93-57de-41ef-b7e1-40868000ba4f/extent-report.html) | [TAP](shop-pliers-native-evidence/playwright/playwright-94757e93-57de-41ef-b7e1-40868000ba4f/node-test.tap) · [Node result](shop-pliers-native-evidence/playwright/playwright-94757e93-57de-41ef-b7e1-40868000ba4f/native.json) · [Audit JSON](shop-pliers-native-evidence/playwright/playwright-94757e93-57de-41ef-b7e1-40868000ba4f/audit.json) |
| Selenium | [Extent](shop-pliers-native-evidence/selenium/selenium-18ab1166-9430-4595-8351-ea7d08914077/extent-report.html) | [TAP](shop-pliers-native-evidence/selenium/selenium-18ab1166-9430-4595-8351-ea7d08914077/node-test.tap) · [Node result](shop-pliers-native-evidence/selenium/selenium-18ab1166-9430-4595-8351-ea7d08914077/native.json) · [Audit JSON](shop-pliers-native-evidence/selenium/selenium-18ab1166-9430-4595-8351-ea7d08914077/audit.json) |

<a id="shop-pliers-current-source-20261209"></a>

## Pliers with committed execution evidence

The six existing Shop scenarios passed on each engine at revision `f9c2524`. Each run used two in-stock Pliers and a fresh synthetic account.

`--current-source` verified the producing source and materialized runtime. [Manifest and file digests](shop-pliers-current-source-20261209/manifest.json)

| Engine | Extent | Native result and source proof |
|---|---|---|
| Playwright | [Extent](shop-pliers-current-source-20261209/playwright/playwright-c4fdec49-5608-4b9f-aaaa-37e3c50380e2/extent-report.html) | [Node](shop-pliers-current-source-20261209/playwright/playwright-c4fdec49-5608-4b9f-aaaa-37e3c50380e2/native.json) |
| Selenium | [Extent](shop-pliers-current-source-20261209/selenium/selenium-b9f28909-f260-4bdd-90a7-a9a4c1aa70c2/extent-report.html) | [Node](shop-pliers-current-source-20261209/selenium/selenium-b9f28909-f260-4bdd-90a7-a9a4c1aa70c2/native.json) |

<a id="shop-pliers-20261209"></a>

## Six Shop scenarios on Playwright and Selenium

The archived Pliers qualification passed 6/6 on each engine at revision `2f416c1`. Each run used two in-stock Pliers and a fresh synthetic account in isolated Toolshop.

The [manifest](shop-pliers-20261209/manifest.json) binds the original files, revision and execution inputs.

| Engine | Extent report | Comparisons | Native result |
| --- | --- | --- | --- |
| Playwright | [Extent](shop-pliers-20261209/playwright/extent-report.html) | [Audit](shop-pliers-20261209/playwright/audit.json) | [6/6](shop-pliers-20261209/playwright/native.json) |
| Selenium | [Extent](shop-pliers-20261209/selenium/extent-report.html) | [Audit](shop-pliers-20261209/selenium/audit.json) | [6/6](shop-pliers-20261209/selenium/native.json) |

## Find the output

Use the final report path emitted by the selected run. The report directory can be overridden without changing the source configuration.

Qualification pairs the native Node invocation with the Extent report produced by that same run.

## References

- [Report contract](../../docs/Reporting.md)
- [Result interpretation](../../docs/testing/Results.md)
- [Module and selection matrix](../../docs/testing/README.md#test-coverage)

<a id="typescript-quality-reports"></a>

## TypeScript quality reports

| Run | Extent HTML | Native checks | Publication proof |
| --- | --- | --- | --- |
| Baseline · 29 lint diagnostics | [Report](quality/01-baseline/extent-report.html) | [Receipt](quality/01-baseline/quality-receipt.json) | [Audit](quality/01-baseline/publication.json) |
| After repairs · 0 diagnostics | [Report](quality/02-verified/extent-report.html) | [Receipt](quality/02-verified/quality-receipt.json) | [Audit](quality/02-verified/publication.json) |
| Knip baseline · 7 candidates | [Report](quality/03-knip-baseline/extent-report.html) | [Receipt](quality/03-knip-baseline/quality-receipt.json) | [Audit](quality/03-knip-baseline/publication.json) |
| Knip after review · 0 diagnostics | [Report](quality/04-knip-verified/extent-report.html) | [Receipt](quality/04-knip-verified/quality-receipt.json) | [Audit](quality/04-knip-verified/publication.json) |

The JSON binds the reviewed source, tool diagnostics, rendered comparisons and original HTML. Recheck each publication with the [quality command](../../docs/governance/Governance.md#typescript-quality).

Extent shows up to 12 diagnostics per tool. The native receipt retains the full inventory.

The Knip receipts retain the original JSON reporter output for exports, files and dependencies alongside the Extent comparisons.

## Accepted Shop reports

| Engine | Original Extent | Checkpoints and API | Native Node verdict |
| --- | --- | --- | --- |
| Playwright | [Open HTML](accepted/playwright/extent-report.html) | [Audit](accepted/playwright/audit.json) | [5/5 passed](accepted/playwright/native.json) |
| Selenium | [Open HTML](accepted/selenium/extent-report.html) | [Audit](accepted/selenium/audit.json) | [5/5 passed](accepted/selenium/native.json) |

Open the HTML from a checkout or download it from GitHub and open it in a browser. Each report shows 46 checkpoints and 21 API exchanges at 1100 × 790.

The engine directory holds the original publication. The accepted index retains each run ID, source revision, native verdict and exact file fingerprints. [Accepted Shop index](shop-qualification-20261205.json)

<details>
<summary><strong>Recheck the original reports</strong></summary>

```powershell
npm run build
npm run build:bridges
node scripts/compare-shop.mjs artifacts/reports/accepted/playwright artifacts/reports/accepted/selenium --json
```

Compare the JSON with the retained index. The command reconciles the native cases and checks the rendered results. The [pinned Toolkit](../../lib/evidence-toolkit.json) supplies file measurements.

</details>

<a id="windows-extent-cleanup"></a>

## Windows Extent cleanup

| Edition | Extent HTML | Native trials | Publication |
| --- | --- | --- | --- |
| EN | [Report](quality/extent-cleanup-en/extent-report.html) | [Receipt](quality/extent-cleanup-en/quality-receipt.json) | [Audit](quality/extent-cleanup-en/publication.json) |
| RO | [Report](quality/extent-cleanup-ro/extent-report.html) | [Receipt](quality/extent-cleanup-ro/quality-receipt.json) | [Audit](quality/extent-cleanup-ro/publication.json) |

Each edition records six consecutive transport trials and one publisher check. The receipt binds native outcomes and durations to the reviewed inputs.

<a id="shop-shared-pliers"></a>

## Pliers on both engines

One ToolShop instance, one product and a fresh account per engine. The manifest connects all 12 verdicts to the original files and producing source. [Run manifest](shop-shared-pliers/manifest.json)

<a id="shop-pliers-driver-trace"></a>

## Pliers and browser shutdown

[Run manifest](shop-pliers-driver-trace/manifest.json)
