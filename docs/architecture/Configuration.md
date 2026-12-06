# Configuration contract

## Capture settings before allocation

Project properties are read once before opening a run. Approved environment keys override matching properties. Unknown UI keys fail before browser allocation.

| Property | Environment key | Default |
| --- | --- | --- |
| ui.engine | ATF_UI_ENGINE | playwright |
| ui.headless | ATF_UI_HEADLESS | true |
| ui.timeout.seconds | ATF_UI_TIMEOUT_SECONDS | 20 |
| ui.viewport.width / height | ATF_UI_VIEWPORT_WIDTH / HEIGHT | 1440 × 900 |
| ui.browser.binary | ATF_UI_BROWSER_BINARY | SDK browser or system Chrome |
| ui.driver.binary | ATF_UI_DRIVER_BINARY | Selenium Manager |
| app.base.url | ATF_APP_BASE_URL | Configured Shop demo |
| reports.directory | ATF_REPORTS_DIRECTORY | target/atf-reports |

`app.base.url` requires an absolute HTTP(S) address with an explicit host. The parser rejects credentials, control characters and invalid `%` escapes.

## Portability

- Relative binaries and output resolve from the project root.
- An explicit absolute output directory is supported.
- Pass Chrome and a matching driver together when using overrides.

- The bridge build uses the checkout root and installs pinned JAR/POM pairs into the selected Maven cache.
- An offline build requires cached Maven plugins and external dependencies.

<details>
<summary><strong>Execution recipe</strong></summary>

```sh
npm exec playwright install chromium
npm run test:browsers
npm run build:bridges -- --offline
```

</details>

- [Project settings](../../config/atf.properties)
- [Configuration implementation](../../atf-core/src/configuration.ts)
