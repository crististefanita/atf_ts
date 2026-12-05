# atf-core

## At a glance

Loads immutable project settings before any browser or report is opened. Provides the shared comparison, outcome and browser data contracts.

## Operational boundary

A relative output stays inside the project. An explicit absolute directory may be supplied. Invalid switches and missing binaries fail during configuration.

## Inspect the implementation

- [Module source](src/configuration.ts)
- [Project guide](../docs/architecture/Configuration.md)
