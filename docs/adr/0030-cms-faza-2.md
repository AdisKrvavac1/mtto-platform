# 0030 — CMS: preostale stavke „Faza 2“ usklađene s portalom

Status: Prihvaćena (3. 12. 2026.)

## Kontekst
U CMS-u su ostale stavke označene kao „Faza 2“ (Multimedija, Resorni odjeli, isticanje i obavijesti u uređivaču objave, mjerenja uz okolišnu dozvolu), a portal je za iste sadržaje imao statične podatke ili prazna mjesta (O nama, foto album Hutovo blato).

## Odluka
- **Resorni odjeli** (`/admin/resorni-odjeli`, modul portal): sektor dobija javni profil (naziv, opis, djelokrug, rukovodilac, kontakt, kancelarija, prikaz na portalu). Stranica O nama čita `GET /sectors`; statični popis ostaje samo kao rezerva ako API nije dostupan. Oznaku „podaci provjereni“ postavlja samo administrator, nakon provjere s organizacionom šemom (provjeriti s Ministarstvom).
- **Multimedija** (`/admin/multimedija`, modul mediji): foto albumi (`media_albums`) s grupnim učitavanjem (do 20 × 8 MB, format po sadržaju datoteke). Svaka fotografija ima opis za čitače ekrana, autora i licencu; album se ne može objaviti dok neka fotografija nema opis (najmanje 5 znakova) ili autora. Portal: `/foto-albumi` i `/foto-albumi/[slug]`. Dok Ministarstvo ne učita album, Hutovo blato prikazuje postojeću naslovnu fotografiju bez praznih mjesta.
- **Objave:** „Zakači na vrh do“ (`pinnedUntil`) i „Pošalji pretplatnicima“ (`notify`). Naslovna i prva stranica vijesti traže `pinned=1`; e-mail i web push šalju samo objave s `notify`. Kontrola „Zaštićeno“ je uklonjena jer nema zahtjeva za takvim objavama.
- **Okolišne dozvole:** uz dokument se bira vrsta (rješenje, mjerenje, zapisnik, ostalo) umjesto posebnog modula za mjerenja.

## Posljedice
Migracija 0029. Na javnom portalu još postoje oznake „Faza 2“ za funkcije koje ovise o podacima Ministarstva (vodiči, GPX, kalendar sajmova, operateri otpada); one se rješavaju kad podaci stignu.
