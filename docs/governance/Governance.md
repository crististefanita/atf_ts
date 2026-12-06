# Guvernanța unei schimbări

## Verificări și indicații de remediere

Verificările implicite inspectează modulele, publicațiile fixate, linkurile locale și structura diagramelor și a documentației. Eșecurile numesc contractul încălcat.

Păstrează aceleași căi Markdown în ambele ediții. Tradu explicațiile și etichetele diagramelor. Păstrează exemplele executabile și destinațiile linkurilor.

<a id="typescript-quality"></a>

## Calitatea codului TypeScript

| Instrument | Ce verifică | Utilizare |
| --- | --- | --- |
| TypeScript | Tipuri stricte și referințe între module | Verificare la compilare |
| ESLint cu typescript-eslint | Tratarea promisiunilor, conversii inutile, declarații nefolosite și `any` explicit | Analiză pe baza tipurilor |
| Oxlint sau Biome | Motoare alternative de analiză | Compară regulile și timpii pe aceleași fișiere |
| Knip | Exporturi, fișiere și dependențe nefolosite | Analizează granițele modulelor private și punctele de intrare executabile |

Profilul acoperă TypeScript din directoarele `src` și `test` ale fiecărui modul. Remediază diagnosticele după regulă și responsabil. Separă formatarea amplă de corecțiile de comportament.

În fișierele de test, runnerul nativ gestionează înregistrările `node:test`. Celelalte apeluri care întorc promisiuni cer tratare explicită.

Analiza folosește un singur program TypeScript comun. Compilarea păstrează referințele între module și verificarea declarațiilor din dependențe.

Runnerul păstrează revizia Git, amprentele surselor, versiunile instrumentelor, codurile de ieșire și diagnosticele. Biblioteca Reporting fixată redă rezultatele în Extent.

Knip urmărește importurile modulelor, comenzile npm și numele testelor selectate de runnerul nativ. Verifică dacă o constatare are utilizări în codul executabil sau în documentație înainte de eliminare.

Păstrează vizibile punctele de extensie deliberate. Un export precum `SkipInvocation` are marcajul `@public` deoarece invocările personalizate îl pot folosi direct.

<details>
<summary><strong>Rulează și verifică raportul de calitate</strong></summary>

```powershell
npm run build:bridges
npm run build
npm run lint
npm run knip
npm run quality -- target/quality-run
npm run quality -- --verify target/quality-run
npm run quality -- --knip target/knip-run
npm run quality -- --cleanup target/extent-cleanup
```

Alege un director nou pentru fiecare rulare. O constatare face comanda de calitate să eșueze. Raportul Extent și fișierele JSON alăturate păstrează rezultatul nativ.

Calificarea compilează testele curente, rulează șase runde consecutive de transport și verifică publicatorul real și directorul cu UUID. Ambele ediții acceptate au fost calificate pe Windows.

</details>

## Referințe

- [Implementarea regulilor](../../atf-governance/src/index.ts)
- [Reguli de redactare](../architecture/BestPractices.md)
- [Catalogul rapoartelor de calitate](../../artifacts/reports/README.md#typescript-quality-reports)
- [Configurația ESLint](../../config/eslint.config.mjs)
- [Proiectul pentru lint](../../config/tsconfig.lint.json)
- [Configurația Knip](../../config/knip.jsonc)
- [Analiza cu informații de tip](https://typescript-eslint.io/getting-started/typed-linting/)
- [Reguli Oxlint bazate pe tipuri](https://oxc.rs/docs/guide/usage/linter/type-aware.html)
- [Regulile Biome](https://biomejs.dev/linter/rules/)
- [Analiza modulelor cu Knip](https://knip.dev/explanations/how-knip-works)
