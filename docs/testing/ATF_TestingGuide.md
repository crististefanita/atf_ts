# Redactarea și selectarea testelor

## Alege proba

Pornește de la [strategia de testare](ATF_TestingStrategy.md). Matricea leagă fiecare zonă de nivelul care poate observa o regresie.

| Zonă | Verificări implicite | Verificări explicite |
| --- | --- | --- |
| [Core](../../atf-core/README.md) și [API](../../atf-api/README.md) | Unitar · configurare și limite de cereri | — |
| [UI](../../atf-ui/README.md) | Unitar · acțiuni și comparații | — |
| [Playwright](../../atf-playwright/README.md) și [Selenium](../../atf-selenium/README.md) | — | Componentă · ambii furnizori prin Node |
| [Node](../../atf-node/README.md) | — | Componentă · browser și trafic HTTP pasiv |
| [Raportare](../../atf-reporting/README.md) | Integrare · transport Java și Extent | Componentă · Extent original pe o pagină locală |
| [Contracte Shop](../../atf-shop-contracts/README.md) și [Shop](../../atf-shop/README.md) | Unitar · comparații de domeniu | E2E · șase cazuri Shop |
| [RAG](../../atf-rag/README.md) și [guvernanță](../../atf-governance/README.md) | Verificări de sursă și reguli | — |

[Inventarul nativ](README.md#test-coverage) indică unde sunt testele. De exemplu, Node deține testele de componentă cu furnizor real care exercită Playwright, Selenium și raportarea.

## Rulează selecția

| Schimbare | Selecție | Dovadă |
| --- | --- | --- |
| Contract sau logică locală | `npm test` | Rezultat nativ Node |
| Adaptor browser sau trafic | `npm run test:browsers` | Browser și Extent original pe pagina locală |
| Acceptanță Shop | `npm run test:shop` | Catalogul și cinci achiziții în Shop configurat |
| Calificarea achizițiilor | `npm run qualify:shop` | Cinci identități native și rapoarte Extent comparate |

[Pașii de selectare și calificare](README.md) arată cum configurezi browserul, alegi o destinație nouă și compari rulările. Vezi și [rapoartele păstrate](../../artifacts/reports/README.md).

## Numește așteptarea

Scrie aserțiuni față de o așteptare independentă. Observă starea browserului o singură dată pentru fiecare comparație. Folosește aceleași operații pe ambii adaptori.

Într-un caz `UI_API`, corelează traficul observat în browser cu rezultatul UI. Verifică verdictul nativ, raportul Extent original și auditul Java din aceeași rulare.

## Referințe

- [Strategia de selecție](README.md)
- [Contractul comparațiilor](../../atf-ui/src/actions.ts)
- [Interpretarea rezultatelor](Results.md)
