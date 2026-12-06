# ATF TS — TypeScript web and API test automation

<a id="at-a-glance"></a>

## At a glance

One Shop suite selects Playwright or Selenium from configuration. Expected values stay in the scenario, and the original Java Reporting JAR renders Extent.

- **Execution:** TypeScript workspaces and the native Node runner.
- **Ownership:** Shop contracts and verification live here. Shared reporting and governance artifacts are pinned in `lib/`.
- **Verification:** Browser controls, independent comparisons and the six existing Shop scenarios.
- **Navigation:** [Documentation map](docs/README.md) and [testing strategy](docs/testing/README.md).

<a id="technology-stack"></a>

<details>
<summary><strong>Technology stack — runtime, reporting and verification</strong></summary>

| Technology | Selection | Role |
| --- | --- | --- |
| Node.js / npm | ≥24.22.3, <25 / 11 | Runtime and locked installation |
| TypeScript | [5.9.3](package.json) | Strict compilation and declarations |
| ESLint / typescript-eslint | [Pinned versions](package.json) | Type-aware source and test checks |
| Knip | [Pinned version](package.json) | Unused exports, files and dependencies |
| Playwright | [1.65.1](atf-playwright/package.json) | Chromium provider |
| Selenium | [4.54.0](atf-selenium/package.json) | Chrome WebDriver provider |
| Java / Maven | 21 / 3.9+ | Build and host the published bridges |
| Reporting / Governance Kit | [j31 / g14](lib/README.md) | Extent and shared governance |
| LangGraph | [1.7.7](atf-rag/package.json) | Orchestrates source review |
| Git | Committed checkout | Supplies immutable bytes for RAG citations |

</details>

## From case to verdict

```mermaid
%%{init: {"theme":"neutral","themeVariables":{"fontSize":"15px"},"flowchart":{"curve":"linear","nodeSpacing":24,"rankSpacing":20,"padding":8}}}%%
flowchart LR
    Runner["Node runner"] -->|runs| Shop["Shop case"]
    Shop -->|collects| UI["Observations"]
    UI -->|feed| Compare["Comparison"]
    Compare -->|supports| Native["Native verdict"]
    Compare -->|explains| Extent["Extent HTML"]
```

<details>
<summary><strong>Legend — how to read the flow</strong></summary>

- The configured provider supplies UI state and the original browser exchanges.
- The scenario owns expected values. Extent displays the same comparison and its context.

</details>

<details>
<summary><strong>References — sources and contracts</strong></summary>

- [Architecture](docs/architecture/Architecture.md)
- [Reporting contract](docs/Reporting.md)

</details>

## Module ownership

| Module | Responsibility |
| --- | --- |
| [atf-core](atf-core/README.md) | Configuration, comparisons and observed values |
| [atf-api](atf-api/README.md) | Bounded HTTP and passive traffic journal |
| [atf-ui](atf-ui/README.md) | Neutral browser port and audited actions |
| [atf-playwright](atf-playwright/README.md) | Chromium over Playwright |
| [atf-selenium](atf-selenium/README.md) | Chrome over WebDriver and CDP |
| [atf-reporting](atf-reporting/README.md) | Transport to the original Extent publisher |
| [atf-node](atf-node/README.md) | Invocation and cleanup over node:test |
| [atf-shop-contracts](atf-shop-contracts/README.md) | Independent price, invoice and API rules |
| [atf-shop](atf-shop/README.md) | Shop pages, account and checkout flows |
| [atf-rag](atf-rag/README.md) | Read-only retrieval and LangGraph review |
| [atf-governance](atf-governance/README.md) | TypeScript checks and shared Markdown rules |

## Build and verify

<details>
<summary><strong>Execution recipe</strong></summary>

```sh
npm ci
npm run build:bridges
npm test
```

</details>

[Configurations](docs/architecture/Configuration.md) records the exact overrides. [Porting review](docs/feedback/README.md) distinguishes verified behavior from open equivalence work.
