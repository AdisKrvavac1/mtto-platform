# Plan odgovora na sigurnosne incidente (F3-05)

Verzija 1, 7. 12. 2026. Važi za portal, CMS i API platforme (Render, Frankfurt) i za sve institucije na njoj. Odluka: [ADR 0041](../adr/0041-incidenti-i-security-txt.md).

Prvi korak kod svake sumnje je **upis u evidenciju** (CMS → Administracija → Sigurnosni incidenti). Od tog trenutka teče vremenska linija, a kod povrede ličnih podataka i rok od 72 sata.

## 1. Uloge

| Uloga | Ko | Zadatak |
|---|---|---|
| Vođa incidenta | Adis (CBD, izvođač) | Procjena, tehničke mjere, evidencija, odluka o hitnim mjerama |
| Vlasnik sistema | Vlasnik projekta u Ministarstvu (P0-05, nije imenovan: provjeriti s Ministarstvom) | Odluke o isključenju usluge, komunikacija s javnošću, potpis obavještenja |
| Službenik za zaštitu ličnih podataka | Nije imenovan (P0-11: provjeriti s Ministarstvom) | Procjena povrede ličnih podataka, obavještenje Agenciji i osobama |
| Zamjena vođe | Nije određena (provjeriti s Ministarstvom) | Kad Adis nije dostupan duže od 4 sata |

Kontakti uloga (telefon, e-mail) se ne upisuju u repozitorij (javan je). Drže se u upravitelju lozinki vlasnika projekta i u zapečaćenoj kopiji u Ministarstvu, uz privatni ključ rezervnih kopija.

## 2. Odakle dolazi dojava

| Izvor | Šta javlja | Gdje |
|---|---|---|
| Aplikacijski WAF | Blokirani skeneri, napadi u adresi, prekoračenja i privremene blokade IP-a | Render logovi, poruka `WAF` |
| Obrazac `/sigurnost` i `/.well-known/security.txt` | Prijave propusta izvana | Evidencija incidenata + obavještenje svim administratorima |
| UptimeRobot | Portal ili `/api/health` (API, baza) ne odgovara 5 min | E-mail Adisu |
| Sentry (EU) | Greške servera i preglednika | E-mail Adisu |
| `/api/csp-report` | Kršenja CSP-a (ubačena skripta, strani resurs) | Log na Renderu |
| Dnevnik aktivnosti | Prijave, zaključani nalozi, izmjene | CMS → Korisnici i dnevnik; `incident stanje` |
| Eko-rizik izvori | Pad vanjskog izvora podataka (nije sigurnosni incident) | E-mail na `SOURCE_ALERT_TO` |
| Dependabot, CodeQL, `npm audit` | Ranjive zavisnosti i kod | GitHub, CI |
| Zaposleni | Sumnjiv e-mail, izgubljen laptop ili telefon s MFA | Telefonom vođi incidenta |

## 3. Težina

| Težina | Primjer | Reakcija |
|---|---|---|
| Kritično | Podaci građana izloženi, nalog administratora preuzet, portal izmijenjen | Odmah, i noću i vikendom; obavijestiti vlasnika sistema u roku od 1 h |
| Visoko | Iskoristiv propust bez dokaza zloupotrebe, dio sistema nedostupan duže od 1 h | Isti dan |
| Srednje | Propust uz posebne uslove, ranjiva zavisnost bez poznate zloupotrebe | Do 5 radnih dana |
| Nisko | Informativno, bez stvarnog rizika | U redovnom sprintu |

## 4. Postupak

1. **Upis i procjena** (do 1 h): upisati incident, procijeniti težinu, označiti „Moguća povreda ličnih podataka“ ako je sporno; vrijeme saznanja = kad je dojava stigla, ne kad je potvrđena.
2. **Sačuvati tragove** prije bilo kakve izmjene: Render logovi (Logs, izvoz za period), Sentry događaji, `npm run incident -w apps/api -- stanje 72`, izvoz dnevnika aktivnosti (CSV). Snimke ekrana uz vremensku liniju.
3. **Obuzdati** (hitne mjere, poglavlje 5). Status „Obuzdano“.
4. **Otkloniti uzrok**: ispravka kroz CI na `main` (nikad ručni deploy), rotacija procurjelih ključeva, vraćanje podataka iz kopije ako treba ([rezervne-kopije.md](rezervne-kopije.md)). Status „Riješeno“.
5. **Obavijestiti** (poglavlje 6).
6. **Zatvoriti** u roku od 10 radnih dana: uzrok i naučene lekcije u evidenciji, novi zadatak u trackeru ako treba promjena. Status „Zatvoreno“.

## 5. Hitne mjere

Skripta radi i kad je CMS nedostupan ili preuzet. Pokreće se u Render Shellu servisa (`srv-dbvh286k1f9s73chtojg`) ili lokalno uz `DATABASE_URL` produkcije. Svaka radnja ide u dnevnik aktivnosti.

