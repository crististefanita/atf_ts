# atf-reporting

## Pe scurt

Clientul tipizat pe linii JSON pornește puntea Java și verifică suma JAR-ului activ. Biblioteca publicată Reporting deține formatul Extent HTML.

## Limita operațională

Adaptorul publică valori observate, rezultate explicite și capturi eligibile. Comparațiile eșuate rămân eșuate dacă apare și o problemă de raportare.

Termenul cererii începe la intrarea în coadă. O cerere expirată în coadă este eliminată. Expirarea unei cereri active închide arborele de procese al punții.

## Consultă implementarea

- [Sursa modulului](src/index.ts)
- [Termenul și procesele punții](src/transport.ts)
- [Ghidul proiectului](../docs/Reporting.md)
