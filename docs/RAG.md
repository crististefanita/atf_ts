# Read-only project review

<a id="langgraph-review"></a>

## How does LangGraph handle the native verdict?

```mermaid
%%{init: {"theme":"neutral","themeVariables":{"fontSize":"15px"},"flowchart":{"curve":"linear","nodeSpacing":24,"rankSpacing":20,"padding":8}}}%%
flowchart LR
    Question["Question"] -->|retrieves| Cite["Citations"]
    Cite -->|context only| Native["Native check"]
    Native -->|supplies| Review["Review result"]
```

<details>
<summary><strong>Legend — how to read the flow</strong></summary>

- The lexical reader emits bounded local excerpts, path, digest and source line interval.
- The native evidence owner supplies the verdict. The source review preserves the original verdict.

</details>

<details>
<summary><strong>References — sources and contracts</strong></summary>

- [Retrieval and native hook](../atf-rag/src/index.ts)
- [Documentation governance](governance/Governance.md)

</details>

Generated artifacts, dependencies, local fixtures and symbolic links are filtered before search.