```
npm run incident -w apps/api -- stanje [sati]                  # prijave, zaključani nalozi, administratori, otvoreni incidenti
npm run incident -w apps/api -- zakljucaj <email>              # deaktivira nalog i odmah ga odjavljuje
npm run incident -w apps/api -- odjavi-sve [institucija]       # svi se moraju ponovo prijaviti
npm run incident -w apps/api -- u-izradi <institucija> da|ne   # portal i CMS samo za administratora platforme (do 60 s)
npm run incident -w apps/api -- otkljucaj <email>              # poslije: novi link za aktivaciju iz CMS-a (nova lozinka i MFA)
npm run incident -w apps/api -- ponisti-mfa <email>            # briše drugi faktor, lozinka ostaje; odmah se prijaviti i ponovo uključiti MFA
```

| Situacija | Mjera |
|---|---|
| Preuzet nalog službenika | `zakljucaj`, pregled dnevnika za taj nalog, vraćanje izmijenjenih objava iz verzija |
| Preuzet nalog administratora ili sumnja na više naloga | `odjavi-sve`, zatim nova vrijednost `JWT_SECRET` na Renderu i redeploy (poništava i sesije koje skripta ne vidi) |
| Izgubljen telefon ili kod ne prolazi | Drugi administrator: novi link za aktivaciju u CMS-u. Ako ga nema: `ponisti-mfa`, uz prethodnu provjeru ko to traži |
| Izmijenjen sadržaj portala | `u-izradi <institucija> da`, vraćanje verzija ili kopije, pa isključiti |
| Procurio ključ | Rotacija (tabela ispod), pregled korištenja kod pružaoca |
| DDoS ili preopterećenje | Render metrika i logovi (`"msg":"WAF"`); mrežni DDoS zaustavlja Renderov Cloudflare. Aplikacijski WAF (ADR 0042) već ograničava po IP-u; za napadača upisati adresu ili mrežu u `WAF_BLOCK_IPS`, a granice spustiti s `WAF_PAGE_LIMIT` / `WAF_TOTAL_LIMIT` (Render env, restart). Kad je domena na vlastitom Cloudflareu: „Under Attack“ režim |
| Ranjiva zavisnost | Zakrpa kroz Dependabot PR ili ručno, CI, deploy |

Rotacija tajni (sve su samo u Render env i GitHub secrets; nikad u kodu):

| Tajna | Gdje se mijenja | Posljedica |
|---|---|---|
| `JWT_SECRET` | Render env | Svi odjavljeni |
| `DATABASE_URL` (lozinka baze) | Render → Postgres → rotacija lozinke, pa env servisa | Kratak prekid |
| `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` | Cloudflare R2 → API tokeni | Nema |
| `SMTP_PASSWORD` | Pružalac pošte, pa Render env | Nema |
| `VAPID_PRIVATE_KEY` | Novi par ključeva | Pretplate na push se moraju obnoviti |
| `MFA_KEY` | Ne mijenjati bez plana: šifrira MFA tajne | Svi ponovo uključuju MFA |
| `FIRMS_MAP_KEY`, Google ključevi | Konzola pružaoca | Nema |
| `RENDER_DEPLOY_HOOK` | Render → Settings → Deploy Hook → Regenerate, pa GitHub secret | Nema |
| `BACKUP_PRIVATE_KEY` | Novi par ključeva ([rezervne-kopije.md](rezervne-kopije.md)) | Stare kopije ostaju čitljive starim ključem |

## 6. Obavještenja

**Agencija za zaštitu ličnih podataka u BiH** (čl. 35 Zakona o zaštiti ličnih podataka, „Službeni glasnik BiH“ 12/25): bez nepotrebnog odgađanja, a najkasnije 72 sata od saznanja o povredi ličnih podataka. Ne obavještava se samo ako povreda vjerovatno ne ugrožava prava i slobode osoba; razlog se upisuje u evidenciju. Izvještaj sadrži prirodu povrede (približan broj osoba i zapisa), kontakt službenika za zaštitu podataka, vjerovatne posljedice i mjere; može se dopunjavati naknadno. Nacrt pravi CMS na stranici incidenta, a šalje ga Ministarstvo službenim putem. Kasni izvještaj mora navesti razlog kašnjenja. CMS šalje podsjetnik administratorima 24 sata prije isteka roka.

**Osobe čiji su podaci pogođeni** (čl. 36): bez odgađanja kad je vjerovatan visok rizik za njihova prava, jasnim jezikom. Nije potrebno ako su podaci bili šifrirani ili su mjere uklonile rizik; kad bi pojedinačno obavještavanje bilo nesrazmjerno, objava na portalu.

**Ostali**:
- vlasnik sistema u Ministarstvu: za kritične i visoke incidente u roku od 1 h;
- prijavilac propusta: kad je propust otklonjen (e-mail iz evidencije);
- Render, Cloudflare, GitHub: kad je incident kod njih ili treba njihova pomoć (podrška kroz konzolu);
- policija: kad postoji sumnja na krivično djelo; koja služba je nadležna, provjeriti s Ministarstvom;
- CERT: BiH nema operativni CERT za institucije FBiH; da li incident treba javiti IT službi Vlade HNK ili drugom tijelu, provjeriti s Ministarstvom.

Javnost obavještava samo Ministarstvo (saopćenje), nikad izvođač.

## 7. Vježba

Jednom u šest mjeseci, uz mjesečni test vraćanja kopije: scenarij „preuzet nalog urednika“ na lokalnoj kopiji (upis incidenta, `stanje`, `zakljucaj`, vraćanje objave iz verzije, nacrt obavještenja Agenciji). Rezultat upisati u tracker (F3-05, napomena).
