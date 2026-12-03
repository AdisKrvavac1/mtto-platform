# 0023 — Otvoreni podaci i javni API (DCAT-AP, OpenAPI 3.1)

Status: Prihvaćena (3. 12. 2026.)

## Odluka
- **Katalog:** `GET /api/open-data/catalog` vraća DCAT-AP 3 katalog u JSON-LD obliku: stalni skupovi (objave, dokumenti, javni pozivi, kvalitet zraka, eko-rizik) i svaki javni registar iz CMS-a, s CSV/JSON/RSS distribucijama i EU oznakama formata. Novi javni registar se pojavljuje u katalogu bez programiranja.
- **API:** `GET /api/openapi.json` je OpenAPI 3.1 opis javnih ruta, samo za čitanje i bez prijave. Test u CI-ju provjerava da specifikacija ne sadrži admin rute ni rute koje mijenjaju podatke.
- **Portal:** stranica `/otvoreni-podaci` prikazuje katalog i listu ruta iz specifikacije (bez Swagger UI-ja, da CSP ostane strog). Link je u podnožju.
- **Demo podaci:** skupovi s demo zapisima nose oznaku „demo podaci“ u nazivu i opisu.

## Otvoreno
- Licenca za ponovnu upotrebu (npr. CC BY 4.0): odluka Ministarstva. Dok je nema, katalog licencu ne navodi, a portal traži navođenje izvora.
- Prijava kataloga na evropski portal podataka (data.europa.eu) nakon odluke o licenci.
