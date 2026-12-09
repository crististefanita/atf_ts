# Revizia selecției de teste

## Potrivește verificarea cu responsabilul

Păstrează suita implicită independentă de Shop-ul public. Rularea explicită de componentă verifică cele două motoare pe aceeași pagină locală.

Numele scenariului Shop exprimă intenția testului. Selectarea furnizorului schimbă adaptorul, fără a schimba identitatea testului.

## Referințe

- [Strategia de testare](../testing/README.md)
- [Identități de referință](../PracticeShop.md)

<details>
<summary><strong>Controlul publicării Governance Kit</strong></summary>
```yaml
testChanges:
  - id: TS-GOVERNANCE-KIT-G19
    status: ACTIVE
    base: acde48799b8ec1d5f6023c7e3a51117c615f1c9c
    expires: 2027-01-03
    reason: Selectează perechea calificată de producător și păstrează guvernanța locală și admiterea binarelor.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    paths:
      - atf-governance/bridge/pom.xml
      - atf-governance/bridge/src/main/java/com/atf/governance/bridge/GovernancePublication.java
      - atf-governance/bridge/src/main/java/com/atf/governance/bridge/TestChangeAudit.java
      - atf-governance/src/index.ts

```

</details>

## TS-DIRECTORY-COHESION-20261209

Selecția Node de guvernanță transmite punții Java rădăcinile surselor din workspace și le verifică prin regula J0 publicată.

Verificarea acceptă arborele intact și respinge al nouălea fișier TypeScript sau a noua intrare de navigare.
