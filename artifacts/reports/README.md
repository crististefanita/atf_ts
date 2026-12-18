# Catalogul rapoartelor Extent

<a id="read-shop-report"></a>

## Cum citești un raport Shop

Descarcă raportul Extent din [rezultatele Shop](#shop-pliers-flow-parity) și deschide-l în browser. Caută scenariul după titlu.

- **Acțiuni.** Urmărește pașii din browser, de la pregătire la corpul testului. Un clic consemnează o acțiune.
- **Validări.** Compară valoarea așteptată cu cea observată la fiecare aserțiune. Fluxul exclusiv UI grupează comparațiile într-o singură validare.
- **Dovadă API.** În scenariile cu verificări API, găsești cererea din browser, răspunsul și comparațiile făcute pe baza lor.
- **Verdict.** Regăsește scenariul în rezultatul Node TAP. Audit JSON păstrează pașii și comparațiile în ordine, pentru o verificare independentă.

<a id="shop-configured-product"></a>

## Shop cu produs configurabil

Cele șase scenarii au trecut pe fiecare motor. Cumpărările au folosit două bucăți Slip Joint Pliers din stoc. Fiecare motor a folosit un cont sintetic proaspăt și a trecut verificarea sursei.

[Manifestul rulărilor](shop-configured-product/manifest.json)

| Motor | Raport | Rezultat nativ | Audit și timpi |
| --- | --- | --- | --- |
| Playwright · 6/6 | [Extent](shop-configured-product/playwright/playwright-1601925c-2fe6-4456-a00f-991d99c55941/extent-report.html) | [Node TAP](shop-configured-product/playwright/playwright-1601925c-2fe6-4456-a00f-991d99c55941/node-test.tap) | [Audit JSON](shop-configured-product/playwright/playwright-1601925c-2fe6-4456-a00f-991d99c55941/audit.json) · [Lifecycle](shop-configured-product/playwright/playwright-1601925c-2fe6-4456-a00f-991d99c55941/lifecycle.json) |
| Selenium · 6/6 | [Extent](shop-configured-product/selenium/selenium-f7769a0e-ebde-469a-8884-fad4054fc5f3/extent-report.html) | [Node TAP](shop-configured-product/selenium/selenium-f7769a0e-ebde-469a-8884-fad4054fc5f3/node-test.tap) | [Audit JSON](shop-configured-product/selenium/selenium-f7769a0e-ebde-469a-8884-fad4054fc5f3/audit.json) · [Lifecycle](shop-configured-product/selenium/selenium-f7769a0e-ebde-469a-8884-fad4054fc5f3/lifecycle.json) |

<a id="shop-pliers-flow-parity"></a>

## Calificarea fluxului Shop

Cele șase scenarii au trecut pe fiecare motor. Cumpărările au folosit două bucăți Pliers din stoc, iar scenariile de cont au folosit conturi sintetice proaspete. Sursa fiecărei rulări a fost verificată.

[Manifestul rulărilor](shop-pliers-flow-parity/manifest.json)

| Motor | Extent | Rezultat nativ | Audit și timpi |
| --- | --- | --- | --- |
| Playwright | [Extent](shop-pliers-flow-parity/playwright/playwright-8b15f89b-8a41-4ca0-bfa1-36e3a11ec828/extent-report.html) | [Node TAP](shop-pliers-flow-parity/playwright/playwright-8b15f89b-8a41-4ca0-bfa1-36e3a11ec828/node-test.tap) | [Audit JSON](shop-pliers-flow-parity/playwright/playwright-8b15f89b-8a41-4ca0-bfa1-36e3a11ec828/audit.json) · [Timpi](shop-pliers-flow-parity/playwright/playwright-8b15f89b-8a41-4ca0-bfa1-36e3a11ec828/lifecycle.json) |
| Selenium | [Extent](shop-pliers-flow-parity/selenium/selenium-821daab2-ccd8-4e0d-a3da-161b2af9515a/extent-report.html) | [Node TAP](shop-pliers-flow-parity/selenium/selenium-821daab2-ccd8-4e0d-a3da-161b2af9515a/node-test.tap) | [Audit JSON](shop-pliers-flow-parity/selenium/selenium-821daab2-ccd8-4e0d-a3da-161b2af9515a/audit.json) · [Timpi](shop-pliers-flow-parity/selenium/selenium-821daab2-ccd8-4e0d-a3da-161b2af9515a/lifecycle.json) |

<a id="shop-pliers-native-evidence"></a>

## Dovezile Shop pe motoare

Toate cele șase scenarii au trecut pe fiecare motor, cu Pliers din stoc și un cont sintetic nou pentru fiecare rulare.

Ieșirea originală Node în format TAP, rezultatele structurate și raportul Extent aparțin aceleiași selecții.

Verificarea sursei a confirmat că rezultatul provine din codul și mediul de execuție consemnate. [Manifestul rulărilor](shop-pliers-native-evidence/manifest.json)

| Motor | Extent | Dovezi originale |
| --- | --- | --- |
| Playwright | [Extent](shop-pliers-native-evidence/playwright/playwright-94757e93-57de-41ef-b7e1-40868000ba4f/extent-report.html) | [TAP](shop-pliers-native-evidence/playwright/playwright-94757e93-57de-41ef-b7e1-40868000ba4f/node-test.tap) · [Rezultat Node](shop-pliers-native-evidence/playwright/playwright-94757e93-57de-41ef-b7e1-40868000ba4f/native.json) · [Audit JSON](shop-pliers-native-evidence/playwright/playwright-94757e93-57de-41ef-b7e1-40868000ba4f/audit.json) |
| Selenium | [Extent](shop-pliers-native-evidence/selenium/selenium-18ab1166-9430-4595-8351-ea7d08914077/extent-report.html) | [TAP](shop-pliers-native-evidence/selenium/selenium-18ab1166-9430-4595-8351-ea7d08914077/node-test.tap) · [Rezultat Node](shop-pliers-native-evidence/selenium/selenium-18ab1166-9430-4595-8351-ea7d08914077/native.json) · [Audit JSON](shop-pliers-native-evidence/selenium/selenium-18ab1166-9430-4595-8351-ea7d08914077/audit.json) |

<a id="shop-pliers-current-source-20261209"></a>

## Pliers cu dovada sursei de execuție

Cele șase scenarii Shop existente au trecut pe fiecare motor pentru revizia `f9c2524`. Calificarea a folosit două produse Pliers din stoc și un cont sintetic nou per rulare.

Verificarea `--current-source` a confirmat sursa și artefactele de execuție. [Manifestul și amprentele fișierelor](shop-pliers-current-source-20261209/manifest.json)

| Motor | Extent | Rezultat nativ și dovada sursei |
|---|---|---|
| Playwright | [Extent](shop-pliers-current-source-20261209/playwright/playwright-c4fdec49-5608-4b9f-aaaa-37e3c50380e2/extent-report.html) | [Node](shop-pliers-current-source-20261209/playwright/playwright-c4fdec49-5608-4b9f-aaaa-37e3c50380e2/native.json) |
| Selenium | [Extent](shop-pliers-current-source-20261209/selenium/selenium-b9f28909-f260-4bdd-90a7-a9a4c1aa70c2/extent-report.html) | [Node](shop-pliers-current-source-20261209/selenium/selenium-b9f28909-f260-4bdd-90a7-a9a4c1aa70c2/native.json) |

<a id="shop-pliers-20261209"></a>

## Șase scenarii Shop pe Playwright și Selenium

Calificarea Pliers arhivată a trecut 6/6 pe fiecare motor la revizia `2f416c1`. Fiecare rulare a folosit două produse Pliers din stoc și un cont sintetic nou în instanța izolată Toolshop.

[Manifestul](shop-pliers-20261209/manifest.json) leagă fișierele originale, revizia și datele de intrare.

| Motor | Raport Extent | Comparații | Rezultat nativ |
| --- | --- | --- | --- |
| Playwright | [Extent](shop-pliers-20261209/playwright/extent-report.html) | [Audit](shop-pliers-20261209/playwright/audit.json) | [6/6](shop-pliers-20261209/playwright/native.json) |
| Selenium | [Extent](shop-pliers-20261209/selenium/extent-report.html) | [Audit](shop-pliers-20261209/selenium/audit.json) | [6/6](shop-pliers-20261209/selenium/native.json) |

## Găsește ieșirea

Folosește calea finală afișată de rularea selectată. Directorul de rapoarte se poate suprascrie fără modificarea configurării sursă.

Calificarea asociază invocarea nativă Node cu raportul Extent produs de aceeași rulare.

## Referințe

- [Contractul raportului](../../docs/Reporting.md)
- [Interpretarea rezultatelor](../../docs/testing/Results.md)
- [Matricea modulelor și selecțiilor](../../docs/testing/README.md#test-coverage)

<a id="typescript-quality-reports"></a>

## Rapoarte de calitate TypeScript

| Rulare | HTML Extent | Verificări native | Dovada publicării |
| --- | --- | --- | --- |
| Referință inițială · 29 de diagnostice lint | [Raport](quality/01-baseline/extent-report.html) | [Recipisă](quality/01-baseline/quality-receipt.json) | [Audit](quality/01-baseline/publication.json) |
| După remedieri · 0 diagnostice | [Raport](quality/02-verified/extent-report.html) | [Recipisă](quality/02-verified/quality-receipt.json) | [Audit](quality/02-verified/publication.json) |
| Analiza inițială Knip · 7 constatări | [Raport](quality/03-knip-baseline/extent-report.html) | [Recipisă](quality/03-knip-baseline/quality-receipt.json) | [Audit](quality/03-knip-baseline/publication.json) |
| Knip după revizie · 0 diagnostice | [Raport](quality/04-knip-verified/extent-report.html) | [Recipisă](quality/04-knip-verified/quality-receipt.json) | [Audit](quality/04-knip-verified/publication.json) |

Fișierele JSON leagă sursa verificată, diagnosticele, comparațiile afișate și HTML-ul original. Reverifică fiecare publicație cu [comanda de calitate](../../docs/governance/Governance.md#typescript-quality).

Extent afișează până la 12 diagnostice per instrument. Recipisa nativă păstrează inventarul complet.

Recipisele Knip păstrează rezultatul JSON original pentru exporturi, fișiere și dependențe, împreună cu comparațiile din Extent.

## Rapoarte Shop acceptate

| Motor | Extent original | Puncte de control și API | Verdict nativ Node |
| --- | --- | --- | --- |
| Playwright | [Deschide HTML](accepted/playwright/extent-report.html) | [Audit](accepted/playwright/audit.json) | [5/5 trecute](accepted/playwright/native.json) |
| Selenium | [Deschide HTML](accepted/selenium/extent-report.html) | [Audit](accepted/selenium/audit.json) | [5/5 trecute](accepted/selenium/native.json) |

Deschide HTML-ul din copia de lucru sau descarcă-l din GitHub și deschide-l în browser. Fiecare raport arată 46 de puncte de control și 21 de schimburi API la 1100 × 790.

Directorul motorului păstrează publicația originală. Indexul reține ID-ul fiecărei rulări, revizia sursei, verdictul nativ și amprentele fișierelor. [Indexul Shop acceptat](shop-qualification-20261205.json)

<details>
<summary><strong>Reverifică rapoartele originale</strong></summary>

```powershell
npm run build
npm run build:bridges
node scripts/compare-shop.mjs artifacts/reports/accepted/playwright artifacts/reports/accepted/selenium --json
```

Compară JSON-ul cu indexul păstrat. Comanda reconciliază cazurile native și verifică rezultatele afișate. [Toolkitul fixat](../../lib/evidence-toolkit.json) măsoară fișierele.

</details>

<a id="windows-extent-cleanup"></a>

## Curățarea Extent pe Windows

| Ediție | HTML Extent | Rulări native | Publicare |
| --- | --- | --- | --- |
| EN | [Raport](quality/extent-cleanup-en/extent-report.html) | [Recipisă](quality/extent-cleanup-en/quality-receipt.json) | [Audit](quality/extent-cleanup-en/publication.json) |
| RO | [Raport](quality/extent-cleanup-ro/extent-report.html) | [Recipisă](quality/extent-cleanup-ro/quality-receipt.json) | [Audit](quality/extent-cleanup-ro/publication.json) |

Fiecare ediție consemnează șase runde consecutive de transport și o verificare a publicatorului. Recipisa leagă verdictele native și duratele de intrările verificate.

<a id="shop-shared-pliers"></a>

## Pliers pe ambele motoare

Aceeași instanță ToolShop, același produs și câte un cont proaspăt pe motor. Manifestul leagă cele 12 verdicte de fișierele originale și de sursa rulării. [Manifestul rulărilor](shop-shared-pliers/manifest.json)

<a id="shop-pliers-driver-trace"></a>

## Pliers și închiderea browserului

[Manifestul rulărilor](shop-pliers-driver-trace/manifest.json)
