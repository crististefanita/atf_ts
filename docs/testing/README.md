# Strategia de testare

Alege verificarea cea mai restrânsă care poate eșua pentru comportamentul urmărit. Suita Shop publică este o selecție separată și explicită.

| Nivel | Ce demonstrează | Selecție |
| --- | --- | --- |
| Implicit | Configurare, limite API, acțiuni UI, documentație și comparații business | npm test |
| Componentă browser | Furnizor real, HTTP pasiv și randare Extent pe o pagină locală | npm run test:browsers |
| Shop | Cele șase identități originale în aplicația configurată | npm run test:shop |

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
