# 0033 — Meni CMS-a po oblastima, sakrivanje menija, brza pretraga i moduli po korisniku

Status: Prihvaćena (3. 12. 2026.)

## Odluka
- **Meni po oblastima**: Kontrolna ploča i Kalendar na vrhu; zatim Objave i sadržaj, Registri i resori, Građani, Portal, Administracija. Grupe se sklapaju strelicom; stavke s podmenijem (Dokumenti i propisi) imaju vlastitu strelicu. Stanje se pamti u pregledniku; grupa s otvorenom stranicom je uvijek otvorena. Dole ostaju Javni portal i Postavke (sigurnost naloga je u Postavkama; narandžasta tačka dok 2FA nije uključen).
- **Zakači / automatski sakrij**: na desktopu meni može biti zakačen (280 px) ili sužen na ikone (68 px) koje se šire na prelaz mišem ili fokus tastaturom. Izbor se pamti u pregledniku.
- **Brza pretraga**: ikona uz logotip ili Ctrl/⌘+K otvara prozor s autoispunom: stranice menija odmah, a sadržaj (objave, dokumenti, kalendar, zaposleni, registri, predmeti, javni pozivi) iz `GET /admin/search/quick`, samo iz modula koje korisnik smije vidjeti. Strelice, Enter, Esc.
- **Moduli po korisniku** (`users.modules`, migracija 0032): administrator u Korisnici i dnevnik suzi šta korisnik vidi (npr. samo objave i dokumenti). Prazno = sve što uloga dozvoljava. Suženje važi i na serveru (AuthGuard), ne samo u meniju; ne može dodati ništa što uloga nema. Kontrolna ploča, kalendar i postavke su uvijek dostupni; administratora se ne sužava. Uz sektore korisnika ovo daje „samo objave i dokumenti, samo za turizam“.
