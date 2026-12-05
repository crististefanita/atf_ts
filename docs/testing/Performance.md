# Bugete de execuție

## Măsoară operația pe care o deții

Bugetul observației UI și limita cererii HTTP sunt independente. Capturează durata pasului real și compară motoarele pe aceeași selecție.

O citire expirată poate continua după încheierea observației. Invocarea eliberează browserul doar când operația rămasă se termină.

## Referințe

- [Configurarea timpilor](../architecture/Configuration.md)
- [Retragerea citirii](../../atf-ui/src/actions.ts)
