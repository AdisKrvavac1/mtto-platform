# 0032 — Postavke, evidencija zaposlenih, radne grupe i interne obavijesti

Status: Prihvaćena (3. 12. 2026.)

## Kontekst
Korisnici trebaju jedno mjesto za svoje podatke (po uzoru na Untitled UI Settings). Ministarstvu treba evidencija zaposlenih po sektorima i način da se informacija dostavi sektoru ili radnoj grupi; to rade rukovodioci sektora.

## Odluka
- **Postavke** (`/admin/postavke`): Moji podaci (ime, fotografija, funkcija, telefon, e-mail obavijesti za kalendar i interne obavijesti), Obavijesti, Radne grupe, Zaposleni (administrator i rukovodioci), Lozinka i 2FA (postojeća stranica Sigurnost). E-mail za prijavu mijenja samo administrator.
- **Zaposleni** (`employees`) su evidencija odvojena od naloga u CMS-u; veza s nalogom je službeni e-mail. Unos ručno ili uvozom iz CSV-a i Excela (.xlsx, prvi list; vlastiti čitač bez vanjskog paketa). Pregled uvoza prije upisa; postojeći zaposleni (isti e-mail) se ažuriraju. Administrator iz evidencije može otvoriti nalog s ulogom „Samo pregled“ (link za aktivaciju ide e-mailom).
- **Rukovodilac sektora** je oznaka na korisniku (`users.headOf`), uz postojeću ulogu; dodjeljuje je administrator. Rukovodilac vodi zaposlene svojih sektora, kreira radne grupe i šalje obavijesti svojim sektorima i grupama.
- **Radne grupe**: članovi su zaposleni; koordinator grupe je uređuje i šalje joj obavijesti. Grupa može obuhvatiti više sektora.
- **Interne obavijesti**: sektorima i/ili grupama; idu e-mailom (ako primalac nije isključio) i u CMS zaposlenima s nalogom, s oznakom pročitano. Uz obavijest se može dodati sastanak ili rok u kalendar primalaca i dokument koji postaje interni i vidljiv samo primaocima (`documents.audienceSectors/audienceGroups`).
- Prava: modul `zaposleni` (čitanje za sve uloge; detaljna prava se provjeravaju po ulozi rukovodioca i koordinatora). Sve izmjene idu u dnevnik.

## Posljedice
Lični podaci zaposlenih (ime, službeni e-mail i telefon, funkcija) obrađuju se samo interno; treba ih unijeti u evidenciju obrada ličnih podataka (provjeriti s Ministarstvom, pitanje za službenika za zaštitu podataka).
