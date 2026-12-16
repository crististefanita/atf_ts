# Active feedback

## Open Shop feedback

| ID | Priority | Owner | Observation and closure criterion |
| --- | --- | --- | --- |
| <a id="shop-terminal-rendering"></a>TS-014 | P2 | [Shop](../../atf-shop/README.md) | Payment and confirmation retain their text verdict. The port’s evidence omits the two rendered comparisons that Java measures using element count and area. The component check retains both comparisons in the existing checkpoints and rejects a zero-area observation. The consolidated UI flow keeps them in its one checkpoint. [Implementation](../../atf-shop/src/checkout.ts#L104) · [Java reference](https://github.com/crististefanita/atf_j8/blob/main/atf-shop/src/main/java/com/atf/shop/flow/CheckoutStage.java#L119) |

## Framework verification

ATF_TS owns its scenario identities, runtime configuration and native checks. Recheck the behavior and both editions of the guide when a contract changes.

| Review | Acceptance evidence | Status |
| --- | --- | --- |
| TS-001 | Native checks cover the TypeScript modules and pinned libraries. | Verified locally |
| TS-002 | Qualify the five existing Shop purchase cases on both engines. | 5/5 on each engine. Catalog keeps its earlier verification. |
| TS-003 | Match original Extent reports to native outcomes and checkpoint evidence. | Verified for both engines at 1100 × 790. |
| TS-004 | Register native Node proof in the shared test-change ledger. | Verified in both editions with one admitted and one rejected native run each. |
| TS-005 | Use the published J0 Toolkit to measure Shop report files and preserve the native result. | Existing Playwright and Selenium reports reconciled, 5/5 cases each. |
| TS-006 | Cite committed Git sources and bind replay to the captured evidence inventory. | Verified. Untracked sources stay out. Edited, removed and added evidence blocks replay. |
| TS-007 | Apply the Extent timeout from queue entry and terminate the managed process tree after active expiration. | Verified with real child processes. An expired queued item is never sent. Active and shutdown deadlines release the tree. |
| TS-008 | Link retained originals from the catalog and map modules to native test selections. | Verified. Both original HTML reports, audits and receipts match the accepted index. The matrix matches native test files. |
| TS-009 | Compile strictly and check promises, types and bindings in each workspace. | Verified on 40 files. Classified 28 native test registrations and clarified bridge shutdown. ESLint moved from 29 to 0 diagnostics. [Extent evidence](../../artifacts/reports/README.md#typescript-quality-reports) |
| TS-010 | Review Knip findings against runtime, test and tooling entry points. | Removed one dead helper and made five declarations module-local. Retained the `SkipInvocation` extension. [Extent evidence](../../artifacts/reports/README.md#typescript-quality-reports) |
| TS-011 | Repeat the Windows transport checks and verify timestamp-free publication directories. | Five of six baseline rounds reproduced failures. Both editions passed six transport trials and one publisher check after the repair. [Extent evidence](../../artifacts/reports/README.md#windows-extent-cleanup) |
| TS-013 | Bind Shop replay to the exact Node and Java executables and the owned verifier inputs. | Added offline controls for path, byte and in-check drift. [RAG review](../RAG.md) |
| TS-012 | Build the Java bridges offline and enforce strict HTTP configuration and response bounds. | Both editions passed the offline bootstrap, the API limit cases, and native admission and refusal. [Verified controls](../governance/ATF_Test_Changes_Baseline.md#ts-012) |

The API component test now proves that the deadline aborts a blocked response body after the headers arrive. A separate budget allows a cold connection in the successful control case.

## Shop qualification evidence

- The purchase pair ran on `f639c42` and passed the comparison verifier at `a4a6189`.
- Each report contains 46 checkpoints and 21 API exchanges. Browser release was confirmed for all five invocations.
- The [report catalog](../../artifacts/reports/README.md) links the exact original HTML, audit and native receipt for each engine.
- The [accepted report index](../../artifacts/reports/shop-qualification-20261205.json) records the source revision, original case verdicts, and three measured files per engine.
- The first Selenium attempt recorded a registration timeout and a login failure. Direct API verification returned HTTP 401 for the original account before replacement.

## References

- [Verified test-change receipts](../governance/ATF_Test_Changes_Baseline.md)

- [RAG capture and replay](../RAG.md)
- [Testing selection](Testing_Selection_Review.md)

<details>
<summary><strong>Active review · Reporting bridge publication</strong></summary>

```yaml
testChanges:
  - id: TS-REPORTING-J35-EN
    status: ACTIVE
    base: bdb67bda142d5de682fa0999d1f3636cf5df6d00
    expires: 2026-12-30
    reason: Bind the TypeScript launcher and Maven bridge to the reviewed Reporting publication.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    paths:
      - atf-reporting/bridge/pom.xml
      - atf-reporting/src/transport.ts
      - scripts/build-bridges.mjs
  - id: TS-REPORTING-J35-RO
    status: ACTIVE
    base: d2b720bebf1c037bf0dae3c95217bb788fa74987
    expires: 2026-12-30
    reason: Bind the TypeScript launcher and Maven bridge to the reviewed Reporting publication.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    paths:
      - atf-reporting/bridge/pom.xml
      - atf-reporting/src/transport.ts
      - scripts/build-bridges.mjs
```

</details>
