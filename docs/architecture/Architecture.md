# Architecture and ownership

The runnable Shop scenarios compose the neutral browser contract, one provider and the Node lifecycle. Package manifests record dependency ownership.

<a id="architecture-modules"></a>

## Who owns the route?

```mermaid
%%{init: {"theme":"neutral","themeVariables":{"fontSize":"15px"},"flowchart":{"curve":"linear","nodeSpacing":24,"rankSpacing":20,"padding":8}}}%%
flowchart LR
    Checks["Shop checks"] -.->|compose| Scenario["Shop module"]
    Checks -.->|select| Provider["UI providers"]
    Checks -.->|call| Runner["Node adapter"]
    Scenario -->|uses| Port["UI contract"]
    Provider -->|implements| Port
    Runner -->|publishes via| Report["Reporting"]
    Port -->|reads| Api["HTTP evidence"]
```

<details>
<summary><strong>Legend — how to read the flow</strong></summary>

- Dashed arrows belong to test composition. The Shop module has no browser SDK dependency.
- Solid arrows show production dependencies. Governance and retrieval have separate entry points.

</details>

<details>
<summary><strong>References — sources and contracts</strong></summary>

- [Shop package](../../atf-shop/package.json)
- [Node package](../../atf-node/package.json)

</details>

<a id="architecture-lifecycle"></a>

## How is an invocation released?

```mermaid
%%{init: {"theme":"neutral","themeVariables":{"fontSize":"15px"},"flowchart":{"curve":"linear","nodeSpacing":24,"rankSpacing":20,"padding":8}}}%%
flowchart LR
    Settings["Settings"] -->|admit| Setup["Browser setup"]
    Setup -->|allows| Body["Scenario body"]
    Setup -->|on failure| Cleanup["Cleanup"]
    Body -->|always| Cleanup
    Cleanup -->|reconciles| Verdict["Native and Extent"]
```

<details>
<summary><strong>Legend — how to read the flow</strong></summary>

- A setup failure blocks the business body and keeps its cause.
- A timed-out read can delay browser closure. The controller retires that invocation.

</details>

<details>
<summary><strong>References — sources and contracts</strong></summary>

- [Runner lifecycle](../../atf-node/src/index.ts)
- [Browser release](../../atf-ui/src/actions.ts)

</details>

## Runtime and verification layout

Each workspace owns its manifest, TypeScript sources and compiled output. Shared production modules avoid test and shop dependencies.

| Path | Purpose |
| --- | --- |
| atf-*/src | Typed runtime or governance API |
| atf-*/test | Native checks selected by test level |
| atf-*/dist | Generated JavaScript and declarations |
| lib | Published Java artifacts and producer pins |
