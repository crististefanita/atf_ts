# ATF TS — automatizarea testelor web și API în TypeScript

<a id="at-a-glance"></a>

## Pe scurt

O singură suită Shop alege Playwright sau Selenium din configurare. Valorile așteptate rămân în scenariu, iar biblioteca Java originală Reporting generează Extent.

- **Execuție:** module TypeScript și runner-ul nativ Node.
- **Responsabilitate:** Contractele Shop și verificarea sunt gestionate aici. Artefactele comune de raportare și guvernanță sunt fixate în `lib/`.
- **Verificare:** controale de browser, comparații independente și cele șase scenarii Shop existente.
- **Navigare:** [Harta documentației](docs/README.md) și [strategia de testare](docs/testing/README.md).

<a id="technology-stack"></a>

<details>
<summary><strong>Tehnologii — execuție, raportare și verificare</strong></summary>

| Tehnologie | Versiune | Rol |
| --- | --- | --- |
| Node.js / npm | ≥24.22.3, <25 / 11 | Execuție și instalare din lockfile |
| TypeScript | [5.9.3](package.json) | Compilare strictă și declarații |
| ESLint / typescript-eslint | [Versiuni fixate](package.json) | Verificare pe baza tipurilor în surse și teste |
| Knip | [Versiune fixată](package.json) | Exporturi, fișiere și dependențe nefolosite |
| Playwright | [1.65.1](atf-playwright/package.json) | Furnizor Chromium |
| Selenium | [4.54.0](atf-selenium/package.json) | Furnizor Chrome prin WebDriver |
| Java / Maven | 21 / 3.9+ | Compilează și rulează punțile publicate |
| Reporting / Governance Kit | [j31 / g19](lib/README.md) | Extent și guvernanță comună |
| LangGraph | [1.7.7](atf-rag/package.json) | Coordonează revizia pe sursă |
| Git | Copie de lucru cu commit | Furnizează octeții imuabili ai surselor citate de RAG |

</details>

## De la caz la verdict

```mermaid
%%{init: {"theme":"neutral","themeVariables":{"fontSize":"15px"},"flowchart":{"curve":"linear","nodeSpacing":24,"rankSpacing":20,"padding":8}}}%%
flowchart LR
    Runner["Runner Node"] -->|rulează| Shop["Caz Shop"]
    Shop -->|colectează| UI["Observații"]
    UI -->|intră în| Compare["Comparație"]
    Compare -->|susține| Native["Verdict nativ"]
    Compare -->|explică| Extent["Extent HTML"]
```

<details>
<summary><strong>Legendă — cum citești fluxul</strong></summary>

- Furnizorul configurat oferă starea UI și schimburile originale ale browserului.
- Scenariul deține valorile așteptate. Extent afișează comparația și contextul ei.

</details>

<details>
<summary><strong>Referințe — surse și contracte</strong></summary>

- [Arhitectură](docs/architecture/Architecture.md)
- [Contractul de raportare](docs/Reporting.md)

</details>

## Responsabilitatea modulelor

| Modul | Responsabilitate |
| --- | --- |
| [atf-core](atf-core/README.md) | Configurare, comparații și valori observate |
| [atf-api](atf-api/README.md) | Cereri HTTP temporizate și jurnal de trafic pasiv |
| [atf-ui](atf-ui/README.md) | Interfață de browser neutră și acțiuni auditabile |
| [atf-playwright](atf-playwright/README.md) | Chromium prin Playwright |
| [atf-selenium](atf-selenium/README.md) | Chrome prin WebDriver și CDP |
| [atf-reporting](atf-reporting/README.md) | Transport către biblioteca originală de publicare Extent |
| [atf-node](atf-node/README.md) | Invocare și eliberare prin node:test |
| [atf-shop-contracts](atf-shop-contracts/README.md) | Reguli independente pentru preț, factură și API |
| [atf-shop](atf-shop/README.md) | Pagini Shop, cont și comenzi |
| [atf-rag](atf-rag/README.md) | Regăsire în citire și revizie LangGraph |
| [atf-governance](atf-governance/README.md) | Verificări TypeScript și reguli Markdown comune |

## Compilare și verificare

<details>
<summary><strong>Comenzi de rulare</strong></summary>

```sh
npm ci
npm run build:bridges
npm test
```

</details>

[Configurarea](docs/architecture/Configuration.md) documentează suprascrierile exacte. [Revizia conversiei](docs/feedback/README.md) arată ce a fost verificat și ce paritate mai rămâne de stabilit.
