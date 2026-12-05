# Revizia proiectului în regim de citire

<a id="langgraph-review"></a>

## Cum tratează LangGraph verdictul nativ?

```mermaid
%%{init: {"theme":"neutral","themeVariables":{"fontSize":"15px"},"flowchart":{"curve":"linear","nodeSpacing":24,"rankSpacing":20,"padding":8}}}%%
flowchart LR
    Question["Întrebare"] -->|regăsește| Cite["Referințe"]
    Cite -->|oferă context| Native["Verificare nativă"]
    Native -->|furnizează| Review["Rezultat revizie"]
```

<details>
<summary><strong>Legendă — cum citești fluxul</strong></summary>

- Cititorul lexical emite fragmente locale limitate, calea, suma de control și intervalul liniilor.
- Responsabilul nativ al dovezii furnizează verdictul. Revizia pe sursă păstrează acel verdict.

</details>

<details>
<summary><strong>Referințe — surse și contracte</strong></summary>

- [Regăsire și legătura nativă](../atf-rag/src/index.ts)
- [Guvernanța documentației](governance/Governance.md)

</details>

Artefactele generate, dependențele, datele locale și legăturile simbolice sunt filtrate înaintea căutării.
