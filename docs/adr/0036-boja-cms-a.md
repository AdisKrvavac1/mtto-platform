# 0036 — Primarna boja CMS-a: tamnoplava portala

Status: Prihvaćena (3. 12. 2026.). Akcentne boje zamijenio ADR 0040.

## Kontekst
CMS je koristio ljubičastu skalu Untitled UI, koja se ne veže za boje portala ni Ministarstva. Probno su ponuđene četiri boje glavnih dugmadi (tamnoplava, plava, zelena, ljubičasta). Izabrana je tamnoplava portala.

## Odluka
- Brand skala CMS-a (`--br-25` … `--br-950`) je nova skala `navy` u `tokens.json`, izvedena iz `institution.deep` (#062343). Glavno dugme: #062343, hover #0b3a6b; linkovi i aktivni tabovi `--br-700` (#062343). Kontrast s bijelim tekstom 15,8:1.
- Korisnik u Postavke → Izgled može izabrati drugu akcentnu boju (plava, zelena, ljubičasta). Klasa `.cms-accent-<ime>` mijenja cijelu skalu, ne samo dugmad. Klase se generišu iz `brand.cmsAccents` u `tokens.json`.
- Ljubičaste hex vrijednosti u CMS-u zamijenjene su varijablama `var(--br-*)`, a `--c-primary*` (Material) čitaju `--br-rgb-*`. Kategorija „Objava“ u kalendaru zadržava svoju ljubičastu, jer je to boja kategorije, a ne brenda.
- Migracija 0035 briše probnu zadanu vrijednost `ljubicasta` iz `users.ui`, pa svi dobijaju novu zadanu.

## Posljedice
- U Figmi (Foundations → Brand) mod CMS treba prebaciti s ljubičaste na tamnoplavu skalu.
- Portal ostaje na plavoj skali (`.uui-theme`).
