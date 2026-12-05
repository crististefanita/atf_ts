# Catalogul rapoartelor Extent

## Găsește ieșirea

Folosește calea finală afișată de rularea selectată. Directorul de rapoarte se poate suprascrie fără modificarea configurării sursă.

Calificarea asociază invocarea nativă Node cu raportul Extent produs de aceeași rulare.

## Referințe

- [Contractul raportului](../../docs/Reporting.md)
- [Interpretarea rezultatelor](../../docs/testing/Results.md)
- [Matricea modulelor și selecțiilor](../../docs/testing/README.md#test-coverage)

## Structura calificării Shop

Păstrează HTML-ul original, auditul și rezultatul nativ împreună în directorul rulării motorului. Ține încercările respinse în afara perechii acceptate.

| Fișier păstrat | Rol |
| --- | --- |
| `extent-report.html` | Citești pașii și capturile din raportul original. |
| `audit.json` | Reconcilezi punctele de control, schimburile API și eliberarea browserului. |
| `native.json` | Citești cazurile native, verdictele și asocierile fișierelor. |

[Indexul Shop acceptat](shop-qualification-20261205.json) conține verdictele originale și inventarul fișierelor pentru ambele motoare.

Găsești directoarele după motor și identificatorul rulării în `target/shop-qualification-20261205/attempt-2` din copia de calificare.

Recipisele native noi păstrează inventarul complet al fișierelor raportului. Verificatorul citește în continuare recipisele schema 1 și verifică amprentele originale ale HTML-ului și auditului.

<details>
<summary><strong>Reverifică rapoartele originale</strong></summary>

```powershell
node scripts/compare-shop.mjs $playwrightRun $seleniumRun --json
```

Setează fiecare variabilă la directorul final al motorului. Compară JSON-ul cu indexul păstrat. Comanda citește fișierele existente și le măsoară cu [Toolkitul J0](../../lib/evidence-toolkit.json) fixat.

</details>
