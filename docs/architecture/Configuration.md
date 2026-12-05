# Contractul de configurare

## Fixează setările înainte de alocare

Proprietățile proiectului sunt citite o singură dată înaintea rulării. Variabilele aprobate suprascriu proprietățile corespunzătoare. Cheile UI necunoscute sunt respinse înainte de alocare.

| Proprietate | Variabilă de mediu | Implicit |
| --- | --- | --- |
| ui.engine | ATF_UI_ENGINE | playwright |
| ui.headless | ATF_UI_HEADLESS | true |
| ui.timeout.seconds | ATF_UI_TIMEOUT_SECONDS | 20 |
| ui.viewport.width / height | ATF_UI_VIEWPORT_WIDTH / HEIGHT | 1440 × 900 |
| ui.browser.binary | ATF_UI_BROWSER_BINARY | Browserul SDK sau Chrome din sistem |
| ui.driver.binary | ATF_UI_DRIVER_BINARY | Selenium Manager |
| app.base.url | ATF_APP_BASE_URL | Demo Shop configurat |
| reports.directory | ATF_REPORTS_DIRECTORY | target/atf-reports |

## Portabilitate

- Executabilele și ieșirile relative se rezolvă de la rădăcina proiectului.
- Poți selecta explicit un director absolut pentru ieșire.
- Configurează Chrome și un driver compatibil când suprascrii executabilele.

<details>
<summary><strong>Comenzi de rulare</strong></summary>

```sh
npm exec playwright install chromium
npm run test:browsers
```

</details>

- [Setările proiectului](../../config/atf.properties)
- [Implementarea configurării](../../atf-core/src/configuration.ts)
