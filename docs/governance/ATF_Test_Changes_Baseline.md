# Registrul schimbărilor de teste

## Înregistrează schimbarea explicită

CLI-ul publicat pentru schimbări de teste primește baza, profilul de căi protejate și înregistrarea de revizie.

O schimbare acceptată păstrează căile exacte, selecția nativă de teste și confirmarea verificării împreună cu revizia.

## Califică dovezile native Node

- Rulează `preflight`, apoi `prepare` cu un fișier extern pentru domeniu și ID-ul controlului activ.
- Extrage raportorul fixat cu `node-reporter`. Configurează `ATF_CHANGE_BASE` și `ATF_CHANGE_PROOF` cu valorile rulării pregătite.
- Rulează același caz cu și fără controlul activ. Restaurează feedbackul înainte de `record` și mută controlul verificat în registru.

<details>
<summary><strong>Rulează cazul nativ selectat</strong></summary>

```powershell
node --test --test-name-pattern="^accepts reviewed test changes$" --test-reporter="$reporterUri" --test-reporter-destination="$report" scripts/test-change.proof.mjs
```

</details>

Folosește URI-ul raportorului și un raport `.node-test.json` nou în directorul extern cu dovezi. `check` citește recipisa verificată din aceeași arhivă externă.

## Referințe

- [Biblioteca comună](ATF_Governance_Library.md)
- [Responsabilul feedbackului](../feedback/README.md)
