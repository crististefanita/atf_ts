# ATF testing strategy

## Scope

ATF TypeScript verifies the same Practice Shop identities with Playwright and Selenium. The Node runner records the native outcome. The Java bridge publishes its observations through the shared Extent library.

## Select the lowest useful level

| Level | What it verifies |
| --- | --- |
| Unit | Configuration, request limits and independent comparisons on fixed inputs. |
| Component | Real browser actions, passive HTTP and report output on a local fixture. |
| Integration | Node transport and publication through the original Java reporting bridge. |
| E2E | The catalog and five purchase cases on the configured Shop. |

Use the [module and execution map](README.md#test-coverage) for the selection. The local fixture checks the browser contract. Public Shop acceptance requires the explicit Shop selection.

See the [testing guide](ATF_TestingGuide.md) for the matrix and commands.

## Interpret and retain evidence

Compare `UI_ONLY` observations or correlated `UI_API` exchanges to independent expectations. Pair the original Extent HTML and audit with the native result from the same qualification.

A publisher cannot replace a missing business verdict.

[Result interpretation](Results.md) · [Retained reports](../../artifacts/reports/README.md)
