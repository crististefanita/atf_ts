# Published libraries

## Reuse the original publication

The project pins Reporting j31, Governance Kit g19 and lexical Core c6 to verified publications. The Windows and Unix build use the included Maven bridge definitions.

The original Java bridge sources are reused from the C# consumer. Node integrates them through a local process with no separate application service.

## Reporting package adopted here

[JAR](atf-reporting-1.0.0-j34.jar) and [POM](atf-reporting-1.0.0-j34.pom) ship together. The [producer qualification](https://github.com/crististefanita/atf_j0/blob/main/release/reporting/1.0.0-j34/README.md) binds the pair to source and native tests.

The project build selects this version. See the [consumer verification](../artifacts/reporting-j34/README.md).

## References

- [Reporting source pins](library-provenance.json)
- [Governance library](README.Governance.md)
