# Testing strategy

Choose the smallest check that can fail for the behavior you expect. The public Shop suite is a separate, explicit selection.

| Check level | What it proves | Selection |
| --- | --- | --- |
| Default | Configuration, API limits, UI actions, documentation and business comparisons | npm test |
| Browser component | A real provider, passive HTTP and original Extent rendering on a local fixture | npm run test:browsers |
| Shop | The six original case identities against the configured application | npm run test:shop |

## How does a Shop observation become a verdict?

```mermaid
%%{init: {"theme":"neutral","themeVariables":{"fontSize":"15px"},"flowchart":{"curve":"linear","nodeSpacing":24,"rankSpacing":20,"padding":8}}}%%
flowchart LR
    Shop["Shop case"] -->|declares| Mode{"Mode"}
    Mode -->|UI_ONLY| UiFacts["UI state"]
    Mode -->|UI_API| ApiFacts["UI and HTTP"]
    UiFacts -->|compares| Verdict["Verdict"]
    ApiFacts -->|compares| Verdict
    Verdict -->|publishes| Report["Extent HTML"]
```

<details>
<summary><strong>Legend — how to read the flow</strong></summary>

- Playwright and Selenium run the same case through the neutral contract.
- UI-only cases emit UI comparisons. UI/API cases also compare the correlated original browser exchange.

</details>

<details>
<summary><strong>References — sources and contracts</strong></summary>

- [Scenario declarations](../../atf-shop/src/index.ts)
- [Observed comparisons](../Reporting.md)

</details>

## Select an engine

<details>
<summary><strong>Execution recipe</strong></summary>

```sh
npm test
npm run test:browsers
npm run test:shop
```

</details>

Set the environment using [configuration](../architecture/Configuration.md). [Results](Results.md) explains what makes a test result auditable.
