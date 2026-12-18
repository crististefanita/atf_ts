# Original Extent evidence

A typed TypeScript client sends audit events to the existing Java bridge. It verifies the loaded JAR fingerprint before opening the run.

| Stage | Owner | What remains visible |
| --- | --- | --- |
| GIVEN | Node setup | Invocation and browser selection |
| WHEN | UiActions and provider | Named actions and targets |
| THEN | Scenario comparison | Expected, observed, verdict and eligible screenshot |
| RESULT | Native runner and Java Reporting | Terminal outcome and audited Extent HTML |

## Failure and retained reports

Browser setup failure remains terminal without an invented business step. The reporting library inspects its generated HTML before it accepts publication.

New runs reserve a unique `<engine>-<uuid>` directory inside the configured output. Accepted Shop reports use the stable engine directory, with historical IDs preserved in their original receipts.

The Node adapter writes monotonic acquisition, preparation and release durations to `lifecycle.json`. It also records elapsed time to open and close the report.

A skip from the body remains a native skip. A skip requested during setup becomes a failure with its original cause.

The default test and governance commands verify the retained [Pliers cohort](../artifacts/reports/shop-pliers-20261209/manifest.json) offline, including native case identities, the source revision, file digests and the original Extent publisher.

- [Typed transport contract](../atf-reporting/src/index.ts)
- [Artifact layout](../artifacts/reports/README.md)

Report finalization has its own deadline. Set `ATF_REPORT_FINALIZE_TIMEOUT_SECONDS` to adjust the 240-second default independently of the browser settings.

| Transport state | Deadline and outcome |
| --- | --- |
| Queued request | The budget starts at admission to the queue. An expired item is never sent. |
| Request in flight | The same budget covers the reply. Expiration fails the active operation and terminates the bridge process tree. |
| Flush, audit or close | The reporting deadline covers both the queue and the reply. A failed finalization stays failed on a later close. |
| Shutdown | Disposal allows the bridge to exit within its shutdown budget, then terminates the owned process tree if necessary. |

`REPORT-DEADLINE` preserves the primary failure. `REPORT-TREE` identifies an unconfirmed cleanup, which the report keeps with the primary failure.

Windows transport tests keep process working directories outside disposable evidence. Cleanup confirms descendant termination and retries transient file locks. Windows gives `taskkill` a separate 20-second budget.

## Validate the original publication

The bridge checks the Extent Tests view for exact scenario and checkpoint names, UI and API table rows, and inline PNGs. The JAR checks the published rendering contract.

Browser capture keeps original JSON across navigation. Qualification requires completed, auditable comparisons. A missing body is recorded as a capture diagnostic.

The pair check reads the original files again and compares case order and business expectations. It allows generated IDs in declared API routes and comparison rows, including lowercase cart IDs.

## Producing source

`qualify:shop` pins the owner files to a Git commit before the fresh TypeScript build. It checks the compiled JavaScript and reporting bridge before and after the Node selection. [Owner profile](../config/execution-owners.json)

The native receipt binds the inventories to the original run. Version 4 also retains `node-test.tap`, the original Node output.

Governance checks that its test points, totals and Extent report match the selection. Archived version 3 receipts remain valid.

Add `--current-source` after `--all` in the pair check to validate both receipts against the checkout and their producing commit.

Use `ATF_APP_BASE_URL`, `ATF_SHOP_API_URL` and `ATF_SHOP_ACCOUNT_FILE` for isolated Toolshop. Give each run its own `config/*.local.properties` account file.

To verify an archived run against its source, use the producing commit from the manifest and materialize the runtime inputs declared by its receipt. Keep the archived report under the recorded run ID.

`npm run test:governance` checks the published Shop cohort. For a retained cohort directory, run `node scripts/compare-shop.mjs --catalog <cohort>`.

`EXTENT-VERIFY-TIMEOUT` names the run whose offline Java verification exceeded its deadline. Repeat the catalog check against the same report bytes. The Node TAP remains the original test verdict.

The catalog ties the original files, source revision and completed browser release to the native Node verdicts and Extent. A pending browser release causes a native failure.
