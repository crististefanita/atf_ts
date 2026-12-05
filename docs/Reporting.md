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

- [Typed transport contract](../atf-reporting/src/index.ts)
- [Artifact layout](../artifacts/reports/README.md)

The report publisher owns a separate render and inspection budget. A busy renderer does not shorten the browser observation window.
