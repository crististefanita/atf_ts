# Test authoring and selection

## Pick the proof

Start with the [test strategy](ATF_TestingStrategy.md). The matrix maps each boundary to the level that can observe a regression.

| Boundary | Default checks | Opt-in checks |
| --- | --- | --- |
| [Core](../../atf-core/README.md) and [API](../../atf-api/README.md) | Unit · configuration, request limits | — |
| [UI](../../atf-ui/README.md) | Unit · actions and comparisons | — |
| [Playwright](../../atf-playwright/README.md) and [Selenium](../../atf-selenium/README.md) | — | Component · both providers through Node |
| [Node](../../atf-node/README.md) | — | Component · browsing and passive HTTP |
| [Reporting](../../atf-reporting/README.md) | Integration · Java transport and Extent | Component · original Extent on a local fixture |
| [Shop contracts](../../atf-shop-contracts/README.md) and [Shop](../../atf-shop/README.md) | Unit · business comparisons | E2E · six Shop cases |
| [RAG](../../atf-rag/README.md) and [governance](../../atf-governance/README.md) | Source and policy checks | — |

The [native inventory](README.md#test-coverage) identifies the test owner. For example, Node owns the real-provider component tests that exercise Playwright, Selenium and reporting.

## Run the selection

| Change | Selection | Evidence |
| --- | --- | --- |
| Contract or local logic | `npm test` | Native Node outcome |
| Browser adapter or traffic | `npm run test:browsers` | Browser and original Extent on the fixture |
| Shop acceptance | `npm run test:shop` | The catalog and five purchases on the configured Shop |
| Purchase qualification | `npm run qualify:shop` | Five native case identities and paired Extent |

Use the [engine and qualification recipe](README.md) for the browser profile, fresh output and pair comparison. See the [retained reports](../../artifacts/reports/README.md).

## Name the expectation

Write assertions against an independent expectation. Observe browser state once for each comparison. Use the same operation names for both adapters.

When a case uses `UI_API`, correlate the observed browser exchange with the UI result. Inspect the native verdict, original Extent report and Java audit from the same run.

## References

- [Selection strategy](README.md)
- [Comparison contract](../../atf-ui/src/actions.ts)
- [Result interpretation](Results.md)
