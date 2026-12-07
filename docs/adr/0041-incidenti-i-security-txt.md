# 0041 — Odgovor na incidente, prijava propusta i security.txt

Status: Prihvaćena (7. 12. 2026.)

## Kontekst
Prije puštanja u rad (F3-05) platforma treba plan odgovora na incidente i javni kanal za prijavu propusta. Ministarstvo nema sigurnosnu e-mail adresu ni imenovanog službenika za zaštitu podataka (P0-11), a BiH nema operativni CERT za institucije FBiH. Zakon o zaštiti ličnih podataka BiH (12/25, primjena od 5. 10. 2025.) traži obavještenje Agenciji najkasnije 72 sata od saznanja o povredi (čl. 35) i evidenciju svake povrede (čl. 35 st. 5).

## Odluka
- **Evidencija u CMS-u** (`security_incidents`, migracija 0040, RLS po instituciji), pod modulom `zastita` (samo administrator). Jedna tabela za prijave izvana i interne incidente: kategorija, težina, status, vremenska linija koja se ne briše, povreda ličnih podataka s brojem osoba i zapisa, posljedicama, mjerama, datumima obavještenja ili razlogom zbog kojeg se Agencija ne obavještava. Svaka izmjena ide u dnevnik aktivnosti.
- **Rok od 72 sata** računa se od vremena saznanja. Podsjetnik administratorima ide jednom, 24 sata prije isteka (provjera svakih 15 minuta, advisory lock). CMS pravi nacrt obavještenja Agenciji sa sadržajem iz čl. 35 st. 3; šalje ga Ministarstvo.
- **Javna prijava**: stranica `/sigurnost` (pravila, opseg, obrazac s ALTCHA, 5 zahtjeva u minuti po IP-u). Kontakt nije obavezan; ime i e-mail uz privolu, anonimizacija 12 mjeseci nakon zatvaranja (pravilo čuvanja). Prijava dobija broj `INC-GGGG-NNN` i odmah obavještava sve aktivne administratore (nova vrsta obavještenja `sigurnost`, e-mail i push zadano uključeni).
- **security.txt** po RFC 9116 na `/.well-known/security.txt` (i preusmjerenje sa `/security.txt`), generisan za domenu zahtjeva: Contact je obrazac, a dodatno `SECURITY_CONTACT` sa Rendera kad Ministarstvo otvori adresu; Expires 180 dana unaprijed; Policy `/sigurnost`.
- **Hitne mjere skriptom** `npm run incident -w apps/api`: `stanje`, `zakljucaj`, `otkljucaj`, `odjavi-sve` (povećava `sessionVersion`), `u-izradi`. Radi bez CMS-a; upisuje u dnevnik.
- **Plan**: `docs/runbook/incidenti.md` (uloge, izvori dojava, težine, postupak, rotacija tajni, obavještenja, vježba).

## Posljedice
- Kontakti osoba nisu u repozitoriju; uloge Ministarstva i nadležnosti (policija, CERT, Vlada HNK) ostaju „provjeriti s Ministarstvom“.
- Pravna zaštita istraživača („safe harbor“) nije obećana na stranici dok Ministarstvo to ne odobri.
- Link „Prijava sigurnosnog propusta“ dodaje se u footer, i u footer već sačuvan u CMS-u (kao u 0024).
