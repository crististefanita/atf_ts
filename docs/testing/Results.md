# Interpretarea rezultatelor native

## Citește verdictul împreună cu dovada

Node înregistrează rezultatul testului. Extent afișează acțiunile, schimburile originale ale browserului și comparațiile dintre valorile așteptate și observate.

PASS cere comparația independentă relevantă. FAIL păstrează cauza principală, iar SKIP are un motiv propriu.

## Referințe

- [Detalii de raportare](../Reporting.md)
- [Catalogul artefactelor](../../artifacts/reports/README.md)

## Inspectează rularea calificată

| Fișier | Responsabil | Ce demonstrează |
| --- | --- | --- |
| `extent-report.html` | Biblioteca Java Reporting | Vizualizarea Tests originală și dovezile randate |
| `audit.json` | Puntea de raportare | Puncte de control, comparații, amprente PNG și starea eliberării |
| `native.json` | Colectorul de dovezi `node:test` | Cazuri ordonate, rezultate terminale și amprentele fișierelor |
