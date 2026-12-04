# 0038 — Pilot resornog modula: red vožnje (Ministarstvo prometa i veza)

Status: Prihvaćena (4. 12. 2026.), pilot

## Kontekst
Katalog modula (ADR 0037) treba pokazati kako se resorni modul drugog ministarstva uključuje bez diranja MTTO-a. Izabran je red vožnje javnog prijevoza: podaci su javni i nisu lični, građani ga koriste svaki dan, a modul je jasno resorni (Ministarstvo prometa i veza HNK). Ministarstvo prometa i veza nije potvrdilo zahtjeve; ovo je prijedlog za razgovor.

## Odluka
- Modul kataloga `promet` (resorni, zadano isključen, traži `registri`). Prava preko modula prava `registri`; rute označene s `@Feature('promet')`.
- Tabela `transport_lines` (migracija 0037, RLS): broj, naziv, prijevoznik, vrsta (gradski, prigradski, međugradski), stanice s minutama od polaska, polasci s prve stanice s vrstom dana (R radni, S subota, N nedjelja i praznik), važenje od–do, napomena, objavljena, demo.
- Javno: `/red-voznje` s pretragom od stanice do stanice za dan (GET obrazac, radi bez JavaScripta), tabela polazaka i sve linije. API: `/transport/lines`, `/transport/stops`, `/transport/search`.
- CMS: `/admin/red-voznje`; stanice i polasci se unose po redu (može se zalijepiti iz Excela).
- Demo: `platform-admin demo` uključuje modul za demo instituciju i dodaje 2 linije označene kao DEMO, s izmišljenim prijevoznikom. MTTO ga nema.

## Ograničenja i otvorena pitanja (provjeriti s Ministarstvom prometa i veza)
- Praznici se računaju kao radni dan dok ne dobijemo kalendar praznika i pravilo (vožnja kao nedjeljom?).
- Povratni smjer je posebna linija; presjedanja se ne računaju.
- Izvor podataka: ko unosi redove vožnje (ministarstvo ili prijevoznici), da li postoji registar linija ili GTFS za uvoz.
- Karta linija (stanice s koordinatama) i obavještenja o izmjenama su sljedeći korak ako ministarstvo potvrdi.
