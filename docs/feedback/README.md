# Feedback activ

## Conversia Java în TypeScript

Harta parității consemnează reviziile exacte Java și C#. Reverifică atât comportamentul nativ, cât și ghidurile pereche la schimbarea unui contract.

| Revizie | Dovadă de acceptanță | Stare |
| --- | --- | --- |
| TS-001 | Verificările native acoperă modulele TypeScript mapate și bibliotecile originale. | Verificat local |
| TS-002 | Califică cele cinci cazuri existente de cumpărare pe ambele motoare. | 5/5 pe fiecare motor. Catalogul păstrează verificarea anterioară. |
| TS-003 | Corelează rapoartele Extent originale cu verdictele native și dovezile pe puncte de control. | Verificat pe ambele motoare la 1100 × 790. |
| TS-004 | Înregistrează dovezile Node native în registrul comun al schimbărilor de teste. | Verificat în ambele ediții cu câte o rulare nativă admisă și una respinsă. |

## Dovezile calificării Shop

- Cazurile de cumpărare au rulat pe `f639c42` și au trecut verificatorul de comparație la `a4a6189`.
- Fiecare raport conține 46 de puncte de control și 21 de schimburi API. Eliberarea browserului a fost confirmată pentru toate cele cinci invocări.
- Rapoartele și dovezile originale se află în `target/shop-qualification-20261205/attempt-2` din copia de calificare.
- Prima încercare Selenium a înregistrat o expirare la înregistrare și un eșec la autentificare. Verificarea directă prin API a primit HTTP 401 pentru contul inițial înainte de înlocuire.

## Referințe

- [Recipisele verificate ale schimbărilor](../governance/ATF_Test_Changes_Baseline.md)

- [Harta parității](../../config/parity.json)
- [Selecția testelor](Testing_Selection_Review.md)
