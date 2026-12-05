# atf-selenium

## At a glance

Selenium owns Chrome and the WebDriver session. Performance logs identify requests and CDP retrieves their bounded JSON bodies.

## Operational boundary

Use a matched Chrome and driver pair when overriding binaries. The provider sizes the browser to the configured content viewport.

## Inspect the implementation

- [Module source](src/index.ts)
- [Project guide](../docs/architecture/Configuration.md)
