<a id="testing-strategy"></a>

# Verification inventory

The [test strategy](ATF_TestingStrategy.md) owns test levels and evidence. This page maps them to the existing selections.

Use the [testing guide](ATF_TestingGuide.md) to choose a level and an executable selection.

Choose the smallest check that can fail for the behavior you expect. The public Shop suite is a separate, explicit selection.

| Check level | What it proves | Selection |
| --- | --- | --- |
| Default | Configuration, API limits, UI actions, documentation and business comparisons | npm test |
| Browser component | A real provider, passive HTTP and original Extent rendering on a local fixture | npm run test:browsers |
| Shop | The six original case identities against the configured application | npm run test:shop |

<a id="test-coverage"></a>

## Module coverage

✓ marks a module that owns tests for the selection. A dash means it has no test file in that selection. The browser component exercises both providers through the shared Node adapter.

| Module | Default | Browser component | Shop |
| --- | :---: | :---: | :---: |
| [atf-core](../../atf-core/README.md) | ✓ | — | — |
| [atf-api](../../atf-api/README.md) | ✓ | — | — |
| [atf-ui](../../atf-ui/README.md) | ✓ | — | — |
| [atf-playwright](../../atf-playwright/README.md) | — | — | — |
| [atf-selenium](../../atf-selenium/README.md) | — | — | — |
| [atf-reporting](../../atf-reporting/README.md) | ✓ | — | — |
| [atf-node](../../atf-node/README.md) | — | ✓ | — |
| [atf-shop-contracts](../../atf-shop-contracts/README.md) | ✓ | — | — |
| [atf-shop](../../atf-shop/README.md) | ✓ | — | ✓ |
| [atf-rag](../../atf-rag/README.md) | ✓ | — | — |
| [atf-governance](../../atf-governance/README.md) | ✓ | — | — |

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

<a id="qualify-the-five-shop-purchase-cases"></a>

## Qualify Shop on both providers

Use the full qualification to run all six Shop cases in their declared order. Each invocation must release its browser. The historical qualification keeps its five-case purchase scope.

Verify the independent account just before running the pair. API setup keeps credentials in an ignored file and leaves registration via the UI to the new-account case.

<details>
<summary><strong>Prepare the existing-account fixture</strong></summary>

```powershell
npm run fixture:shop
```

</details>

If the demo rejects a previously verified fixture, preserve the failed run and move the stale credential file to a private location. Prepare a fresh fixture before starting a new pair.

Use a fresh output directory for each engine. Select Selenium with the same viewport and a compatible browser and driver pair.

<details>
<summary><strong>Qualify and compare the engines</strong></summary>

```powershell
$env:ATF_UI_ENGINE = "playwright"
$env:ATF_UI_VIEWPORT_WIDTH = "1100"
$env:ATF_UI_VIEWPORT_HEIGHT = "790"
$env:ATF_UI_TIMEOUT_SECONDS = "45"
npm run qualify:shop -- target/shop-qualification/playwright --all
$env:ATF_UI_ENGINE = "selenium"
npm run qualify:shop -- target/shop-qualification/selenium --all
npm run qualify:compare -- "<playwright-run-directory>" "<selenium-run-directory>" --all
```

</details>

Pass the two child run directories printed by the tool. Omit the full-selection flag to replay the five-purchase scope. Scope and order are checked against the native receipt.
