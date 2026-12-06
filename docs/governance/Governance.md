# Governing a change

## Checks and repair hints

Default checks inspect the module graph, exact library pins, local links, diagram structure and documentation. Failures name the violated contract.

Keep the same Markdown paths in both editions. Translate narrative and diagram labels. Preserve executable examples and link targets.

<a id="typescript-quality"></a>

## TypeScript code quality

| Tool | What it checks | Use |
| --- | --- | --- |
| TypeScript | Strict types and project references | Compile gate |
| ESLint with typescript-eslint | Promise handling, unnecessary casts, unused bindings and explicit `any` | Typed lint gate |
| Oxlint or Biome | Alternative lint engines | Compare rule coverage and timings on the same files |
| Knip | Unused exports, files and dependencies | Scan private workspace boundaries and executable entry points |

The lint profile covers TypeScript in every workspace `src` and `test` directory. Resolve diagnostics by rule and owner. Keep broad formatting changes separate from behavior fixes.

In test files, the native runner owns `node:test` registrations. Other promise-returning calls still require explicit handling.

Lint uses one shared TypeScript program. The build retains workspace project references and dependency declaration checks.

The quality runner records the Git revision, source fingerprints, tool versions, exit codes and diagnostics. The pinned Reporting JAR renders those outcomes into Extent.

Knip follows workspace imports, npm commands and the test names selected by the native runner. Check a finding against runtime or documentation callers before removing it.

Keep deliberate extension points visible. An export such as `SkipInvocation` carries `@public` because custom invocations can call it directly.

<details>
<summary><strong>Run and verify the quality report</strong></summary>

```powershell
npm run build:bridges
npm run build
npm run lint
npm run knip
npm run quality -- target/quality-run
npm run quality -- --verify target/quality-run
npm run quality -- --knip target/knip-run
npm run quality -- --cleanup target/extent-cleanup
```

Choose a fresh output directory for each run. A recorded finding fails the quality command. The Extent report and its adjacent JSON keep the native outcome.

Cleanup qualification builds the current tests, runs six transport trials in sequence, and checks the real publisher and its UUID directory. Both accepted editions were qualified on Windows.

</details>

## References

- [Rule implementation](../../atf-governance/src/index.ts)
- [Authoring rules](../architecture/BestPractices.md)
- [Quality report catalog](../../artifacts/reports/README.md#typescript-quality-reports)
- [ESLint configuration](../../config/eslint.config.mjs)
- [Lint project](../../config/tsconfig.lint.json)
- [Knip configuration](../../config/knip.jsonc)
- [Typed linting](https://typescript-eslint.io/getting-started/typed-linting/)
- [Oxlint typed rules](https://oxc.rs/docs/guide/usage/linter/type-aware.html)
- [Biome rules](https://biomejs.dev/linter/rules/)
- [Knip workspace analysis](https://knip.dev/explanations/how-knip-works)
