# 0037 — Katalog modula po instituciji i administrator platforme

Status: Prihvaćena (4. 12. 2026.), Sprint 14

## Kontekst
Platforma može preuzeti više ministarstava i uprava HNK (dokument „MTTO platforma: modularni sistem i scenariji“, scenarij D). Svaka institucija treba svoje podatke, domenu i izgled, a funkcije bira iz zajedničkog kataloga. Do sada su postojali institucije (`tenants`, RLS, ADR o institucijama) i moduli po korisniku (ADR 0033), ali ne i moduli po instituciji.

## Odluka
- **Katalog** (`apps/api/src/catalog.ts`): modul ima ključ, vrstu (jezgro, zajednički, resorni, konektor), module prava koje pokriva, zavisnosti, opis i zadanu vrijednost. Svaki modul prava (`rbac.ts`) pripada tačno jednom modulu kataloga (test).
- **Tri nivoa**: platforma (koji moduli postoje) → institucija (`tenant_features`) → korisnik (`users.modules`).
- **Zadano za novu instituciju**: jezgro i zajednički moduli uključeni, osim uvoza; resorni moduli i konektori isključeni. MTTO zadržava sve što koristi (migracija 0036).
- **Provjera**: AuthGuard za admin rute (403 `MODULE_OFF`), globalni `FeatureGuard` za javne rute označene s `@Feature` (404). Resorni modul unutar zajedničkog prava (trgovina, zaštićena područja, inspekcija) se označava s `@Feature`. Meni i prava u sučelju skrivaju isključene module.
- **Zavisnosti**: modul se ne može uključiti bez zavisnosti ni isključiti dok ga drugi koristi; modul čija zavisnost nije uključena se ne računa kao uključen.
- **Isključivanje ne briše podatke.** Brisanje institucije ne postoji, samo deaktivacija.
- **Administrator platforme** (`users.platformAdmin`) je odvojen od administratora institucije. Dodjeljuje se na serveru: env varijablom `PLATFORM_ADMIN_EMAILS` u Render env (primjenjuje se pri pokretanju, samo dodjela; e-mail nije u repozitoriju) ili skriptom `npm run platform-admin -w apps/api -- grant <email>`; oduzimanje skriptom `revoke` i uklanjanjem iz varijable, a upravljanje institucijama traži sesiju potvrđenu drugim faktorom. Sve izmjene idu u dnevnik.
- **Institucija u CMS-u** (`/admin/platforma`): naziv, kratki naziv, domene (jedinstvene među institucijama), logo, zadana boja CMS-a, demo oznaka, aktivnost i moduli.
- **Demo institucija** (`tenants.demo`) je u CMS-u označena kao DEMO. Pravi se skriptom (`platform-admin demo`), ne migracijom.
- Boja CMS-a: izbor korisnika → boja institucije (`theme.cmsAccent`) → tamnoplava portala (ADR 0036).
- Konektor NASA FIRMS: kad je isključen, javni sažetak eko-rizika ne prikazuje požare.

## Posljedice
- Novo ministarstvo se uključuje konfiguracijom: institucija, domena (Render + DNS), moduli. Kod se ne mijenja.
- Javni portal: stavke menija, footera i naslovne koje vode na isključen modul nestaju (`apps/web/lib/features.ts`), a stranice modula vraćaju 404 (`layout.tsx` sa `requireFeature`). Logo institucije (`theme.logo`) je u zaglavlju i footeru.
- Server portala prosljeđuje domenu posjetioca API-ju (`X-Forwarded-Host`), pa svaka domena dobija sadržaj svoje institucije; prije toga su serverski pozivi uvijek išli na zadanu instituciju.
- Kad baza ne odgovara, katalog ništa ne sakriva (prava i dalje provjerava RBAC).
- Sljedeće: zadani sadržaj portala (blokovi naslovne, zaglavlja, footera) po instituciji umjesto MTTO teksta; resorni moduli drugih ministarstava; konektori s postavkama po instituciji (`tenant_features.settings`).
