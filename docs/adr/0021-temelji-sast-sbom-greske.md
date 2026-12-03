# 0021 — Temelji: SAST, SBOM, Dependabot i greške iz preglednika

Status: Prihvaćena (3. 12. 2026.)

## Kontekst
Prije tehničkog prijema i puštanja u rad platforma treba stalnu provjeru sigurnosti koda, popis zavisnosti (SBOM) i uvid u greške koje korisnici vide u pregledniku. Dogovor je da do tehničkog prijema nema novih troškova.

## Odluka
- **SAST:** GitHub CodeQL (`.github/workflows/codeql.yml`), skup upita `security-extended`, na svaki push na `main`, svaki PR i sedmično. Repozitorij je javni, pa je besplatan. Nalazi su u GitHub → Security → Code scanning.
- **SBOM:** CI pravi CycloneDX JSON za produkcijske zavisnosti (`sbom.cdx.json`) i čuva ga kao artefakt 90 dana. Uz `npm audit` to je osnova za izvještaj o komponentama na tehničkom prijemu.
- **Dependabot:** sedmični PR-ovi za npm (manje i patch verzije grupisane) i mjesečni za GitHub Actions. Svaki PR prolazi isti CI.
- **Greške iz preglednika:** `error.tsx` za portal i CMS i `global-error.tsx` šalju poruku, digest, putanju bez upita i skraćeni stek na `POST /api/client-errors` (10 zahtjeva u minuti po IP-u). API ih upisuje u log kao JSON, a u Sentry samo ako je postavljen `SENTRY_DSN`. Korisnik vidi stranicu s ponovnim pokušajem i oznakom greške.

## Otvoreno
- Sentry nalog (EU region) i `SENTRY_DSN` na Renderu: otvara i upisuje vlasnik projekta.
- Vanjski uptime monitor nad `/api/health`: zahtijeva nalog kod dobavljača; health check na Renderu već postoji.
- Staging okruženje: dodatni trošak na Renderu, odluka vlasnika projekta.
