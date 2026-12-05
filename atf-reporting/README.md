# atf-reporting

## At a glance

The typed JSON-line client starts the Java bridge and verifies the active JAR digest. The published Reporting library owns Extent HTML.

## Operational boundary

The adapter publishes observed values, explicit outcomes and eligible screenshots. Failed comparisons stay failed if reporting also fails.

The request deadline starts at queue entry. An expired queued request is dropped. An expired active request closes the owned process tree.

## Inspect the implementation

- [Module source](src/index.ts)
- [Deadline and process ownership](src/transport.ts)
- [Project guide](../docs/Reporting.md)
