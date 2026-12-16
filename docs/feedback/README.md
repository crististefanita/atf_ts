# Feedback activ

## Feedback Shop deschis

| ID | Prioritate | Responsabil | Observație și criteriu de închidere |
| --- | --- | --- | --- |
| <a id="shop-terminal-rendering"></a>TS-014 | P2 | [Shop](../../atf-shop/README.md) | Plata și confirmarea păstrează verdictul textual. Dovezile din port omit comparațiile de randare pentru cele două elemente pe care Java le verifică prin număr și arie. Verificarea de componentă păstrează ambele comparații în checkpointurile existente și respinge o observație cu arie zero. Fluxul UI consolidat le grupează în același checkpoint. [Implementare](../../atf-shop/src/checkout.ts#L104) · [Reperul Java](https://github.com/crististefanita/atf_j8/blob/main/atf-shop/src/main/java/com/atf/shop/flow/CheckoutStage.java#L119) |

## Verificarea frameworkului

ATF_TS deține identitățile scenariilor, configurarea de execuție și verificările native. Reverifică comportamentul și ambele ediții ale ghidului când se schimbă un contract.

| Revizie | Dovadă de acceptanță | Stare |
| --- | --- | --- |
| TS-001 | Verificările native acoperă modulele TypeScript și bibliotecile fixate. | Verificat local |
| TS-002 | Califică cele cinci cazuri existente de cumpărare pe ambele motoare. | 5/5 pe fiecare motor. Catalogul păstrează verificarea anterioară. |
| TS-003 | Corelează rapoartele Extent originale cu verdictele native și dovezile pe puncte de control. | Verificat pe ambele motoare la 1100 × 790. |
| TS-004 | Înregistrează dovezile Node native în registrul comun al schimbărilor de teste. | Verificat în ambele ediții cu câte o rulare nativă admisă și una respinsă. |
| TS-005 | Folosește Toolkitul publicat de J0 pentru a măsura fișierele rapoartelor Shop și a păstra verdictul nativ. | Rapoartele Playwright și Selenium existente au fost reconciliate, cu 5/5 cazuri pe fiecare motor. |
| TS-006 | Citează surse din commitul Git și leagă reluarea de inventarul capturat al dovezilor. | Verificat. Sursele neurmărite sunt excluse. Editarea, ștergerea sau adăugarea unei dovezi blochează reluarea. |
| TS-007 | Calculează termenul Extent de la intrarea în coadă și oprește arborele de procese la expirarea unei cereri active. | Verificat cu procese reale. O cerere expirată în coadă este eliminată. Expirarea unei cereri active sau a opririi eliberează arborele. |
| TS-008 | Leagă rapoartele originale din catalog și asociază modulele cu selecțiile native de teste. | Verificat. HTML-urile, auditurile și recipisele originale corespund indexului acceptat. Matricea corespunde testelor native. |
| TS-009 | Compilează strict și verifică promisiunile, tipurile și declarațiile din fiecare modul. | Verificat pe 40 de fișiere. Am clasificat 28 de înregistrări native de teste și am clarificat oprirea punții. ESLint a trecut de la 29 la 0 diagnostice. [Dovezi Extent](../../artifacts/reports/README.md#typescript-quality-reports) |
| TS-010 | Revizuiește constatările Knip în raport cu punctele de intrare ale aplicației, testelor și instrumentelor. | Am eliminat o funcție fără apelanți și am păstrat cinci declarații locale modulului. Extensia `SkipInvocation` rămâne disponibilă. [Dovezi Extent](../../artifacts/reports/README.md#typescript-quality-reports) |
| TS-011 | Repetă verificările de transport pe Windows și verifică directoarele de publicare fără timestamp. | Cinci din șase runde inițiale au reprodus eșecurile. După remediere, ambele ediții au trecut șase runde de transport și verificarea publicatorului. [Dovezi Extent](../../artifacts/reports/README.md#windows-extent-cleanup) |
| TS-013 | Leagă reluarea Shop de executabilele exacte Node și Java și de intrările verificatorului. | Probe offline pentru schimbări de cale, octeți și modificări în timpul verificării. [Revizia RAG](../RAG.md) |
| TS-012 | Construiește punțile Java offline și verifică strict configurația HTTP și limitele răspunsului. | Ambele ediții au trecut build-ul offline, cazurile-limită API și verificările native de admitere și refuz. [Controale verificate](../governance/ATF_Test_Changes_Baseline.md#ts-012) |

Testul de componentă API confirmă că termenul întrerupe citirea corpului blocat după primirea antetelor. Cazul de control reușit are un buget separat pentru prima conexiune.

## Dovezile calificării Shop

- Cazurile de cumpărare au rulat pe `f639c42` și au trecut verificatorul de comparație la `a4a6189`.
- Fiecare raport conține 46 de puncte de control și 21 de schimburi API. Eliberarea browserului a fost confirmată pentru toate cele cinci invocări.
- [Catalogul de rapoarte](../../artifacts/reports/README.md) leagă HTML-ul, auditul și recipisa nativă originale ale fiecărui motor.
- [Indexul rapoartelor acceptate](../../artifacts/reports/shop-qualification-20261205.json) consemnează revizia sursei, verdictele originale și trei fișiere măsurate per motor.
- Prima încercare Selenium a înregistrat o expirare la înregistrare și un eșec la autentificare. Verificarea directă prin API a primit HTTP 401 pentru contul inițial înainte de înlocuire.

## Referințe

- [Recipisele verificate ale schimbărilor](../governance/ATF_Test_Changes_Baseline.md)

- [Capturarea și reluarea RAG](../RAG.md)
- [Selecția testelor](Testing_Selection_Review.md)

<details>
<summary><strong>Revizie activă · publicația pentru puntea Reporting</strong></summary>

```yaml
testChanges:
  - id: TS-REPORTING-J35-EN
    status: ACTIVE
    base: bdb67bda142d5de682fa0999d1f3636cf5df6d00
    expires: 2026-12-30
    reason: Bind the TypeScript launcher and Maven bridge to the reviewed Reporting publication.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    paths:
      - atf-reporting/bridge/pom.xml
      - atf-reporting/src/transport.ts
      - scripts/build-bridges.mjs
  - id: TS-REPORTING-J35-RO
    status: ACTIVE
    base: d2b720bebf1c037bf0dae3c95217bb788fa74987
    expires: 2026-12-30
    reason: Bind the TypeScript launcher and Maven bridge to the reviewed Reporting publication.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    paths:
      - atf-reporting/bridge/pom.xml
      - atf-reporting/src/transport.ts
      - scripts/build-bridges.mjs
```

</details>
