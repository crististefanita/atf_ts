# Interpret native results

## Read verdict and evidence together

Node records the test outcome. Extent displays actions, original browser exchanges, and comparisons with expected and observed values.

PASS needs the relevant independent comparison. FAIL retains the primary cause, and SKIP carries its own reason.

## References

- [Reporting details](../Reporting.md)
- [Artifact catalog](../../artifacts/reports/README.md)

## Inspect a qualified run

| File | Owner | What it proves |
| --- | --- | --- |
| `extent-report.html` | Java Reporting JAR | Original Tests view and rendered audit |
| `audit.json` | Reporting bridge | Named checkpoints, comparisons, PNG digests and release status |
| `native.json` | `node:test` evidence collector | Ordered cases, terminal outcomes and file digests |
