# 0024 — Zaštita ličnih podataka: pravila čuvanja, zahtjevi građana, privole

Status: Prihvaćena (3. 12. 2026.)

## Odluka
- **Pravila čuvanja na jednom mjestu** (`apps/api/src/privacy.ts`, `RULES`): ista lista pokreće automatsko brisanje i prikazuje se građanima (`/zastita-podataka`) i službenicima (CMS → Zaštita podataka). Test u CI-ju provjerava da svako automatsko pravilo ima vremenski uslov i da ne dira predmete, priloge ni dnevnik.
- **Automatski:** nepotvrđene pretplate 7 dana, odjavljene 30 dana, poslana pošta 90 dana, kontakt podnosioca eko-prijave anonimizuje se 12 mjeseci nakon zatvaranja, upiti pretrage 13 mjeseci, isteknuti linkovi za aktivaciju. Prolaz svake noći u 03:00, zapis u `privacy_runs` (bez ličnih podataka); administrator može pokrenuti ručno.
- **Ne briše se automatski:** predmeti e-pisarnice i prilozi (rok po listi kategorija registraturske građe, provjeriti s Ministarstvom) i dnevnik aktivnosti (trajan, nepromjenjiv).
- **Zahtjevi građana:** obrazac „Zahtjev u vezi s ličnim podacima“ (uvid, ispravka, brisanje, ograničenje, prigovor, odjava) kroz e-pisarnicu, rok 30 dana. U CMS-u administrator pronalazi gdje se pojavljuje e-mail adresa (predmeti, prijave, pretplata, pošta); vraćaju se samo reference, a pretraga se bilježi u dnevnik.
- **Privole:** pretplata na obavijesti čuva tekst i verziju privole, vrijeme potvrde i sažetak IP adrese (ADR 0022).
- **Prava:** novi modul `zastita`, samo Administrator.

## Otvoreno (Ministarstvo)
- Imenovanje službenika za zaštitu podataka i kontakt na stranici (P0-11), DPIA za prijave građana.
- Rok odgovora na zahtjev i rokovi čuvanja predmeta po listi kategorija registraturske građe.
