# 0028 — Okoliš: dozvole, javne konsultacije i zaštićena područja

Status: Prihvaćena (3. 12. 2026.)

## Odluka
- **F4-06 okolišne dozvole:** postojeći registar dobija izdavaoca (`authority`: Ministarstvo HNK ili Federalno ministarstvo), filter na portalu i nadležno tijelo u dosjeu. Federalne dozvole za postrojenja na području kantona vode se radi preglednosti. Svako jutro u 05:00 važeće dozvole s prošlim rokom prelaze u „Istekla“; dozvole „u obnovi“ ostaju dok referent ne odluči.
- **F4-07 javne konsultacije** (`consultations`, `consultation_comments`): nacrt s dokumentima i rokom; primjedbe se primaju samo u roku (ALTCHA, privola, ograničenje broja zahtjeva). Do objave izvještaja vidi se samo broj primjedbi. Nakon roka referent uz svaku primjedbu upisuje status i obrazloženje (obavezno kad nije prihvaćena); uvredljive primjedbe se skrivaju uz razlog. Izvještaj se objavljuje tek kad svaka vidljiva primjedba ima odgovor; tada se zaključava, ide u CSV i podnosioci s e-mailom dobijaju link. Ime se objavljuje samo uz dozvolu podnosioca, e-mail nikad; e-mail se briše 90 dana nakon izvještaja (pravilo čuvanja, ADR 0024). Konsultacija se može vezati uz okolišnu dozvolu.
- **F4-08 zaštićena područja:** registar `zasticena-podrucja` (registry builder: kategorija, akt, upravljač, plan upravljanja, potvrda Ministarstva) i granice kao GeoJSON u `registry_boundaries`. CMS prima Polygon/MultiPolygon/Feature/FeatureCollection u WGS84, odbija koordinate izvan BiH (najčešće pogrešna projekcija) i traži izvor granice. Javni sloj `/protected-areas.geojson` (poligon ili tačka) koristi interaktivna karta i može se otvoriti u QGIS-u.

## Otvoreno (provjeriti s Ministarstvom)
Nadležnost kantona za okolišne dozvole i zaštićena područja (dio Blidinja je van HNK), akti o proglašenju i službene granice, zakonski rokovi javnih konsultacija po vrsti dokumenta.
