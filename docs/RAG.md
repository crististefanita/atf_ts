# Read-only project review

<a id="langgraph-review"></a>

## How does LangGraph handle the native verdict?

```mermaid
%%{init: {"theme":"neutral","themeVariables":{"fontSize":"15px"},"flowchart":{"curve":"linear","nodeSpacing":24,"rankSpacing":20,"padding":8}}}%%
flowchart LR
    Question["Question"] -->|searches| Git["Git HEAD"]
    Git -->|supplies| Cite["Citations"]
    Cite -->|binds| Capture["Review checkpoint"]
    Evidence["Native evidence"] -->|binds| Capture
    Capture -->|admits replay| Native["Native check"]
    Native -->|supplies| Review["Review result"]
```

<details>
<summary><strong>Legend — how to read the flow</strong></summary>

- Git supplies the exact source bytes. Citations show the path, digest and line range.
- The checkpoint binds the source and retained evidence. The owner supplies the native verdict.

</details>

<details>
<summary><strong>References — sources and contracts</strong></summary>

- [Retrieval and native hook](../atf-rag/src/index.ts)
- [Shared evidence Toolkit](../lib/README.Governance.md)
- [Documentation governance](governance/Governance.md)

</details>

## Source and replay rules

| Input | Rule |
| --- | --- |
| Sources | Read eligible documentation, configuration and module code from committed Git `HEAD`. |
| Exclusions | Keep working edits, staged additions, generated outputs, private paths and Git links out of citations. |
| Evidence | Bind each retained relative path, byte count and SHA-256 using the pinned Toolkit. |
| Resume | Recheck the commit, citations and evidence before running the native check. Recheck them again before returning its verdict. |

Supply a completed evidence directory and keep it immutable throughout the review. On `RAG-INPUT-CHANGED`, inspect the changed inputs and capture a fresh checkpoint.

<details>
<summary><strong>Save and resume a review</strong></summary>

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

Keep the checkpoint outside the evidence directory. `verifyNative` receives the evidence directory and returns its original `PASS` or `BLOCKED` result.

</details>
