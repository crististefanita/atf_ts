# Active feedback

## Java to TypeScript migration

The parity map records the exact Java and C# source revisions. Recheck both the native behavior and the paired guides when changing a contract.

| Review | Acceptance evidence | Status |
| --- | --- | --- |
| TS-001 | Native checks cover the mapped TypeScript modules and original libraries. | Verified locally |
| TS-002 | Qualify the five existing Shop purchase cases on both engines. | 5/5 on each engine. Catalog keeps its earlier verification. |
| TS-003 | Match original Extent reports to native outcomes and checkpoint evidence. | Verified for both engines at 1100 × 790. |
| TS-004 | Register native Node proof in the shared test-change ledger. | Verified in both editions with one admitted and one rejected native run each. |

## Shop qualification evidence

- The purchase pair ran on `f639c42` and passed the comparison verifier at `a4a6189`.
- Each report contains 46 checkpoints and 21 API exchanges. Browser release was confirmed for all five invocations.
- The original reports and receipts are under `target/shop-qualification-20261205/attempt-2` in the qualification checkout.
- The first Selenium attempt recorded a registration timeout and a login failure. Direct API verification returned HTTP 401 for the original account before replacement.

## References

- [Verified test-change receipts](../governance/ATF_Test_Changes_Baseline.md)

- [Parity map](../../config/parity.json)
- [Testing selection](Testing_Selection_Review.md)
