# Dovezi Extent originale

Un client TypeScript tipizat trimite evenimentele către puntea Java existentă. Verifică amprenta JAR-ului încărcat înainte de a deschide rularea.

| Etapă | Responsabil | Ce rămâne vizibil |
| --- | --- | --- |
| GIVEN | Inițializare Node | Invocarea și browserul ales |
| WHEN | UiActions și furnizorul | Acțiuni denumite și ținte |
| THEN | Comparația scenariului | Așteptat, observat, verdict și captură eligibilă |
| RESULT | Runner nativ și Reporting Java | Rezultatul terminal și HTML-ul Extent auditat |

## Eșec și rapoarte păstrate

Eșecul pregătirii browserului rămâne terminal, fără un pas de business inventat. Biblioteca inspectează HTML-ul generat înainte să accepte publicarea.

Rulările noi rezervă un director unic `<engine>-<uuid>` în destinația configurată. Rapoartele Shop acceptate folosesc directorul stabil al motorului, iar recipisele păstrează ID-urile istorice.

Adaptorul Node scrie în `lifecycle.json` duratele monotone pentru achiziție, pregătire și eliberare. Înregistrează și timpul pentru deschiderea și închiderea raportului.

Omiterea din corp păstrează verdictul nativ. Omiterea cerută în setup devine eșec și păstrează cauza originală.

Comenzile implicite de test și guvernanță verifică offline [dosarul Pliers](../artifacts/reports/shop-pliers-20261209/manifest.json), inclusiv identitățile native, revizia sursei, amprentele fișierelor și publicatorul Extent original.

- [Contractul de transport tipizat](../atf-reporting/src/index.ts)
- [Structura artefactelor](../artifacts/reports/README.md)

Finalizarea raportului are propriul termen. `ATF_REPORT_FINALIZE_TIMEOUT_SECONDS` permite ajustarea celor 240 de secunde implicite, independent de setările browserului.

| Starea transportului | Termen și rezultat |
| --- | --- |
| Cerere în coadă | Timpul se măsoară de la intrarea în coadă. O cerere expirată este eliminată înainte de trimitere. |
| Cerere activă | Același termen include răspunsul. La expirare, operația eșuează și arborele de procese al punții este oprit. |
| Scriere, audit sau închidere | Termenul acoperă timpul în coadă și răspunsul. La o nouă cerere de închidere, eșecul finalizării se păstrează. |
| Oprire | Puntea are la dispoziție termenul de oprire pentru a se închide normal. La nevoie, transportul oprește întregul arbore de procese. |

`REPORT-DEADLINE` păstrează eșecul principal. `REPORT-TREE` semnalează o eliberare neconfirmată, pe care raportul o păstrează lângă eșecul principal.

Testele pe Windows țin directoarele de lucru în afara dovezilor temporare. Curățarea confirmă oprirea descendenților și reîncearcă blocările tranzitorii. `taskkill` are un termen separat de 20 de secunde.

## Validează publicația originală

Puntea verifică în Extent, în fila Tests, numele scenariilor și punctelor de control, rândurile UI și API și capturile PNG încorporate. JAR-ul verifică și contractul de randare.

Captura browserului păstrează răspunsul JSON original la navigare. Calificarea cere comparații finalizate și auditabile. Lipsa corpului răspunsului apare în diagnosticul capturii.

Verificarea perechii recitește fișierele originale și compară ordinea cazurilor și așteptările de business. Permite ID-uri generate în rutele și rândurile API declarate, inclusiv ID-urile de coș scrise cu litere mici.

## Sursa care a produs rularea

`qualify:shop` leagă fișierele declarate de un commit Git înaintea recompilării TypeScript. Verifică JavaScript-ul compilat și puntea de raportare înainte și după selecția Node. [Profilul de sursă](../config/execution-owners.json)

Dovada nativă leagă inventarele de rularea originală. Versiunea 4 păstrează și ieșirea originală Node în `node-test.tap`.

Guvernanța confruntă cazurile, totalurile și raportul Extent cu selecția rulată. Dovezile arhivate în versiunea 3 rămân valabile.

Adaugă `--current-source` după `--all` la verificarea perechii pentru confruntarea ambelor rapoarte cu fișierele curente și commitul producător.

Pentru Toolshop izolat, setează `ATF_APP_BASE_URL`, `ATF_SHOP_API_URL` și `ATF_SHOP_ACCOUNT_FILE`. Folosește câte un fișier `config/*.local.properties` pentru contul fiecărei rulări.

Pentru a verifica sursa unei rulări arhivate, folosește commitul producător din manifest și reconstruiește artefactele de execuție declarate. Păstrează raportul sub identificatorul de rulare consemnat.

`npm run test:governance` verifică dosarul Shop publicat. Pentru un dosar arhivat, rulează `node scripts/compare-shop.mjs --catalog <dosar>`.

`EXTENT-VERIFY-TIMEOUT` identifică rularea pentru care verificarea Java offline a depășit termenul. Reia verificarea catalogului pe aceiași octeți ai raportului. TAP-ul Node păstrează verdictul original al testelor.

Catalogul leagă fișierele originale, revizia producătoare și eliberarea browserului de verdictele Node și de Extent. O eliberare amânată a browserului produce un eșec nativ.
