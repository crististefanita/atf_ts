# Strategia de testare ATF

## Perimetru

ATF TypeScript verifică aceleași cazuri Practice Shop cu Playwright și Selenium. Runnerul Node înregistrează rezultatul nativ. Puntea Java publică observațiile prin biblioteca Extent comună.

## Alege cel mai mic nivel util

| Nivel | Ce verifică |
| --- | --- |
| Unitar | Configurarea, limitele cererilor și comparațiile independente pe intrări fixe. |
| Componentă | Acțiunile reale din browser, traficul HTTP pasiv și raportul pentru un fixture local. |
| Integrare | Transportul Node și publicarea prin puntea Java originală de raportare. |
| E2E | Catalogul și cele cinci achiziții din Shop-ul configurat. |

Folosește [harta modulelor și a execuției](README.md#test-coverage) pentru selecție. Fixture-ul local verifică relația cu browserul. Acceptarea Shop-ului public cere selecția Shop explicită.

Vezi [ghidul de testare](ATF_TestingGuide.md) pentru matrice și comenzi.

## Interpretează și păstrează dovezile

Compară observațiile `UI_ONLY` sau schimburile corelate `UI_API` cu așteptările independente. Leagă HTML-ul Extent original și auditul de rezultatul nativ din aceeași calificare.

Publicarea nu poate înlocui un verdict de domeniu absent.

[Interpretarea rezultatelor](Results.md) · [Rapoartele păstrate](../../artifacts/reports/README.md)
