# 0035 — Ponavljajući događaji i .ics, izgled, prijave, integracije i karta na kontrolnoj ploči

Status: Prihvaćena (3. 12. 2026.)

## Odluka
- **Kalendar**: ponavljanje (svaki dan, radnim danima, svake sedmice, svakog mjeseca) s neobaveznim krajem (migracija 0034). Pojave se računaju na serveru po lokalnom vremenu Sarajeva, pa sastanak u 09:00 ostaje u 09:00 i nakon promjene ljetnog vremena; mjesečno ponavljanje preskače mjesece bez tog dana. Uređuje se cijela serija. Izvoz u .ics (RFC 5545, s RRULE) za jedan događaj i za sve moje događaje (preuzimanje za Outlook, Google, Apple).
- **Izgled po korisniku** (`users.ui`): zbijene tabele, početna stranica nakon prijave, zadani prikaz kalendara. Tamna tema se ne uvodi dok sve boje CMS-a ne pređu na tokene iz unificiranog dizajn sistema.
- **Lozinka i prijave**: zadnjih 15 prijava (skraćena IP adresa iz dnevnika) i odjava sa svih uređaja (poništava sve sesije, i trenutnu).
- **Integracije** (samo administrator): stanje SMTP-a, web pusha, Sentryja, UptimeRobota, skladišta, šifrovanih kopija, ALTCHA-e, NASA FIRMS-a i Umamija. Bez ključeva i adresa; ključevi su samo u Render env, pa se ne uključuju iz CMS-a.
- **Karta na kontrolnoj ploči**: prijave građana u odabranom periodu i okolišne dozvole koje ističu u 90 dana.
