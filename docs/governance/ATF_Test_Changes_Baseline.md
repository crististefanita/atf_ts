# Registrul schimbărilor de teste

Testele și controalele locale aparțin proiectului TypeScript. J0 întreține regulile și bibliotecile comune.

## Înregistrează schimbarea explicită

CLI-ul publicat pentru schimbări de teste primește baza, profilul de căi protejate și înregistrarea de revizie.

O schimbare acceptată păstrează căile exacte, selecția nativă de teste și confirmarea verificării împreună cu revizia.

<a id="test-change-review"></a>

## Revizuirea unei schimbări

Recipisa leagă selecția exactă de rezultatul original al raportorului nativ Node.

```mermaid
%%{init: {"theme":"neutral","themeVariables":{"fontSize":"15px"},"flowchart":{"curve":"linear","nodeSpacing":24,"rankSpacing":20,"padding":8}}}%%
flowchart LR
    accTitle: Revizuirea unei schimbări de test
    accDescr: Baza și calea aleg controlul. Proba nativă susține intrarea din registru.
    Scope["Diferență revizuită"] -->|alege| Control["Control local"]
    Control -->|indică| Proof["Probă Node"]
    Proof -->|susține| Record["Registru"]
```

<details>
<summary><strong>Legendă — domeniu, probă și registru</strong></summary>

- Baza revizuită și calea exactă identifică domeniul. Intrarea `ACTIVE` aparține feedbackului.
- Rulează proba cu și fără control pe același domeniu pregătit. Păstrează rezultatele originale.
- Înregistrează recipisa produsă de instrument și mută controlul verificat în registru.

</details>

<details>
<summary><strong>Referințe — domeniu și verificare</strong></summary>

