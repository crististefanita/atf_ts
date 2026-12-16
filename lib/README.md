# Biblioteci publicate

## Reutilizează publicația originală

Punțile Maven selectează perechile publicate pentru Windows și Unix. [Proveniența pachetului](library-provenance.json) identifică versiunea Reporting.

Sursele originale ale punții Java sunt reutilizate din consumatorul C#. Node le integrează printr-un proces local, fără un serviciu de aplicație separat.

## Pachetul Reporting adoptat

[JAR-ul](atf-reporting-1.0.0-j35.jar) și [POM-ul](atf-reporting-1.0.0-j35.pom) se distribuie împreună. [Calificarea producătorului](https://github.com/crististefanita/atf_j0/blob/main/release/reporting/1.0.0-j35/README.md) le leagă de sursă și de testele native.

Launcherul TypeScript și puntea Java verifică coordonata selectată și JAR-ul încărcat. [Puntea și verificarea raportului](../atf-reporting/README.md)

## Referințe

- [Amprentele sursei Reporting](library-provenance.json)
- [Biblioteca de guvernanță](README.Governance.md)
