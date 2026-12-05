# Arhitectură și responsabilități

Scenariile executabile Shop compun contractul neutru de browser, un furnizor și ciclul Node. Manifestele modulelor consemnează dependențele.

<a id="architecture-modules"></a>

## Cine deține traseul?

```mermaid
%%{init: {"theme":"neutral","themeVariables":{"fontSize":"15px"},"flowchart":{"curve":"linear","nodeSpacing":24,"rankSpacing":20,"padding":8}}}%%
flowchart LR
    Checks["Verificări Shop"] -.->|compun| Scenario["Modul Shop"]
    Checks -.->|selectează| Provider["Adaptoare UI"]
    Checks -.->|apelează| Runner["Adaptor Node"]
    Scenario -->|folosește| Port["Contract UI"]
    Provider -->|implementează| Port
    Runner -->|publică prin| Report["Reporting"]
    Port -->|citește| Api["Dovezi HTTP"]
```

<details>
<summary><strong>Legendă — cum citești fluxul</strong></summary>

- Săgețile punctate arată compunerea testelor. Modulul Shop nu depinde de vreun SDK de browser.
- Săgețile continue arată dependențele de producție. Guvernanța și regăsirea au puncte de intrare proprii.

</details>

<details>
<summary><strong>Referințe — surse și contracte</strong></summary>

- [Pachetul Shop](../../atf-shop/package.json)
- [Pachetul Node](../../atf-node/package.json)

</details>

<a id="architecture-lifecycle"></a>

## Cum se încheie o invocare?

```mermaid
%%{init: {"theme":"neutral","themeVariables":{"fontSize":"15px"},"flowchart":{"curve":"linear","nodeSpacing":24,"rankSpacing":20,"padding":8}}}%%
flowchart LR
    Settings["Setări"] -->|admit| Setup["Pregătire browser"]
    Setup -->|permite| Body["Corp scenariu"]
    Setup -->|la eșec| Cleanup["Eliberare"]
    Body -->|întotdeauna| Cleanup
    Cleanup -->|reconciliază| Verdict["Nativ și Extent"]
```

<details>
<summary><strong>Legendă — cum citești fluxul</strong></summary>

- Eșecul pregătirii oprește corpul de business și păstrează cauza.
- O citire expirată poate amâna închiderea browserului. Controlerul retrage invocarea.

</details>

<details>
<summary><strong>Referințe — surse și contracte</strong></summary>

- [Ciclul runner-ului](../../atf-node/src/index.ts)
- [Eliberarea browserului](../../atf-ui/src/actions.ts)

</details>

## Structura execuției și verificării

Fiecare modul deține manifestul, sursele TypeScript și ieșirea compilată. Modulele comune de producție evită dependențele de teste și Shop.

| Cale | Scop |
| --- | --- |
| atf-*/src | API tipizat de execuție sau guvernanță |
| atf-*/test | Verificări native selectate după nivel |
| atf-*/dist | JavaScript și declarații generate |
| lib | Artefacte Java publicate și versiuni fixate |
