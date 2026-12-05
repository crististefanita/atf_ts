# atf-node

## At a glance

The invocation adapter connects the native runner to browser acquisition, preparation, body execution and cleanup.

## Operational boundary

Setup failure skips the business body and retains its original cause. The original report may reject an apparent native success.

## Inspect the implementation

- [Module source](src/index.ts)
- [Project guide](../docs/testing/README.md)
