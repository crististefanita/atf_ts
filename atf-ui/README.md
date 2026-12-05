# atf-ui

## At a glance

UiEngine describes browser mechanics. UiActions adds steps, bounded polling and explicit comparisons without importing either provider.

## Operational boundary

Selectors inspect the first match and report the full count. A read that outlives its budget retires the invocation and delays browser closure.

## Inspect the implementation

- [Module source](src/actions.ts)
- [Project guide](../docs/architecture/Architecture.md)
