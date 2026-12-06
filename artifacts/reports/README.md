# Extent report catalog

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
| Playwright | [Open HTML](accepted/playwright-20261205-201700902-2c9838c5/extent-report.html) | [Audit](accepted/playwright-20261205-201700902-2c9838c5/audit.json) | [5/5 passed](accepted/playwright-20261205-201700902-2c9838c5/native.json) |
| Selenium | [Open HTML](accepted/selenium-20261205-200523784-47a1e7a0/extent-report.html) | [Audit](accepted/selenium-20261205-200523784-47a1e7a0/audit.json) | [5/5 passed](accepted/selenium-20261205-200523784-47a1e7a0/native.json) |

Open the HTML from a checkout or download it from GitHub and open it in a browser. Each report shows 46 checkpoints and 21 API exchanges at 1100 × 790.

The [accepted Shop index](shop-qualification-20261205.json) binds the source, native verdicts and exact bytes of all three files per engine. Keep these originals together under their run ID.

<details>
<summary><strong>Recheck the original reports</strong></summary>

```powershell
npm run build
npm run build:bridges
$index = Get-Content artifacts/reports/shop-qualification-20261205.json -Raw | ConvertFrom-Json
$playwrightRun = Join-Path artifacts/reports/accepted $index.runs[0].runId
$seleniumRun = Join-Path artifacts/reports/accepted $index.runs[1].runId
node scripts/compare-shop.mjs $playwrightRun $seleniumRun --json
```

Compare the JSON with the retained index. The command reconciles the native cases and checks the rendered results. The [pinned Toolkit](../../lib/evidence-toolkit.json) supplies file measurements.

</details>
