# atf-node

## Pe scurt

Adaptorul de invocare leagă runner-ul nativ de deschiderea browserului, pregătire, execuție și eliberare.

## Limita operațională

Eșecul pregătirii oprește corpul de test și păstrează cauza inițială. Raportul original poate respinge un succes nativ aparent.

O invocare personalizată poate arunca `SkipInvocation` pentru a înregistra verdictul `SKIP`. Adaptorul eliberează browserul și închide cazul din raport.

## Consultă implementarea

- [Sursa modulului](src/index.ts)
- [Ghidul proiectului](../docs/testing/README.md)
