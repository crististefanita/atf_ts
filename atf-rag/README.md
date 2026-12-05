# atf-rag

## Pe scurt

Regăsirea clasează fragmente limitate din obiectele Git comise și întoarce căi relative, amprente SHA-256 și intervale de linii. LangGraph păstrează verdictul nativ.

## Limita operațională

Fișierele generate, căile private și legăturile Git rămân în afara regăsirii. Reluarea verifică revizia sursei și inventarul dovezilor înainte și după verificarea nativă.

## Consultă implementarea

- [Sursa modulului](src/index.ts)
- [Filtrul surselor Git](src/git-sources.ts)
- [Ghidul proiectului](../docs/RAG.md)
