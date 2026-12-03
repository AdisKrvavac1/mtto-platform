# 0034 — Kontrolna ploča po ulozi i obavještenja zaposlenima

Status: Prihvaćena (3. 12. 2026.)

## Odluka
- **Kontrolna ploča** (`GET /admin/overview?days=7|30|90`): metrike za period uz promjenu prema prethodnom periodu (objave, predmeti zaprimljeni i riješeni, dokumenti, prijave građana, pretplatnici, primjedbe u konsultacijama), kretanje po danima (po sedmicama za 90 dana), aktivnost iz dnevnika (administrator sve, ostali svoje izmjene) i narednih 7 dana iz kalendara. Sve samo za module koje korisnik smije vidjeti (uloga i moduli po korisniku).
- **Pokazatelji** (kružni mjerači): predmeti riješeni u roku, izvršenje plana inspekcije za tekuću godinu (iz registara plana i izvještaja nadzora) i pročitanost internih obavijesti (samo primaoci s nalogom).
- **Obavještenja zaposlenima** (`notify.ts`, migracija 0033): jedna funkcija `notifyUser` za sve vrste: kalendar, interne obavijesti, odobrenja objava (urednicima kad objava čeka, autoru kad je vraćena, objavljena ili zakazana), e-pisarnica (dodjela, dopuna podnosioca) i rokovi (jutarnji pregled u 07:00 za predmete kojima rok ističe za 2 dana ili je istekao). Uvijek ide u CMS (zvono u meniju), a e-mail i web push po postavkama korisnika (Postavke → Obavještenja, tabela prekidača).
- **Push zaposlenima**: pretplate su odvojene od pretplata građana (`staff_push_subscriptions`), isti VAPID ključevi i service worker; neispravne pretplate se brišu.
