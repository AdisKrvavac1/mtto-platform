# 0025 — Web push obavijesti u pregledniku

Status: Prihvaćena (3. 12. 2026.)

## Odluka
- Standardni Web Push (VAPID), biblioteka `web-push`, bez Firebase naloga i bez troška. Uključeno samo kad su na Renderu postavljeni `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` i `VAPID_SUBJECT` (`mailto:…`); bez njih portal dugme ne prikazuje. Ključeve generiše vlasnik projekta (`npx web-push generate-vapid-keys`) i upisuje ih sam.
- Čuva se samo adresa push servisa preglednika i ključevi za šifriranje poruke (`push_subscriptions`), bez imena i e-maila. Prijava prima samo adrese poznatih push servisa (Google, Mozilla, Apple, Microsoft), da server ne šalje zahtjeve na proizvoljne adrese.
- Slanje svakih 5 minuta, od 07:00 do 21:00, jedna obavijest po pretplati za sve objave od zadnjeg slanja. 404/410 od push servisa ili 5 uzastopnih grešaka brišu pretplatu; neaktivne 13 mjeseci briše pravilo čuvanja (ADR 0024).
- `public/sw.js` služi samo za obavijesti (ne kešira stranice); klik otvara objavu na portalu. Manifest omogućava dodavanje na početni ekran, što je na iPhoneu uslov za obavijesti.