- [Domeniul căilor protejate](../../config/test-change-paths.txt)
- [Proba nativă](../../scripts/test-change.proof.mjs)
- [Feedbackul responsabilului](../feedback/README.md)
- [Registrul bibliotecii J0](https://github.com/crististefanita/atf_j0/blob/main/docs/governance/ATF_Test_Changes_Baseline.md)

</details>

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

## TS-004

<details>
<summary><strong>Controale Node verificate</strong></summary>

```yaml
testChanges:
  - id: TS-004-EN
    status: VERIFIED
    base: 75d04009d121b47574137323766c3543bdd20edf
    expires: 2027-01-03
    reason: Bind the native Node result to the protected governance integration and exact reviewed changes.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    evidenceSha256: 293c587257659a57896b63a921e06553c0bc745920759ab06a4eb80bc2ee243b
    paths:
      - atf-governance/bridge/src/main/java/com/atf/governance/bridge/GovernancePublication.java
      - atf-governance/src/index.ts
      - config/test-change-paths.txt
      - package.json
      - scripts/audit-changes.mjs
      - scripts/test-change.proof.mjs
  - id: TS-004-RO
    status: VERIFIED
    base: 9f52fdb61223399b3f4aed23a7eb8796d45c87e2
    expires: 2027-01-03
    reason: Bind the native Node result to the protected governance integration and exact reviewed changes.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    evidenceSha256: 74ec81989fa8216f4b716b71e49e35ac893a32199c1357b553dff7e3b7a16bb7
    paths:
      - atf-governance/bridge/src/main/java/com/atf/governance/bridge/GovernancePublication.java
      - atf-governance/src/index.ts
      - config/test-change-paths.txt
      - package.json
      - scripts/audit-changes.mjs
      - scripts/test-change.proof.mjs
```

</details>

## TS-005

<details>
<summary><strong>Controalele verificate ale integrării Toolkitului</strong></summary>

```yaml
testChanges:
  - id: TS-005-EN
    status: VERIFIED
    base: 4fc45b573db8146edec25da73083868500b209c2
    expires: 2027-01-03
    reason: Bind the pinned evidence Toolkit and native Shop report inventory to the reviewed consumer paths.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    evidenceSha256: 68ca3640be7d9f8788156b98c80e49d80d4e5f7b595e3d18d8025a960b77afd1
    paths:
      - atf-governance/src/evidence-toolkit.ts
      - atf-governance/src/extent-qualification.ts
      - atf-governance/src/index.ts
      - atf-governance/test/extent-qualification.test.ts
      - config/test-change-paths.txt
      - lib/evidence-toolkit.json
      - package-lock.json
      - package.json
      - scripts/compare-shop.mjs
      - scripts/qualify-shop.mjs
  - id: TS-005-RO
    status: VERIFIED
    base: c005af6113233c87d6db216a3fa242855595285b
    expires: 2027-01-03
    reason: Bind the pinned evidence Toolkit and native Shop report inventory to the reviewed consumer paths.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    evidenceSha256: 3f25e60a1b6a05d7d7e9602efe1e816b5f494064704fd7272153d8ebf12573cf
    paths:
      - atf-governance/src/evidence-toolkit.ts
      - atf-governance/src/extent-qualification.ts
      - atf-governance/src/index.ts
      - atf-governance/test/extent-qualification.test.ts
      - config/test-change-paths.txt
      - lib/evidence-toolkit.json
      - package-lock.json
      - package.json
      - scripts/compare-shop.mjs
      - scripts/qualify-shop.mjs
```

</details>

## TS-006

<details>
<summary><strong>Controalele verificate ale reviziei RAG</strong></summary>

```yaml
testChanges:
  - id: TS-006-EN
    status: VERIFIED
    base: c0db25843ff5570307ef0446a94b24d5f7b288e7
    expires: 2027-01-03
    reason: Bind committed RAG sources and captured evidence to replay and retain the scenario contract in this project.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    allowDelete: true
    evidenceSha256: d6b8b611e8735e2fb07bfab5125de550d73fa4cf060e1e5708ce2fc3d3c2f76a
    paths:
      - atf-governance/test/documents.test.ts
      - atf-rag/package.json
      - atf-rag/src/git-sources.ts
      - atf-rag/src/index.ts
      - atf-rag/test/retrieval.test.ts
      - atf-rag/tsconfig.json
      - atf-shop/test/parity.test.ts
      - atf-shop/test/scenario-contract.test.ts
      - config/test-change-paths.txt
      - package-lock.json
  - id: TS-006-RO
    status: VERIFIED
    base: d62a70c37897874d2e073fce9ef5408749cd221c
    expires: 2027-01-03
    reason: Bind committed RAG sources and captured evidence to replay and retain the scenario contract in this project.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    allowDelete: true
    evidenceSha256: 20ff35d3ef53bc547cef989d3e58002f913a2b03ca2d1507ad2ae68e10f5f446
    paths:
      - atf-governance/test/documents.test.ts
      - atf-rag/package.json
      - atf-rag/src/git-sources.ts
      - atf-rag/src/index.ts
      - atf-rag/test/retrieval.test.ts
      - atf-rag/tsconfig.json
      - atf-shop/test/parity.test.ts
      - atf-shop/test/scenario-contract.test.ts
      - config/test-change-paths.txt
      - package-lock.json
```

</details>

## TS-007

<details>
<summary><strong>Controalele verificate de raportare și testare</strong></summary>

```yaml
testChanges:
  - id: TS-007-EN
    status: VERIFIED
    base: 296b5040fb1472bf29368961b83ab149e3a6f46a
    expires: 2027-01-03
    reason: Bind reporting queue deadlines, process tree release and native test selection documentation to their reviewed paths.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    evidenceSha256: a8c669b3f1a48dd2e61b2f290618ba01277c0fc0e8f7d531e872906a3539aa99
    paths:
      - atf-governance/test/documents.test.ts
      - atf-reporting/src/transport.ts
      - atf-reporting/test/fixtures/bridge-process.mjs
      - atf-reporting/test/transport.test.ts
      - config/test-change-paths.txt
  - id: TS-007-RO
    status: VERIFIED
    base: 6ba575aeb591f8f3f4d0d84e765ab4ea066f629a
    expires: 2027-01-03
    reason: Bind reporting queue deadlines, process tree release and native test selection documentation to their reviewed paths.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    evidenceSha256: 00fbdb439b2194f7eab377738f08e1b245d7f79a9e5bfdcb947b4977fafa148b
    paths:
      - atf-governance/test/documents.test.ts
      - atf-reporting/src/transport.ts
      - atf-reporting/test/fixtures/bridge-process.mjs
      - atf-reporting/test/transport.test.ts
      - config/test-change-paths.txt
```

</details>

## TS-008

<details>
<summary><strong>Controalele verificate ale publicării</strong></summary>

```yaml
testChanges:
  - id: TS-008-EN
    status: VERIFIED
    base: 193d06df2660f9bfa86f3476ad4db9f0d02274d4
    expires: 2027-01-03
    reason: Bind the original Shop evidence bytes and catalog verification to the reviewed publication paths.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    evidenceSha256: 85cca026b5b50ba914b3b12017995d6befda0e52ff1de39b5f1ddb24a96d5a2f
    paths:
      - atf-governance/test/extent-qualification.test.ts
      - config/test-change-paths.txt
  - id: TS-008-RO
    status: VERIFIED
    base: 1bc43e71e55eef2251342b08b399dd3af21ebaee
    expires: 2027-01-03
    reason: Bind the original Shop evidence bytes and catalog verification to the reviewed publication paths.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    evidenceSha256: 621fb61740236862b58d4e7a7dcc6e72575e1d65323cf5eb2736b1a5cd76478c
    paths:
      - atf-governance/test/extent-qualification.test.ts
      - config/test-change-paths.txt
```

</details>

## TS-009

<details>
<summary><strong>Controalele verificate ale calității TypeScript</strong></summary>

```yaml
testChanges:
  - id: TS-009-EN
    status: VERIFIED
    base: 162fcc589a96db169a7bffe3756708a8a130ed55
    expires: 2027-01-03
    reason: Bind the TypeScript quality profile, repaired paths and publication guard to the reviewed inputs.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    evidenceSha256: 954dcb7d810a0d13540d15591735db6a45a9de9149095b03ba50c057cca2264b
    paths:
      - .gitattributes
      - atf-api/test/traffic.test.ts
      - atf-governance/test/extent-qualification.test.ts
      - atf-reporting/bridge/src/main/java/com/atf/reporting/bridge/QualityPublication.java
      - atf-reporting/src/transport.ts
      - config/test-change-paths.txt
      - eslint.config.mjs
      - package-lock.json
      - package.json
      - scripts/quality.mjs
      - tsconfig.lint.json
  - id: TS-009-RO
    status: VERIFIED
    base: d26d368873708f65e269ecb7b8a99079191f1be4
    expires: 2027-01-03
    reason: Bind the TypeScript quality profile, repaired paths and publication guard to the reviewed inputs.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    evidenceSha256: 229dda04e3dfaa480e112641ad932667c008444a0036e05896b1e811cc761d64
    paths:
      - .gitattributes
      - atf-api/test/traffic.test.ts
      - atf-governance/test/extent-qualification.test.ts
      - atf-reporting/bridge/src/main/java/com/atf/reporting/bridge/QualityPublication.java
      - atf-reporting/src/transport.ts
      - config/test-change-paths.txt
      - eslint.config.mjs
      - package-lock.json
      - package.json
      - scripts/quality.mjs
      - tsconfig.lint.json
```

</details>

## TS-010

<details>
<summary><strong>Controalele verificate ale publicării Knip</strong></summary>

```yaml
testChanges:
  - id: TS-010-EN
    status: VERIFIED
    base: c5bc6a9adbbb1c156d749d97bdfc751a84feddf8
    expires: 2027-01-03
    reason: Bind the Knip profile, confirmed cleanup and retained reports to the reviewed inputs.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    evidenceSha256: 1489a8b127610e8eacb5609dc64314be6c8d6eb4b8875bb3d7b4da9d1a30b2e2
    paths:
      - atf-governance/src/extent-qualification.ts
      - atf-governance/test/extent-qualification.test.ts
      - atf-node/src/index.ts
      - atf-reporting/bridge/src/main/java/com/atf/reporting/bridge/QualityPublication.java
      - atf-reporting/src/transport.ts
      - atf-shop/src/evidence.ts
      - atf-shop/src/settings.ts
      - config/test-change-paths.txt
      - knip.jsonc
      - package-lock.json
      - package.json
      - scripts/quality.mjs
  - id: TS-010-RO
    status: VERIFIED
    base: 523d9b09d62f09930cb0700fa0801db00c94df31
    expires: 2027-01-03
    reason: Bind the Knip profile, confirmed cleanup and retained reports to the reviewed inputs.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    evidenceSha256: 3d0e6e9f43291acbf943e67f11d1a4d789fe2900122d6330856f68b28ca9a1fd
    paths:
      - atf-governance/src/extent-qualification.ts
      - atf-governance/test/extent-qualification.test.ts
      - atf-node/src/index.ts
      - atf-reporting/bridge/src/main/java/com/atf/reporting/bridge/QualityPublication.java
      - atf-reporting/src/transport.ts
      - atf-shop/src/evidence.ts
      - atf-shop/src/settings.ts
      - config/test-change-paths.txt
      - knip.jsonc
      - package-lock.json
      - package.json
      - scripts/quality.mjs
```

</details>

## TS-011

<details>
<summary><strong>Controalele verificate pentru curățarea și directoarele Extent</strong></summary>

```yaml
testChanges:
  - id: TS-011-EN
    status: VERIFIED
    base: a3675b16aa48e898251eda303f505ea7b86f0917
    expires: 2027-01-03
    allowDelete: true
    reason: Bind the Windows lifecycle trials and report paths. Allow the three root configuration removals in the reviewed relocation into config.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    evidenceSha256: 9b914fff6bee78e46aa5b3f7d470165899b1a3fbb06423d4a69e3c661157697a
    paths:
      - atf-governance/src/extent-qualification.ts
      - atf-governance/test/extent-qualification.test.ts
      - atf-reporting/bridge/src/main/java/com/atf/reporting/bridge/QualityPublication.java
      - atf-reporting/bridge/src/main/java/com/atf/reporting/bridge/ReportRun.java
      - atf-reporting/src/transport.ts
      - atf-reporting/test/fixtures/bridge-process.mjs
      - atf-reporting/test/publication.test.ts
      - atf-reporting/test/transport.test.ts
      - config/eslint.config.mjs
      - config/knip.jsonc
      - config/test-change-paths.txt
      - config/tsconfig.lint.json
      - eslint.config.mjs
      - knip.jsonc
      - package.json
      - scripts/compare-shop.mjs
      - scripts/quality.mjs
      - tsconfig.lint.json
  - id: TS-011-RO
    status: VERIFIED
    base: f44f1961d544f36bd233dfe6b7c963dff3a9829f
    expires: 2027-01-03
    allowDelete: true
    reason: Bind the Windows lifecycle trials and report paths. Allow the three root configuration removals in the reviewed relocation into config.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    evidenceSha256: 9e33b33890484928de6cbf816926b805416bda4573a1f7015c9818de555fe77e
    paths:
      - atf-governance/src/extent-qualification.ts
      - atf-governance/test/extent-qualification.test.ts
      - atf-reporting/bridge/src/main/java/com/atf/reporting/bridge/QualityPublication.java
      - atf-reporting/bridge/src/main/java/com/atf/reporting/bridge/ReportRun.java
      - atf-reporting/src/transport.ts
      - atf-reporting/test/fixtures/bridge-process.mjs
      - atf-reporting/test/publication.test.ts
      - atf-reporting/test/transport.test.ts
      - config/eslint.config.mjs
      - config/knip.jsonc
      - config/test-change-paths.txt
      - config/tsconfig.lint.json
      - eslint.config.mjs
      - knip.jsonc
      - package.json
      - scripts/compare-shop.mjs
      - scripts/quality.mjs
      - tsconfig.lint.json
```

</details>

## TS-012

<details>
<summary><strong>Controale verificate pentru build-ul punților și API</strong></summary>

```yaml
testChanges:
  - id: TS-012-EN
    status: VERIFIED
    base: e8f8538f347150210fd376b006a7913d2ff7d9f0
    expires: 2027-01-03
    reason: Verify the offline bridge bootstrap and refuse invalid configuration or API input before sending a request.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    evidenceSha256: 087fe43d4f092230d0ac5cf704292b1e0084645b9675db6d5a9ebcf8097382db
    paths:
      - atf-api/src/http.ts
      - atf-api/test/traffic.test.ts
      - atf-core/src/configuration.ts
      - atf-core/test/configuration.test.ts
      - atf-governance/bridge/cli/pom.xml
      - atf-governance/bridge/pom.xml
      - atf-reporting/bridge/pom.xml
      - config/test-change-paths.txt
      - scripts/build-bridges.mjs
  - id: TS-012-RO
    status: VERIFIED
    base: 757c9bd77ddc586d2cfc316871b3d9ba48268c43
    expires: 2027-01-03
    reason: Verify the offline bridge bootstrap and refuse invalid configuration or API input before sending a request.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    evidenceSha256: 85afcab77759bb42a179b2a3d2af73cb95ea73eed6ff3b8e2581f0d02e00ebf4
    paths:
      - atf-api/src/http.ts
      - atf-api/test/traffic.test.ts
      - atf-core/src/configuration.ts
      - atf-core/test/configuration.test.ts
      - atf-governance/bridge/cli/pom.xml
      - atf-governance/bridge/pom.xml
      - atf-reporting/bridge/pom.xml
      - config/test-change-paths.txt
      - scripts/build-bridges.mjs
```

</details>

## Referințe

- [Biblioteca comună](ATF_Governance_Library.md)
- [Responsabilul feedbackului](../feedback/README.md)

## TS-013

<details>
<summary><strong>Recipise native verificate pentru verificatorul Shop fixat</strong></summary>

```yaml
testChanges:
  - id: TS-013-EN
    status: VERIFIED
    base: adf074c983bbc853ef1123206632a0cc146ef308
    expires: 2027-01-03
    reason: Bind the native Shop review to the verifier identity and verify changes before or during replay.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    evidenceSha256: 73e1bf5a2eb2d8f0a39ef3bd90b2d05af4e9ec79c56ea829a5a739ad744a683d
    paths:
      - atf-rag/src/index.ts
      - atf-rag/test/retrieval.test.ts
      - atf-reporting/src/transport.ts
      - scripts/compare-shop.mjs
  - id: TS-013-RO
    status: VERIFIED
    base: 40a6dddbe3789d9ae5ab8eccf76e7ed3c009cbbb
    expires: 2027-01-03
    reason: Bind the native Shop review to the verifier identity and verify changes before or during replay.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    evidenceSha256: ba6ff4d167a972aa788edc5f17c2660f31c82b4c8b7dede16531e28a53857862
    paths:
      - atf-rag/src/index.ts
      - atf-rag/test/retrieval.test.ts
      - atf-reporting/src/transport.ts
      - scripts/compare-shop.mjs
```

</details>

<details>
<summary><strong>Recepțiile strategiei de testare</strong></summary>

```yaml
testChanges:
  - id: TS-CANONICAL-TEST-STRATEGY-EN
    status: VERIFIED
    base: eb78cf61ab9e6d32c7ad0104045fed4ada693f44
    expires: 2027-01-03
    reason: Require the canonical testing strategy and its visible route in the native Node documentation review.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    evidenceSha256: 90865b90971b7e0175255d1b9202f1e9cfb815865942228455c39d40a0475ea1
    paths:
      - atf-governance/bridge/src/main/java/com/atf/governance/bridge/DocumentationProfile.java
      - atf-governance/test/documents.test.ts
  - id: TS-CANONICAL-TEST-STRATEGY-RO
    status: VERIFIED
    base: 1138fbb9b77ca22e289cb1f882a1c8f185a52924
    expires: 2027-01-03
    reason: Require the canonical testing strategy and its visible route in the native Node documentation review.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    evidenceSha256: 8688490d441cc2ba92dbcc181eef62f6f004d56f51adb00b662556d091d4b965
    paths:
      - atf-governance/bridge/src/main/java/com/atf/governance/bridge/DocumentationProfile.java
      - atf-governance/test/documents.test.ts
```

</details>

## TS-DIRECTORY-COHESION-20261209

```yaml
testChanges:
  - id: TS-DIRECTORY-COHESION-20261209-EN
    status: VERIFIED
    base: f074df63a874251aebd560159b7785a0007ac719
    expires: '2027-03-09'
    reason: Apply the published J0 member-budget mechanism to the existing native TypeScript governance selection.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    evidenceSha256: 8dbd9e13c19a03ee8c3475f5e2f8ca8595ffc597916279c72af38d8ff78bb60e
    paths:
      - atf-governance/bridge/src/main/java/com/atf/governance/bridge/DirectoryCohesion.java
      - atf-governance/bridge/src/main/java/com/atf/governance/bridge/MarkdownLinkAudit.java
      - atf-governance/src/index.ts
  - id: TS-DIRECTORY-COHESION-20261209-RO
    status: VERIFIED
    base: 3eed27f76a606e13bda6d6a7750ba57fa21724a8
    expires: '2027-03-09'
    reason: Apply the published J0 member-budget mechanism to the existing native TypeScript governance selection.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    evidenceSha256: da6c3ec9affeb20727275ff3ab8bd453f4795a87d1da07d7b26a1197393cf1ae
    paths:
      - atf-governance/bridge/src/main/java/com/atf/governance/bridge/DirectoryCohesion.java
      - atf-governance/bridge/src/main/java/com/atf/governance/bridge/MarkdownLinkAudit.java
      - atf-governance/src/index.ts
```

## Ruta Shop si lizibilitatea dovezii

```yaml
testChanges:
  - id: SHOP-REPORT-PARITY-EN
    status: VERIFIED
    evidenceSha256: 1e2404d2322f3a6c1b89279569c7a0489a42054f9696f5a6f5833719ee27a8d5
    base: 3c7fe2babeb43b4773d0dfbb8c8e93385a9d8937
    expires: 2027-01-03
    reason: Preserve the selected product route and make retained Shop checkpoints independently readable.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    paths:
      - atf-shop/src/account.ts
      - atf-shop/src/catalog.ts
      - atf-shop/src/evidence.ts
      - atf-shop/src/index.ts
  - id: SHOP-REPORT-PARITY-RO
    status: VERIFIED
    evidenceSha256: 600e43bfee1c2c28dc23b37fb6a9b79e84af945325bdfc54ee4f1480e0e15c12
    base: 2faa1978a720e7f9b009b560540dde8f0f09fa3c
    expires: 2027-01-03
    reason: Verifica ruta produsului selectat si face validarile Shop pastrate lizibile pentru audit.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    paths:
      - atf-shop/src/account.ts
      - atf-shop/src/catalog.ts
      - atf-shop/src/evidence.ts
      - atf-shop/src/index.ts
```

<a id="report-finalization-outcome-en"></a>
<a id="report-finalization-outcome-ro"></a>
## REPORT-FINALIZATION-OUTCOME

```yaml
testChanges:
  - id: REPORT-FINALIZATION-OUTCOME-EN
    status: VERIFIED
    evidenceSha256: d61a589b096a1ca438612467fc00bbdb5d9b9689a7901dfc8182668caed20a1b
    base: aa24b40a5cc7582db0e69bb44d3e18e418286c9f
    expires: 2027-01-03
    reason: Verify an independent report deadline and prevent a failed finalization from being accepted on close.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    paths:
      - atf-core/src/configuration.ts
      - atf-reporting/bridge/src/main/java/com/atf/reporting/bridge/ReportRun.java
      - atf-reporting/src/transport.ts
      - atf-reporting/test/publication.test.ts
      - atf-reporting/test/transport.test.ts
  - id: REPORT-FINALIZATION-OUTCOME-RO
    status: VERIFIED
    evidenceSha256: 177006079d25eb56d2b065d91d4b630061ef6539464ad22ca0a70516f4a5caf2
    base: d156e75809262d4b8a70b0592e96f6dadb6a3212
    expires: 2027-01-03
    reason: Verifica termenul separat de raportare si pastreaza esecul finalizarii la inchidere.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    paths:
      - atf-core/src/configuration.ts
      - atf-reporting/bridge/src/main/java/com/atf/reporting/bridge/ReportRun.java
      - atf-reporting/src/transport.ts
      - atf-reporting/test/publication.test.ts
      - atf-reporting/test/transport.test.ts
```

<a id="reporting-bridge-publication"></a>
## Publicația pentru puntea Reporting

<details>
<summary><strong>Controalele verificate ale punții</strong></summary>

```yaml
testChanges:
  - id: TS-REPORTING-J35-EN
    status: VERIFIED
    evidenceSha256: 075dc6ff43dad1a8c131ad15029ef2382415caec8003d54cdb68a7b1aaa92817
    base: bdb67bda142d5de682fa0999d1f3636cf5df6d00
    expires: 2026-12-30
    reason: Bind the TypeScript launcher and Maven bridge to the reviewed Reporting publication.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    paths:
      - atf-reporting/bridge/pom.xml
      - atf-reporting/src/transport.ts
      - scripts/build-bridges.mjs
  - id: TS-REPORTING-J35-RO
    status: VERIFIED
    evidenceSha256: 9409dc1b2f2420be5490a2dc3e212328d8beea98a43583d83cde96db685af849
    base: d2b720bebf1c037bf0dae3c95217bb788fa74987
    expires: 2026-12-30
    reason: Bind the TypeScript launcher and Maven bridge to the reviewed Reporting publication.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    paths:
      - atf-reporting/bridge/pom.xml
      - atf-reporting/src/transport.ts
      - scripts/build-bridges.mjs
```

</details>

## TS-SHOP-PARITY-RO

```yaml
testChanges:
  - id: TS-SHOP-PARITY-EN
    status: VERIFIED
    evidenceSha256: 89cf9629066900eaf5400021552ce8778cc0396abcdd865648b59826b00e6f6f
    base: 38ed373a32ec536c51f701014f1a0c26a653f18b
    expires: 2027-01-08
    reason: Apply the approved Shop contract repair and run the existing native gate for its exact protected paths.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    paths:
      - atf-shop-contracts/test/contracts.test.ts
      - atf-shop-contracts/test/shop-acceptance.json
      - atf-shop/src/settings.ts
  - id: TS-SHOP-PARITY-RO
    status: VERIFIED
    evidenceSha256: 9db924997a53da52cd73748b39ab511b79fa94adb7f5a537d847b4cbfa8af929
    base: a6748a18099c25580965c5a13c347587c587a5f6
    expires: 2027-01-08
    reason: Aplică remedierea aprobată a contractului Shop și verifică prin poarta nativă căile protejate declarate.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    paths:
      - atf-shop-contracts/test/contracts.test.ts
      - atf-shop-contracts/test/shop-acceptance.json
      - atf-shop/src/settings.ts
```

## TS-SHOP-COMPONENTS-RO

```yaml
testChanges:
  - id: TS-SHOP-COMPONENTS-EN
    status: VERIFIED
    evidenceSha256: 9f862fd1631b0ffcf7e31f73ee1230489dab5b844f2340fd23c9e85665ab1b67
    base: 7a0458f88c0b68b880f31de744ff4aba916454c5
    expires: 2027-01-08
    reason: Apply the requested Shop change and verify its exact protected paths with the native selection.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    paths:
      - atf-shop/src/catalog.ts
      - atf-shop/test/scenario-contract.test.ts
  - id: TS-SHOP-COMPONENTS-RO
    status: VERIFIED
    evidenceSha256: 79c5f3b3f9e8418bf3837352b80cb42acbac15f23aa674376a9efaecf932ed58
    base: 2c178fb04929e56a3089a63e45dd1c499fcfc14a
    expires: 2027-01-08
    reason: Aplică schimbarea Shop cerută și verifică exact căile protejate în selecția nativă.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    paths:
      - atf-shop/src/catalog.ts
      - atf-shop/test/scenario-contract.test.ts
```

## TS-EXTENT-AUDIT-RO

```yaml
testChanges:
  - id: TS-EXTENT-AUDIT-EN
    status: VERIFIED
    evidenceSha256: 45432b10ca32b140209da5004c38899640feec43a1f49d28ed6a9bd1a690003a
    base: 2ec43be975f2280a7f21d36164ec7e21c679d575
    expires: 2027-01-08
    reason: Distinguish an interrupted Extent verifier from the original native verdict.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    paths:
      - atf-reporting/src/transport.ts
      - atf-reporting/test/publication.test.ts
  - id: TS-EXTENT-AUDIT-RO
    status: VERIFIED
    evidenceSha256: 400fb7ad9f128796bf5c87b9b55448a675f5f134e926ab3dd1bdec043ba590b7
    base: 5f99db885216a12ba326f5b5a0753d3780aa2cbb
    expires: 2027-01-08
    reason: Distinge întreruperea verificatorului Extent de verdictul testelor deja păstrat.
    proof: 'node --test --test-name-pattern="^accepts reviewed test changes$" scripts/test-change.proof.mjs'
    paths:
      - atf-reporting/src/transport.ts
      - atf-reporting/test/publication.test.ts
```
