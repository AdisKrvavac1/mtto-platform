# MTTO Digital Platform 2027

Portal i vlastiti CMS za Ministarstvo trgovine, turizma i zaštite okoliša HNK (mtto.gov.ba).
Izvođač: CBD (Adis). Odgovaraj na bosanskom. Korisnik vodi rad sprint po sprint.

## Stack i struktura

- `apps/web`: Next.js 15 (App Router). Javni portal je u `app/(public)`, CMS u `app/admin`.
- `apps/api`: NestJS + Postgres (PostGIS, RLS po tenantu). Migracije su u `apps/api/src/migrations/` (0001–0040) i pokreću se same pri startu.
- `packages/ui` (`@mtto/ui`): dizajn sistem.
  - `src/tokens/tokens.json` je jedini izvor tokena. `npm run tokens -w packages/ui` generiše `tokens.css` i `tokens.ts`.
  - Komponente su u `src/portal.tsx` i `src/cms.tsx`; Storybook i axe testovi idu uz njih.
- Odluke su zapisane u `docs/adr/` (0001–0042, indeks u README). Runbook je u `docs/runbook/` (rezervne kopije, incidenti, popis demo podataka).

## Komande

- Lokalno: `npm run dev:api` i `npm run dev:web` (env u `apps/api/.env`). Produkcijski start: `npm run build && npm start`.
- Testovi API-ja: `npm test -w apps/api` (node --test nad dist). Tipovi web aplikacije: `npx tsc --noEmit -p apps/web`.
- Nakon promjene sheme: `npm run db:types -w apps/api -- --url $DATABASE_URL` (CI provjerava da su tipovi ažurni).
- CI (`.github/workflows/ci.yml`) provjerava migracije dvaput, tokene, axe, Storybook i `npm audit`, i tek nakon toga radi deploy na Render. **Deploy ide samo kroz CI na `main`**, nikad ručno.

## Produkcija

- Render, regija Frankfurt (EU). Podaci ostaju u EU. Adresa: https://mtto-platform.onrender.com
- Web servis `srv-dbvh286k1f9s73chtojg`, Postgres `dpg-dbvh11m7bikc738j84u0-a`, workspace `tea-dbt31ruc6qcc73aje7b0`.
- Build pokreće `npm run build`. `prebuild` kopira MapLibre worker u `apps/web/public/vendor/`, koji je u .gitignore.

## Pravila (obavezno)

- Nikad tajne u kodu. Ključevi (NASA FIRMS, Google i ostali) su samo u Render env. Lozinke, tokene i ključeve korisnik upisuje sam.
- Nikad ne traži niti koristi Untitled UI licencni ključ. Ne diraj `mtto-backup.key`.
- Nema izmišljenih osoba ni fotografija. Demo podaci se označavaju kao demo. Ne preuzimaj fotografije javnih ličnosti.
- Kad nadležnost nije jasna, napiši „provjeriti s Ministarstvom“.
- Prije kreiranja naloga ili promjene postavki pitaj korisnika.
- Jezici su samo bs, hr i en (`lib/i18n.ts`, middleware s prefiksima `/hr` i `/en`; stari `sr`/`sr-cyrl` vraćaju 308).
- Commit poruke piši na bosanskom, kratko i opisno.

## Dizajn

- Figma: https://www.figma.com/design/938QlLK0kCtFD9IVII2u3f (tim Mayven), fajl „MTTO dizajn sistem“. Stranice:
  - **Foundations**: 143 varijable (Primitives s navy skalom; Brand s modovima Portal = plava i CMS = tamnoplava; Dimenzije), 30 text stilova (Inter), 5 sjena, ikone Untitled UI. Code syntax varijabli odgovara CSS varijablama (`--mtto-*`, `--br-*`).
  - **Portal**: Button, Badge, FeaturedIcon, Input, Card, NewsCard, SectionHeader, HeroStat, PageHero.
  - **CMS**: PageTitle, CardHeader, MetricCard, Tab, ćelije tabele, EmptyState, Toast, Avatar.
  - **Referenca (stanje koda)**: snimci 65 stranica (desktop 1440 i mobilni 390), obični slojevi.
