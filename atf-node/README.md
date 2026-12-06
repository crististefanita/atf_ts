# atf-node

## At a glance

The invocation adapter connects the native runner to browser acquisition, preparation, body execution and cleanup.

## Operational boundary

Setup failure skips the business body and retains its original cause. The original report may reject an apparent native success.

A custom invocation can throw `SkipInvocation` to record a `SKIP` verdict while the adapter still releases the browser and closes the report case.

## Inspect the implementation

- [Module source](src/index.ts)
- [Project guide](../docs/testing/README.md)
