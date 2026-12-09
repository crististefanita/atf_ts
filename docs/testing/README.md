<a id="strategia-de-testare"></a>

# Inventarul verificărilor

[Strategia de testare](ATF_TestingStrategy.md) stabilește nivelurile și dovezile. Această pagină le leagă de selecțiile existente.

Folosește [ghidul de testare](ATF_TestingGuide.md) pentru a alege nivelul și selecția executabilă.

Alege verificarea cea mai restrânsă care poate eșua pentru comportamentul urmărit. Suita Shop publică este o selecție separată și explicită.

| Nivel | Ce demonstrează | Selecție |
| --- | --- | --- |
| Implicit | Configurare, limite API, acțiuni UI, documentație și comparații business | npm test |
| Componentă browser | Furnizor real, HTTP pasiv și randare Extent pe o pagină locală | npm run test:browsers |
| Shop | Cele șase identități originale în aplicația configurată | npm run test:shop |

<a id="test-coverage"></a>

## Acoperirea modulelor

✓ marchează modulul care deține teste pentru selecție. Linia indică lipsa unui fișier de test pentru acea selecție. Componenta de browser verifică ambii furnizori prin adaptorul Node comun.

| Modul | Implicit | Componentă browser | Shop |
| --- | :---: | :---: | :---: |
| [atf-core](../../atf-core/README.md) | ✓ | — | — |
| [atf-api](../../atf-api/README.md) | ✓ | — | — |
| [atf-ui](../../atf-ui/README.md) | ✓ | — | — |
| [atf-playwright](../../atf-playwright/README.md) | — | — | — |
| [atf-selenium](../../atf-selenium/README.md) | — | — | — |
| [atf-reporting](../../atf-reporting/README.md) | ✓ | — | — |
| [atf-node](../../atf-node/README.md) | ✓ | ✓ | — |
| [atf-shop-contracts](../../atf-shop-contracts/README.md) | ✓ | — | — |
| [atf-shop](../../atf-shop/README.md) | ✓ | — | ✓ |
| [atf-rag](../../atf-rag/README.md) | ✓ | — | — |
| [atf-governance](../../atf-governance/README.md) | ✓ | — | — |

## Cum devine observația Shop verdict?

```mermaid
%%{init: {"theme":"neutral","themeVariables":{"fontSize":"15px"},"flowchart":{"curve":"linear","nodeSpacing":24,"rankSpacing":20,"padding":8}}}%%
flowchart LR
    Shop["Caz Shop"] -->|declară| Mode{"Mod"}
    Mode -->|UI_ONLY| UiFacts["Stare UI"]
    Mode -->|UI_API| ApiFacts["UI și HTTP"]
    UiFacts -->|compară| Verdict["Verdict"]
    ApiFacts -->|compară| Verdict
    Verdict -->|publică| Report["Extent HTML"]
```

<details>
<summary><strong>Legendă — cum citești fluxul</strong></summary>

- Playwright și Selenium rulează același caz prin contractul neutru.
- Cazurile doar UI emit comparații de interfață. Cazurile UI/API compară și schimbul original corelat din browser.

</details>

<details>
<summary><strong>Referințe — surse și contracte</strong></summary>

- [Declarațiile scenariilor](../../atf-shop/src/index.ts)
- [Comparațiile observate](../Reporting.md)

</details>

## Alege motorul

<details>
<summary><strong>Comenzi de rulare</strong></summary>

```sh
npm test
npm run test:browsers
npm run test:shop
```

</details>

Setează mediul prin [configurare](../architecture/Configuration.md). [Rezultatele](Results.md) explică ce face o rulare auditabilă.

<a id="califică-cele-cinci-cazuri-de-cumpărare-shop"></a>

## Califică Shop pe ambii provideri

Calificarea completă rulează toate cele șase cazuri Shop în ordinea declarată. Fiecare invocare trebuie să elibereze browserul. Calificarea istorică păstrează selecția de cinci achiziții.

Verifică acel cont independent chiar înaintea rulărilor. Pregătirea prin API păstrează datele într-un fișier ignorat și rezervă înregistrarea prin UI cazului cu un cont nou.

<details>
<summary><strong>Pregătește contul de test existent</strong></summary>

```powershell
npm run fixture:shop
```

</details>

Dacă demo-ul respinge un cont verificat anterior, păstrează rularea eșuată și mută fișierul cu datele de acces într-un loc privat. Pregătește un cont nou înaintea următoarei perechi de rulări.

Folosește un director nou pentru fiecare motor. Selectează Selenium cu aceeași zonă de afișare și cu un browser și driver compatibile.

<details>
<summary><strong>Califică și compară motoarele</strong></summary>

```powershell
$env:ATF_UI_ENGINE = "playwright"
$env:ATF_UI_VIEWPORT_WIDTH = "1100"
$env:ATF_UI_VIEWPORT_HEIGHT = "790"
$env:ATF_UI_TIMEOUT_SECONDS = "45"
npm run qualify:shop -- target/shop-qualification/playwright --all
$env:ATF_UI_ENGINE = "selenium"
npm run qualify:shop -- target/shop-qualification/selenium --all
npm run qualify:compare -- "<playwright-run-directory>" "<selenium-run-directory>" --all
```

</details>

Folosește directoarele de rulare afișate de script. Un director părinte poate conține încercări vechi și nu identifică o singură rulare nativă.
