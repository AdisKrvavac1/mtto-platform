# 0031 — Kalendar CMS-a

Status: Prihvaćena (3. 12. 2026.)

## Kontekst
Ministarstvu treba zajednički plan događaja, sastanaka, aktivnosti, napomena, planiranih objava, konkursa i rokova, s mogućnošću da se stavka podijeli s kolegama. Uzor je Untitled UI „Calendar“ (mjesec, sedmica, dan; kartice Sve / Podijeljeno / Javno / Arhiva).

## Odluka
- Tabele `calendar_events` i `calendar_event_users` (migracija 0030, RLS po instituciji). Modul prava `kalendar`: svi uređuju svoje stavke, uloga „Samo pregled“ samo čita.
- Vidljivost: **PRIVATNO** (vlasnik i pozvani) ili **JAVNO** = svi korisnici CMS-a. Ništa iz kalendara ne ide na javni portal.
- Pozvani korisnik ima pravo „Pregled“ ili „Uređuje“; vidljivost i pozvane mijenja vlasnik (administrator i za stavke vidljive svima). Novi pozvani dobijaju e-mail (može se isključiti).
- Radnje: uredi, kopiraj na isti dan sljedeće sedmice, arhiviraj / vrati, obriši (vlasnik), napusti (pozvani). Sve se upisuje u dnevnik aktivnosti.
- Zakazane objave, rokovi iz objava, rokovi javnih poziva i kraj javnih konsultacija prikazuju se automatski iz postojećih tabela (isprekidan okvir, samo pregled, link na izvor), prema pravima korisnika.
- Prikazi: mjesec, sedmica, dan, lista 30 dana (zadano na mobitelu). Vrijeme se unosi i prikazuje po vremenu preglednika (Europe/Sarajevo).

## Posljedice
Ponavljajući događaji i izvoz u .ics nisu u prvoj verziji (zasad „Kopiraj +7 dana“). Radne grupe i slanje stavki cijelom sektoru dolaze s postavkama i evidencijom zaposlenih.
