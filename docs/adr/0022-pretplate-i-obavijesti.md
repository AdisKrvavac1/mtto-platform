# 0022 — Pretplate na obavijesti (e-mail i RSS)

Status: Prihvaćena (3. 12. 2026.)

## Odluka
- **E-mail s dvostrukom potvrdom:** pretplata postaje aktivna tek klikom na link iz e-maila. Odgovor na prijavu je uvijek isti, pa obrazac ne otkriva ko je pretplaćen. Već aktivna adresa dobija link za postavke, a ne novu pretplatu.
- **Privola:** čuva se tekst i verzija privole, vrijeme i sha256 sažetak IP adrese (ne sama adresa).
- **Teme:** vijesti, javni pozivi, saopćenja (vrste objava).
- **Dnevni pregled:** od 08:00 do 20:00 po lokalnom vremenu, najviše jedan e-mail dnevno po pretplatniku i samo kad ima novih objava izabranih vrsta. Poruke idu kroz postojeći `mail_outbox`, sa zaglavljima `List-Unsubscribe` i `List-Unsubscribe-Post` (odjava jednim klikom, RFC 8058).
- **Token:** jedan nasumični token od 256 bita po pretplati za potvrdu, postavke i odjavu. Odjava na portalu traži klik, da je skeneri linkova u e-mailu ne pokrenu sami.
- **Čuvanje:** nepotvrđeni zahtjevi se brišu nakon 7 dana, odjavljeni nakon 30 dana. Administrator može obrisati pretplatu na zahtjev građanina; u dnevniku ostaje samo skrivena adresa.
- **CMS:** stranica Pretplatnici (modul `pretplate`: Administrator sve, Urednik i Pregled čitanje). Adrese su djelomično skrivene; pretraga samo po tačnoj adresi.
- **RSS 2.0:** `/rss.xml` i `/rss.xml?type=…`, oglašen u `<head>`.

## Otvoreno
- Web push obavijesti: traže VAPID ključeve (upisuje vlasnik projekta) i service worker; sljedeći korak F4-11.
- Slanje zavisi od SMTP-a Ministarstva; do tada poruke čekaju u redu.
