# Contractul Practice Shop

Aceeași identitate de scenariu și aceleași valori așteptate se aplică ambelor motoare. Pachetele reutilizabile nu cunosc selectorii Shop.

| Identitate de referință | Dovadă | Întrebare business |
| --- | --- | --- |
| CatalogUiIT | UI | Detaliul păstrează identitatea din catalog? |
| ShopPurchaseUiIT | UI + API | Poate vizitatorul configurat să cumpere? |
| ShopUiOnlyPurchaseUiIT | UI | Pot punctele UI să demonstreze aceeași cumpărare? |
| ShopSingleFlowUiIT | UI | Poate o validare consolidată explica achiziția? |
| ShopNewAccountUiIT | UI + API | Poate cumpăra un client abia înregistrat? |
| ShopAuthenticatedUiIT | UI + API | Poate cumpăra un client existent independent? |

Suma urmează imediat după semnul dolarului. Comanda cere un ID textual nevid și o factură care coincide cu confirmarea din UI. [Probele de contract Node](../atf-shop-contracts/test/contracts.test.ts)

Setează `ATF_SHOP_PRODUCT_NAME` la numele exact al unui produs în stoc înainte de calificare. Păstrează produsul și cantitatea pe ambele motoare și consemnează identitatea în dovada rulării.

Titlul produsului și eticheta ECO sunt citite separat. Numele rămâne o comparație exactă, iar ruta și identitatea din API se verifică în continuare.

## Contul de test

Cazul cu un cont existent folosește un fișier local ignorat de Git. Pregătirea se face explicit și refuză suprascrierea contului existent.

<details>
<summary><strong>Comenzi de rulare</strong></summary>

```sh
npm run fixture:shop
npm run test:shop
```

</details>

- [Identități și pregătire](../atf-shop/src/index.ts)
- [Așteptări independente](../atf-shop-contracts/src/index.ts)
