# Published libraries

## Reuse the original publication

The Maven bridges select the published pairs for Windows and Unix. [Package provenance](library-provenance.json) identifies the Reporting version.

The original Java bridge sources are reused from the C# consumer. Node integrates them through a local process with no separate application service.

## Reporting package adopted here

[JAR](atf-reporting-1.0.0-j35.jar) and [POM](atf-reporting-1.0.0-j35.pom) ship together. The [producer qualification](https://github.com/crististefanita/atf_j0/blob/main/release/reporting/1.0.0-j35/README.md) binds the pair to source and native tests.

The TypeScript launcher and Java bridge verify the selected coordinate and loaded JAR. [Bridge and report checks](../atf-reporting/README.md)

## References

- [Reporting source pins](library-provenance.json)
- [Governance library](README.Governance.md)
