# 0040 — Tema CMS-a: svijetla/tamna, gustina i pet akcenata

Status: Prihvaćena (6. 12. 2026.). Zamjenjuje dio ADR 0036 o akcentnim bojama.

## Kontekst
Figma „CMS — redizajn (Opcija 1)“ (stranica 368:64210) uvodi tri kolekcije varijabli: „CMS · Tema“ (Svijetla/Tamna), „CMS · Dimenzije“ (Udobno/Kompaktno) i „D · Brend akcent“ (Navy, Indigo, Cijan, Eko, Zlatna). CMS je dotad imao oko 1.200 hex boja u klasama i nije mogao imati tamnu temu.

## Odluka
- `tokens.json` dobija sekciju `cms`: `tema` (parovi svijetla/tamna; `@N` znači korak N akcentne skale), `gustina` (radijusi, razmaci, visina kontrola, padding reda) i `akcenti`. Zadani akcent je **Indigo** (kao Opcija 1).
- `build-tokens.mjs` generiše varijable `--cm-*` na `.cms-theme` i selektore `[data-tema="tamna"]`, `[data-gustina="kompaktno"]`, `[data-akcent="…"]`. `--br-*` u CMS-u je alias `--akcent-*`.
- Tailwind ima grupu boja `cm-*` (pozadine, tekst, obrubi, brend, statusi) i radijuse `rounded-cm-k/c/o`. Hex klase u CMS-u zamijenjene su tokenima.
- Korisnik bira temu (svijetla, tamna, sistem), akcent i gustinu u Postavke → Izgled; promjena se vidi odmah. Stare vrijednosti (tamnoplava, plava, zelena, ljubičasta) API preslikava na nove.
- Novi okvir CMS-a: uokvirena aplikacija, bočni meni 248 px, kontrole (pretraga ⌘K, obavještenja, korisnik) u zaglavlju stranice preko `CmsTopbarContext`. Kontrolna ploča po Figmi 375:65448.
- Obrisano: `components/stitch`, `components/figma`, stari `SiteHeader`/`SiteFooter`, `app/stitch.css`, `.prose-mtto`, `.prose-figma`, Material Symbols (ikone su Untitled UI preko `lib/msIcon.tsx`), fontovi Public Sans, Space Grotesk i Roboto. Jedini font je Inter.

## Posljedice
- Ekrani CMS-a se redom prilagođavaju Figmi (faza 2), ali boje i tamna tema već rade svuda.
- `app/tokens.css` (Material `--c-*`) još koriste neke portal stranice; briše se kad se portal unificira.
