# atf-api

## At a glance

The fetch client bounds the response body and the deadline. The passive journal only retains requests from the configured origin.

## Operational boundary

The request marker separates earlier browser traffic from the current action. JSON secret fields are redacted before evidence is stored.

## Inspect the implementation

- The [HTTP client](src/http.ts) enforces absolute addresses, a millisecond deadline and a 64 KiB body limit.
- The deadline includes body reads. Stream cancellation cannot delay an oversize refusal.
- [Module source](src/traffic.ts)
- [Project guide](../docs/Reporting.md)