- Inventar dizajna iz koda (Sheets): https://claude.ai/artifact/TjHtvUaFr7qmmdSKa2U9ym
- Glavni nalazi inventara: dvije sive palete, 72 boje van tokena, veličine 13/15/28 px van skale, dvije biblioteke ikona (Untitled UI i Material Symbols), SiteHeader i SiteFooter u po 4 verzije.
- **CMS tema (ADR 0040):** Figma „CMS — redizajn (Opcija 1)“ (368:64210). Tokeni `cms` u `tokens.json` → varijable `--cm-*` na `.cms-theme`, atributi `data-tema` (svijetla/tamna), `data-gustina` (kompaktno), `data-akcent` (navy, indigo, cijan, eko, zlatna; zadano indigo). U CMS-u koristi Tailwind `cm-*` boje i `rounded-cm-k/c/o`, nikad hex. Kontrole zaglavlja dolaze kroz `PageTitle` (`CmsTopbarContext`).
- **Portal (Pravac D, Figma 276:64210 „Novi dizajn MTTO — finalni“, komponente na 260:64210 „Pravac D — Dizajn sistem“):** prenesen 1:1 (desktop 1440 i mobilni 390) na svim stranicama i podstranicama 03a–g, 06a, 07a–b, 08a–f i 13 (`/admin/prijava`). Brend portala je navy (`--br-*`), naglasci herzeg-gold i neretva-cyan. Gradivni blokovi su u `components/home/D.tsx`: `Sub` (sekcija podstranice 96/56, naslov 840, dugmad desno / na mobilnom ispod), `Sec` (naslovna 112/56), `Btn`/`BottomActs`/`MobileActs` (mobilno puna širina 40 px od 12/2026), `Stats`, `ServiceCard`, `SectorCard`, `PlaceCard`, `NewsCard`, `NewsRow`, `RegCard`, `RegTable` (D / Red registra), `SelectField`, `Accordion`, `DateItem`, `Bullets`, `NumList`, `SubHead`, `Note`, `GoldCta`, `StatusBanner`; ikone sektora u `Icons.tsx`; `EkoStrip.tsx`, `DocRow.tsx`. Praćenje zraka, vode i upozorenja svuda ide kroz `components/home/EkoCards.tsx` (`AirCard`, `RiverCard`, `WarnCard`, `EkoLegend`, `EkoRow`, zadani `EkoTrio` kao na naslovnoj): naslovna, Zaštita okoliša i Turizam (`EkoStrip`), Kvalitet zraka (po općinama), Eko-rizik (protok). Mobilni bočni razmak portala je 12 px (`px-3`), desktop 80 px. Pristupačnost (F3-02, 7. 12.): fokus na portalu je dvobojni (`.uui-theme :focus-visible` u `app/cms-theme.css`: bijeli prsten + navy obrub, ne gasiti ga s `outline-none`), sivi tekst je `#6b6b6b` (ne `#737373`, pada kontrast na `--br-25`), vodoravne tabele imaju `tabIndex={0} role="region"`, zatvoren mobilni meni je `inert`. Provjera: axe (WCAG 2.2 AA) na 47 javnih stranica, desktop i mobilni; preostaje razmak pinova na karti (izuzetak: tabelarni prikaz uz kartu). U `@mtto/ui/portal`: `PageHero` (mrvice s `short`, pretraga, sekundarna akcija, statistike kao zasebna sekcija), `BlogTag` (tonovi navy, gold, brand, success, warning, red, yellow, cyan, neutral, outline…). Footer koristi `public/mtto-logo-bijeli.svg`. Svjesna odstupanja od Figme: značka „Kartice sektora“ bez fotografije ide iznad naslova (u Figmi prelazi preko teksta), filteri „Javni uvidi“ i „Odluke“ na Vijestima rade pretragom (nema takve vrste objave).
- Obrisani su `components/stitch`, `components/figma`, stari SiteHeader/SiteFooter, `stitch.css`, Material Symbols (ikone: Untitled UI, `lib/msIcon.tsx`) i fontovi osim Inter. Material/Stitch tokeni `--c-*` (`app/tokens.css`), njihove Tailwind boje, tipografija i razmaci uklonjeni su 7. 12. (karta, registri: `--br-*` i sive iz Figme). Aktivne portal komponente su u `components/uui`.

