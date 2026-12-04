# 0039 — Režim „U izradi“ po instituciji

Status: Prihvaćena (4. 12. 2026.)

## Kontekst
Dok se portal priprema, Adis treba vidjeti portal i CMS kao i inače, a svi ostali „U izradi“. Rad na platformi ne smije stati.

## Odluka
- `tenants.maintenance` (migracija 0039), prekidač po instituciji u CMS-u (`/admin/platforma`, samo administrator platforme). Uključivanje i isključivanje ide u dnevnik.
- API: globalni `MaintenanceGuard`. Dok je uključeno, odgovara samo sesiji administratora platforme; ostali dobijaju 503 s kodom `MAINTENANCE`. Prolaze: `/health` (UptimeRobot), `/tenant`, prijava, drugi faktor, odjava, izvještaji preglednika.
- Prijava: korisnik koji nije administrator platforme dobija poruku da je CMS u izradi. Već prijavljeni korisnici pri sljedećem zahtjevu idu na prijavu s porukom.
- Portal: posjetioci vide samo stranicu „U izradi“ (`noindex`). Administrator platforme vidi portal normalno, uz traku na vrhu. Server portala zato prosljeđuje kolačić sesije API-ju.
- Sesija je vezana za instituciju, pa administrator platforme pregleda portal i CMS svoje institucije (MTTO). Za pregled druge institucije treba nalog u njoj.
