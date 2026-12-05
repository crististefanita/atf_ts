# Test changes baseline

## Record an explicit change

The published test-change CLI accepts an explicit base, protected path profile and review record.

An accepted change keeps its exact path scope, native test selection and verification receipt with the review record.

## Qualify native Node evidence

- Run `preflight`, then `prepare` with an external scope file and the active control ID.
- Extract the pinned reporter with `node-reporter`. Set `ATF_CHANGE_BASE` and `ATF_CHANGE_PROOF` from the prepared run.
- Run the same case with and without the active control. Restore feedback before `record` and move the verified control into this baseline.

<details>
<summary><strong>Run the selected native case</strong></summary>

```powershell
node --test --test-name-pattern="^accepts reviewed test changes$" --test-reporter="$reporterUri" --test-reporter-destination="$report" scripts/test-change.proof.mjs
```

</details>

Use the reporter file URI and a fresh `.node-test.json` report in the external evidence directory. `check` reads the verified receipt from the same external archive.

## References

- [Shared library](ATF_Governance_Library.md)
- [Feedback owner](../feedback/README.md)