## Stanje (6. 12. 2026.)

- Završeni su sprintovi do Sprinta 10 i Sprint 13 (F4-11 obavijesti s web pushom, F4-12 otvoreni podaci, F4-13 zaštita podataka). Svi CI-jevi su zeleni, a zadnji commit je deployan.
- Katalog modula po instituciji (ADR 0037): `apps/api/src/catalog.ts`, tabela `tenant_features`, stranica `/admin/platforma` samo za administratora platforme (dodjela: env `PLATFORM_ADMIN_EMAILS` na Renderu, primjenjuje se pri pokretanju; nepostojeći nalog se otvara kao ADMIN u MTTO s linkom za aktivaciju; ili `npm run platform-admin -w apps/api -- grant <email>`; oduzimanje samo skriptom `revoke`; traži MFA). Nova admin ruta resornog modula unutar zajedničkog prava dobija `@Feature('<modul>')`; javne rute modula također.
- „U izradi“ (ADR 0039): prekidač po instituciji u `/admin/platforma`; dok je uključen, portal i CMS (i API) vidi samo administrator platforme, ostali dobijaju „U izradi“ / 503 MAINTENANCE. `/api/health` uvijek radi.
- Demo institucije se mogu obrisati u `/admin/platforma` (podaci se brišu, dnevnik ostaje; MTTO i stvarne institucije samo deaktivacija).
- Pilot resornog modula za drugo ministarstvo: red vožnje (ADR 0038, modul `promet`, `apps/api/src/transport.ts`, `/red-voznje`, `/admin/red-voznje`). Zadano isključen; demo institucija ga dobija skriptom `platform-admin demo`.
- Izgled portala (naslovna, zaglavlje, footer) uređuje se u CMS-u (Postavke → Izgled portala, `/admin/postavke?tab=portal`; stari `/admin/izgled-portala` preusmjerava; tabela site_blocks). Builder pokriva svaki element naslovne po Figmi (shema u `lib/siteSchema.ts`): hero (Figma 448:88431 / 448:89358: slider fotografija preko cijele širine, `components/home/HeroFull.tsx`, boja i prozirnost preklopa, tekstovi desktop/mobilni, 2 dugmeta; stara kartica pretrage u heroju je uklonjena), dugmad svih sekcija (`moreLabel/Href` + `secondaryLabel/Href`, prazno = bez dugmeta), fotografija ili tekstura i ikona kartica sektora (apstraktne teksture `public/portal/sektor-*.svg` u stilu „Tekstura — izohipse krša“, generator `/home/claude/gen/tex.py` nije u repou; rezerva po ikoni), naslovi i linkovi eko kartica, žuti banner Status predmeta (`eko.status`), kartice područja s oznakom, redovi kontakta (`gis.rows`, ikona + link) i prikaz karte. „Destinacije“ se ne nude u builderu. Mega meni: lijevi stupac `links` + do 4 stavke po grupi (`MEGA_MAX`), bez brzih kartica; zadane vrijednosti su u `apps/web/lib/siteBlocks.ts`.
- Incidenti (F3-05, ADR 0041, runbook `docs/runbook/incidenti.md`): evidencija u CMS-u `/admin/incidenti` (modul `zastita`, rok 72 h za Agenciju po čl. 35 ZZLP BiH, nacrt obavještenja), javna prijava `/sigurnost` i `/.well-known/security.txt` (`SECURITY_CONTACT` na Renderu kad Ministarstvo otvori adresu), hitne mjere `npm run incident -w apps/api -- stanje|zakljucaj|otkljucaj|odjavi-sve|u-izradi`.
- WAF (F4-15, ADR 0042): `apps/web/lib/waf.ts` u `middleware.ts` (matcher sve osim `_next/static|_next/image`, jezički prefiksi samo na stranicama portala): skenerske putanje, napadi u adresi, ograničenje po IP-u (300 stranica / 1500 zahtjeva u minuti), privremena blokada. Env `WAF_MODE` (block/log/off; `log` za pentest), `WAF_BLOCK_IPS`, `WAF_ALLOW_IPS`, `WAF_PAGE_LIMIT`, `WAF_TOTAL_LIMIT`. Testovi: `npm test -w apps/web`. Mrežni DDoS: Renderov Cloudflare; vlastiti Cloudflare tek nakon prelaska domene.
- API rute nemaju prefiks (`/subscriptions`); web ih poslužuje pod `/api/…`. Lokalno: ALTCHA_ENABLED=false za testiranje obrazaca curl-om.
- F2-09 Umami je blokiran dok platforma ne prođe tehnički prijem (bez dodatnih troškova). Poslije ide na Render Frankfurt.
- Pitanja za Ministarstvo: Google Doc „MTTO platforma: pitanja i podaci za Ministarstvo“ (https://docs.google.com/document/d/1r_1W_coMNDO34A_7UWkLh81ktdNMLNXBZ-CdcEZjAAM). Oznake A1–F4 i G1–G10 ostaju iste; odgovorena pitanja se premještaju u „Riješena pitanja“, nova idu u odgovarajuću cjelinu. Ažurirati uz svaki sprint.
- Render planovi: web 0.5c-512mb (Starter), baza 0.1c-256mb, 1 GB. Prije puštanja u rad preporuka Standard (1 CPU / 2 GB) i baza Basic 1 GB; plan mijenja Adis.
- Praćenje zadataka: Claude Docs workbook (sheet „Zadaci“, kolone F Status, G Odgovoran, H Rok, I Završeno, J Napomena, K Sprint). Tamo je i sve što još treba pitati Ministarstvo.

## Sljedeće (dogovoreni redoslijed)

0. Redizajn portala po Figmi 276:64210 (1:1, desktop i mobilni) i CMS-a po Figmi 368:64210 je gotov. Ako su tekstovi naslovne/menija ranije snimljeni u CMS-u (site_blocks), oni imaju prednost nad novim zadanim vrijednostima.
1. Temelji: CodeQL, SBOM, Dependabot i greške iz preglednika su gotovi (ADR 0021). Sentry radi (EU, projekat mtto-platform, SENTRY_DSN na Renderu). UptimeRobot prati naslovnu i /api/health (API i baza) svakih 5 min, obavijesti idu Adisu. Staging odgođen (trošak).
2. Zajedničko: gotovo (ADR 0022–0025). Web push radi (VAPID ključevi na Renderu).
3. Turizam: F4-01 gotovo (ADR 0026). Ostaje F4-02 (čeka P0-14).
4. Trgovina: gotovo (ADR 0027). Čeka Ministarstvo: propisi uz pitanja samoprocjene, ko unosi cijene i sastav korpe.
5. Okoliš: gotovo (ADR 0028). Čeka Ministarstvo: nadležnost i službene granice zaštićenih područja, rokovi konsultacija.
6. Inspekcija: F4-09 i F4-10 gotovo (ADR 0029). Keycloak F4-14 odgođen (zaseban servis ~2 GB, kad dođe druga aplikacija ili eID).
7. Prije puštanja u rad: F3-01 migracija, F3-02 WCAG, F3-06 uklanjanje demo podataka (popis u `docs/runbook/demo-podaci.md`; ne brisati dok ministar ne pregleda platformu), obuka, pentest, domena. F3-05 incidenti i F4-15 WAF gotovi 7. 12. (incidenti čekaju uloge i kontakte od Ministarstva; Cloudflare nakon domene). CSP je obavezan od 4. 12. (kršenja se i dalje javljaju na /api/csp-report).

Otvorena pitanja za Ministarstvo: potvrda životnih situacija, stvarni budžet i javne nabavke, službenik za informisanje (ZOSPI), indeks-registar, te P0-12 i P0-15.
