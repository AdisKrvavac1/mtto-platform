# Arhitektonske odluke (ADR)

Svaka važna tehnička odluka zapisuje se kao kratak dokument: kontekst, odluka, posljedice.
Odluka se ne briše; kad se promijeni, piše se nova koja zamjenjuje staru.

| Broj | Odluka | Status |
| --- | --- | --- |
| [0001](0001-modularni-monolit.md) | Modularni monolit: Next.js + NestJS + PostgreSQL | Prihvaćena |
| [0002](0002-verzionisane-migracije.md) | Verzionisane migracije baze | Prihvaćena |
| [0003](0003-dvofaktorska-prijava.md) | Dvofaktorska prijava (TOTP) za CMS | Prihvaćena |
| [0004](0004-kysely-i-postgis.md) | Kysely za upite i PostGIS za prostorne podatke | Prihvaćena |
| [0005](0005-nadzor-i-logovi.md) | Nadzor grešaka i dostupnosti | Prihvaćena |
| [0006](0006-osnova-cms-a.md) | Osnova CMS-a: vlastiti CMS ili Payload | Prihvaćena |
| [0007](0007-sesije-i-sigurnosna-zaglavlja.md) | Sesije u httpOnly kolačiću, CSP, ograničenje zahtjeva | Prihvaćena |
| [0008](0008-skladiste-datoteka-i-rezervne-kopije.md) | S3 skladište datoteka i šifrirane kopije | Prihvaćena |
| [0009](0009-uloge-i-dnevnik-aktivnosti.md) | Uloge po modulu i dnevnik aktivnosti | Prihvaćena |
| [0010](0010-dizajn-sistem-kao-paket.md) | Dizajn sistem kao paket @mtto/ui (tokeni, Storybook, axe) | Prihvaćena |
| [0011](0011-vise-institucija-rls.md) | Više institucija: tenantId i Row-Level Security | Prihvaćena |
| [0012](0012-urednicki-tok-objava.md) | Urednički tok objava, verzije, automatsko povlačenje | Prihvaćena |
| [0013](0013-editor-blokovi-i-pregled.md) | Editor s blokovima (Tiptap) i link za pregled | Prihvaćena |
| [0014](0014-dokumentacijski-centar.md) | Dokumentacijski centar: metapodaci, verzije, rokovi čuvanja | Prihvaćena |
| [0015](0015-sektori-urednicki-proces.md) | Urednički proces po sektorima | Prihvaćena |
| [0016](0016-registry-builder.md) | Registry builder: javni registri iz CMS-a | Prihvaćena |
| [0017](0017-obrasci-i-predmeti.md) | Elektronski obrasci i predmeti (e-pisarnica) | Prihvaćena |
| [0018](0018-sprint8-trgovina-inspekcija.md) | Trgovina, inspekcija i turističke informacije | Prihvaćena |
| [0019](0019-sprint9-okolis-pozivi-karte.md) | Vanjski izvori, kvalitet zraka, javni pozivi, MapLibre karte | Prihvaćena |
| [0020](0020-sprint10-portal.md) | Pretraga, životne situacije, transparentnost, jezici | Prihvaćena |
| [0021](0021-temelji-sast-sbom-greske.md) | Temelji: CodeQL, SBOM, Dependabot, greške iz preglednika | Prihvaćena |
| [0022](0022-pretplate-i-obavijesti.md) | Pretplate na obavijesti (e-mail i RSS) | Prihvaćena |
| [0023](0023-otvoreni-podaci-i-api.md) | Otvoreni podaci i javni API (DCAT-AP, OpenAPI 3.1) | Prihvaćena |
| [0024](0024-zastita-licnih-podataka.md) | Zaštita ličnih podataka: pravila čuvanja, zahtjevi, privole | Prihvaćena |
| [0025](0025-web-push.md) | Web push obavijesti u pregledniku | Prihvaćena |
| [0026](0026-kategorizacija.md) | Tok kategorizacije smještajnog objekta | Prihvaćena |
| [0027](0027-trgovina.md) | Trgovina: samoprocjena, praćenje cijena i vodič | Prihvaćena |
| [0028](0028-okolis.md) | Okoliš: dozvole, javne konsultacije i zaštićena područja | Prihvaćena |
| [0029](0029-inspekcija.md) | Inspekcija: javne kontrolne liste i zbirni rezultati nadzora | Prihvaćena |
| [0030](0030-cms-faza-2.md) | CMS: preostale stavke Faze 2 usklađene s portalom | Prihvaćena |
| [0031](0031-kalendar.md) | Kalendar CMS-a s dijeljenjem među korisnicima | Prihvaćena |
| [0032](0032-postavke-zaposleni.md) | Postavke, zaposleni, radne grupe i interne obavijesti | Prihvaćena |
| [0033](0033-meni-i-moduli.md) | Meni po oblastima, sakrivanje menija, brza pretraga, moduli po korisniku | Prihvaćena |
| [0034](0034-kontrolna-ploca-i-obavjestenja.md) | Kontrolna ploča po ulozi i obavještenja zaposlenima | Prihvaćena |
| [0035](0035-kalendar-ponavljanje-postavke.md) | Ponavljanje i .ics, izgled, prijave, integracije, karta na kontrolnoj ploči | Prihvaćena |
| [0036](0036-boja-cms-a.md) | Primarna boja CMS-a: tamnoplava portala, akcentna boja po izboru korisnika | Prihvaćena |
| [0037](0037-katalog-modula-po-instituciji.md) | Katalog modula po instituciji i administrator platforme | Prihvaćena |
| [0038](0038-pilot-red-voznje.md) | Pilot resornog modula: red vožnje (Ministarstvo prometa i veza) | Prihvaćena (pilot) |
| [0039](0039-u-izradi.md) | Režim „U izradi“ po instituciji | Prihvaćena |
| [0040](0040-tema-cms-a.md) | Tema CMS-a: svijetla/tamna, gustina i pet akcenata | Prihvaćena |
| [0041](0041-incidenti-i-security-txt.md) | Odgovor na incidente, prijava propusta i security.txt | Prihvaćena |
| [0042](0042-waf.md) | WAF i zaštita od DDoS-a: Renderov Cloudflare i aplikacijski WAF u middlewareu | Prihvaćena |
