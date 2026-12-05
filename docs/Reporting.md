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

- [Contractul de transport tipizat](../atf-reporting/src/index.ts)
- [Structura artefactelor](../artifacts/reports/README.md)

Publicarea și inspecția raportului au un buget separat. Încărcarea motorului de randare nu reduce timpul alocat observațiilor din browser.

## Validează publicația originală

Puntea folosește auditorul J8 pentru a verifica scenariul, punctele de control, rândurile UI și API și capturile PNG încorporate. JAR-ul verifică în continuare contractul de randare.

Captura browserului păstrează răspunsul JSON original la navigare. Calificarea cere comparații finalizate și auditabile. Lipsa corpului răspunsului apare în diagnosticul capturii.

Verificarea perechii recitește fișierele originale și compară ordinea cazurilor și așteptările de business. Permite ID-uri generate în rutele și rândurile API declarate, inclusiv ID-urile de coș scrise cu litere mici.
