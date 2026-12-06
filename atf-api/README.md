# atf-api

## Pe scurt

Clientul fetch limitează dimensiunea corpului și timpul de citire. Jurnalul pasiv păstrează doar cererile de la originea configurată.

## Limita operațională

Marcajul separă traficul mai vechi de acțiunea curentă. Câmpurile JSON sensibile sunt anonimizate înainte de păstrarea dovezii.

## Consultă implementarea

- [Clientul HTTP](src/http.ts) impune adresa absolută, termenul în milisecunde și limita de 64 KiB.
- Bugetul include citirea corpului. Anularea fluxului nu întârzie refuzul pentru un corp supradimensionat.
- [Sursa modulului](src/traffic.ts)
- [Ghidul proiectului](../docs/Reporting.md)
