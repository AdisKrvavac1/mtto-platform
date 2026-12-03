# 0027 — Trgovina: samoprocjena, praćenje cijena i vodič

Status: Prihvaćena (3. 12. 2026.)

## Odluka
- **F4-03 kontrolne liste** (`checklists`): cjeline s pitanjima formulisanim tako da „Da“ znači usklađeno, uz propis i link. Trgovac ih prolazi na `/trgovina/samoprocjena`; odgovori ostaju u pregledniku, ne šalju se i ne čuvaju (nema ličnih podataka ni evidencije o trgovcu). Liste se uređuju u CMS-u (Kontrolne liste, pravo `registri`); oznaku „provjereno“ skida samo administrator. Iste liste kasnije koristi inspekcija (F4-09).
- **F4-04 cijene i opskrbljenost**: zapažanja se vode u registru `pracenje-cijena` (registry builder, CSV uvoz, javni registar, izvoz CSV i DCAT katalog bez dodatnog koda). `GET /market/prices` računa po proizvodu prosjek, najnižu i najvišu cijenu zadnjeg praćenja, promjenu u odnosu na prethodno, udio objekata u kojima je proizvod bio dostupan te korpu (zbir prosjeka proizvoda s cijenom u svakom prikazanom praćenju). Demo korpa sa stranice Trgovina je uklonjena; dok nema podataka, prikazuje se prazno stanje.
- **F4-05 vodič** je životna situacija „Otvaram trgovačku radnju“ (uređuje se u CMS-u, „u pripremi“ dok je Ministarstvo ne potvrdi).

## Otvoreno (provjeriti s Ministarstvom)
Tačni propisi i članovi uz pitanja, ko vodi praćenje cijena (inspekcija ili sektor), koji proizvodi ulaze u korpu i koliko često se prati, nadležnost za minimalne tehničke uslove prodajnog objekta.
