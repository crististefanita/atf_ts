# Revizia proiectului în regim de citire

<a id="langgraph-review"></a>

## Cum tratează LangGraph verdictul nativ?

```mermaid
%%{init: {"theme":"neutral","themeVariables":{"fontSize":"15px"},"flowchart":{"curve":"linear","nodeSpacing":24,"rankSpacing":20,"padding":8}}}%%
flowchart LR
    Question["Întrebare"] -->|caută în| Git["Git HEAD"]
    Git -->|furnizează| Cite["Referințe"]
    Cite -->|leagă| Capture["Stare salvată a reviziei"]
    Evidence["Dovezi native"] -->|leagă| Capture
    Capture -->|admite reluarea| Native["Verificare nativă"]
    Native -->|furnizează| Review["Rezultat revizie"]
```

<details>
<summary><strong>Legendă — cum citești fluxul</strong></summary>

- Git furnizează octeții exacți ai sursei. Referințele arată calea, amprenta și intervalul de linii.
- Starea salvată leagă sursa și dovezile păstrate. Responsabilul verificării furnizează verdictul nativ.

</details>

<details>
<summary><strong>Referințe — surse și contracte</strong></summary>

- [Regăsire și legătura nativă](../atf-rag/src/index.ts)
- [Toolkitul comun pentru dovezi](../lib/README.Governance.md)
- [Guvernanța documentației](governance/Governance.md)

</details>

## Reguli pentru surse și reluare

| Intrare | Regulă |
| --- | --- |
| Surse | Citește documentația, configurația și codul eligibil al modulelor din commitul Git `HEAD`. |
| Excluderi | Lasă în afara citărilor editările locale, adăugirile din index, fișierele generate, căile private și legăturile Git. |
| Dovezi | Leagă fiecare cale relativă păstrată, dimensiunea în octeți și amprenta SHA-256 prin Toolkitul fixat. |
| Reluare | Reverifică revizia, referințele și dovezile înaintea verificării native. Verifică-le din nou înainte de a returna verdictul. |

Folosește un director cu dovezi complete și păstrează-l imuabil pe durata reviziei. La `RAG-INPUT-CHANGED`, inspectează intrările schimbate și salvează o stare nouă.

<details>
<summary><strong>Salvează și reia o revizie</strong></summary>

```javascript
import { readFile, writeFile } from 'node:fs/promises';
import { pauseCapturedReview, resumeCapturedReview } from '@atf-ts/rag';

export async function capture(root, evidence, checkpointFile) {
  const { checkpoint, citations } = await pauseCapturedReview(root, 'checkout invoice', evidence);
  await writeFile(checkpointFile, JSON.stringify(checkpoint), { flag: 'wx' });
  return citations;
}

export async function resume(root, evidence, checkpointFile, verifyNative) {
  const checkpoint = JSON.parse(await readFile(checkpointFile, 'utf8'));
  return resumeCapturedReview(root, evidence, checkpoint, verifyNative);
}
```

Păstrează starea salvată în afara directorului de dovezi. `verifyNative` primește directorul de dovezi și întoarce rezultatul original `PASS` sau `BLOCKED`.

</details>
