# Active feedback

## Java to TypeScript migration

The parity map records the exact Java and C# source revisions. Recheck both the native behavior and the paired guides when changing a contract.

| Review | Acceptance evidence | Status |
| --- | --- | --- |
| TS-001 | Native checks cover the mapped TypeScript modules and original libraries. | Verified locally |
| TS-002 | Qualify the five existing Shop purchase cases on both engines. | 5/5 on each engine. Catalog keeps its earlier verification. |
| TS-003 | Match original Extent reports to native outcomes and checkpoint evidence. | Verified for both engines at 1100 × 790. |
| TS-004 | Register native Node proof in the shared test-change ledger. | Qualify the producer format and the ATF_TS control. |

## Shop qualification evidence

- The purchase pair ran on `f639c42` and passed the comparison verifier at `a4a6189`.
- Each report contains 46 checkpoints and 21 API exchanges. Browser release was confirmed for all five invocations.
- The original reports and receipts are under `target/shop-qualification-20261205/attempt-2` in the qualification checkout.
- The first Selenium attempt recorded a registration timeout and a login failure. Direct API verification returned HTTP 401 for the original account before replacement.

<details>
<summary><strong>Native Node review controls</strong></summary>

```yaml
testChanges:
  - id: TS-004-EN
    status: ACTIVE
    base: 75d04009d121b47574137323766c3543bdd20edf
    expires: 2027-01-03
    reason: Bind the native Node result to the protected governance integration and exact reviewed changes.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    paths:
      - atf-governance/bridge/src/main/java/com/atf/governance/bridge/GovernancePublication.java
      - atf-governance/src/index.ts
      - config/test-change-paths.txt
      - package.json
      - scripts/audit-changes.mjs
      - scripts/test-change.proof.mjs
  - id: TS-004-RO
    status: ACTIVE
    base: 9f52fdb61223399b3f4aed23a7eb8796d45c87e2
    expires: 2027-01-03
    reason: Bind the native Node result to the protected governance integration and exact reviewed changes.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    paths:
      - atf-governance/bridge/src/main/java/com/atf/governance/bridge/GovernancePublication.java
      - atf-governance/src/index.ts
      - config/test-change-paths.txt
      - package.json
      - scripts/audit-changes.mjs
      - scripts/test-change.proof.mjs
```

</details>

## References

- [Parity map](../../config/parity.json)
- [Testing selection](Testing_Selection_Review.md)
