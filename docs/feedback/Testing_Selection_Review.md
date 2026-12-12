# Testing selection review

## Match the check to its owner

Keep the default suite independent of the public Shop. An explicit browser component run exercises the two engines on the same local fixture.

A Shop scenario name describes application intent. Provider selection changes the adapter, not the test identity.

## References

- [Testing strategy](../testing/README.md)
- [Reference identities](../PracticeShop.md)

<details>
<summary><strong>Governance Kit publication control</strong></summary>
```yaml
testChanges:
  - id: TS-GOVERNANCE-KIT-G19-EN
    status: ACTIVE
    base: 431ab9004f4252406232a4c97c8bea0cd61eb203
    expires: 2027-01-03
    reason: Select the qualified producer pair and retain the local governance and binary admission.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    paths:
      - atf-governance/bridge/pom.xml
      - atf-governance/bridge/src/main/java/com/atf/governance/bridge/GovernancePublication.java
      - atf-governance/bridge/src/main/java/com/atf/governance/bridge/TestChangeAudit.java
      - atf-governance/src/index.ts
  - id: TS-GOVERNANCE-KIT-G19-RO
    status: ACTIVE
    base: acde48799b8ec1d5f6023c7e3a51117c615f1c9c
    expires: 2027-01-03
    reason: Select the qualified producer pair and retain the local governance and binary admission.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    paths:
      - atf-governance/bridge/pom.xml
      - atf-governance/bridge/src/main/java/com/atf/governance/bridge/GovernancePublication.java
      - atf-governance/bridge/src/main/java/com/atf/governance/bridge/TestChangeAudit.java
      - atf-governance/src/index.ts

```

</details>

## TS-DIRECTORY-COHESION-20261209

The maintained Node governance selection gives the Java bridge the authored workspace roots and checks them with the published J0 member budget.

The verification accepts the intact tree and refuses a ninth TypeScript file or a ninth navigation entry.
