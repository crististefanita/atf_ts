# Practice Shop contract

The same scenario identity and independent expected values apply to both engines. Reusable framework packages do not know Shop selectors.

| Reference identity | Evidence | Business question |
| --- | --- | --- |
| CatalogUiIT | UI | Does the detail preserve catalog identity? |
| ShopPurchaseUiIT | UI + API | Can the configured guest complete purchase? |
| ShopUiOnlyPurchaseUiIT | UI | Can visible checkpoints prove the same purchase? |
| ShopSingleFlowUiIT | UI | Can one consolidated validation explain the purchase? |
| ShopNewAccountUiIT | UI + API | Can a newly registered customer purchase? |
| ShopAuthenticatedUiIT | UI + API | Can an independent existing customer purchase? |

The amount follows the dollar sign directly. An order requires a nonblank JSON string ID and an invoice that matches the UI. [Node contract checks](../atf-shop-contracts/test/contracts.test.ts)

Set `ATF_SHOP_PRODUCT_NAME` to the exact name of an in-stock purchase product before qualification. Keep that product and quantity for both engines and record the selected identity with the original results.

The product heading and ECO badge are read separately. The name comparison remains exact and the selected route and API identity are still checked.

## Account fixture

The existing-account case uses a project-local ignored fixture. Provisioning is explicit and refuses to overwrite an existing account file.

<details>
<summary><strong>Execution recipe</strong></summary>

```sh
npm run fixture:shop
npm run test:shop
```

</details>

- [Scenario identities and setup](../atf-shop/src/index.ts)
- [Independent expectations](../atf-shop-contracts/src/index.ts)
