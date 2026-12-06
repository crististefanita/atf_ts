# Catalogul rapoartelor Extent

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
| Playwright | [Deschide HTML](accepted/playwright-20261205-201700902-2c9838c5/extent-report.html) | [Audit](accepted/playwright-20261205-201700902-2c9838c5/audit.json) | [5/5 trecute](accepted/playwright-20261205-201700902-2c9838c5/native.json) |
| Selenium | [Deschide HTML](accepted/selenium-20261205-200523784-47a1e7a0/extent-report.html) | [Audit](accepted/selenium-20261205-200523784-47a1e7a0/audit.json) | [5/5 trecute](accepted/selenium-20261205-200523784-47a1e7a0/native.json) |

Deschide HTML-ul din copia de lucru sau descarcă-l din GitHub și deschide-l în browser. Fiecare raport arată 46 de puncte de control și 21 de schimburi API la 1100 × 790.

[Indexul Shop acceptat](shop-qualification-20261205.json) leagă sursa, verdictele native și octeții exacți ai celor trei fișiere per motor. Păstrează originalele împreună, sub identificatorul rulării.

<details>
<summary><strong>Reverifică rapoartele originale</strong></summary>

```powershell
npm run build
npm run build:bridges
$index = Get-Content artifacts/reports/shop-qualification-20261205.json -Raw | ConvertFrom-Json
$playwrightRun = Join-Path artifacts/reports/accepted $index.runs[0].runId
$seleniumRun = Join-Path artifacts/reports/accepted $index.runs[1].runId
node scripts/compare-shop.mjs $playwrightRun $seleniumRun --json
```

Compară JSON-ul cu indexul păstrat. Comanda reconciliază cazurile native și verifică rezultatele afișate. [Toolkitul fixat](../../lib/evidence-toolkit.json) măsoară fișierele.

</details>
