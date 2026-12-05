# Extent report catalog

## Find the output

Use the final report path emitted by the selected run. The report directory can be overridden without changing the source configuration.

Qualification pairs the native Node invocation with the Extent report produced by that same run.

## References

- [Report contract](../../docs/Reporting.md)
- [Result interpretation](../../docs/testing/Results.md)
- [Module and selection matrix](../../docs/testing/README.md#test-coverage)

## Shop qualification layout

Keep the original HTML, audit and native receipt together under the owned engine run directory. Keep rejected attempts outside the accepted pair.

| Retained file | Purpose |
| --- | --- |
| `extent-report.html` | Read the original rendered steps and screenshots. |
| `audit.json` | Reconcile checkpoints, API exchanges and browser release. |
| `native.json` | Read the native cases, verdicts and file bindings. |

The [accepted Shop index](shop-qualification-20261205.json) contains the original verdicts and the file inventories for both engines.

Find the directories by engine and run ID under `target/shop-qualification-20261205/attempt-2` in the qualification checkout.

New native receipts retain the full report file inventory. The verifier still reads schema 1 receipts and checks their original HTML and audit digests.

<details>
<summary><strong>Recheck the original reports</strong></summary>

```powershell
node scripts/compare-shop.mjs $playwrightRun $seleniumRun --json
```

Set each variable to the completed directory for that engine. Compare the JSON with the retained index. The command reads the existing files and uses the pinned [J0 Toolkit](../../lib/evidence-toolkit.json) for the measurements.

</details>
