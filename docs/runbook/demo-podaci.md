# Popis demo podataka (F3-06)

Stanje 7. 12. 2026. Demo podaci ostaju dok ministar ne pregleda platformu; brišu se pred puštanje u rad, tek kad za svaku stavku stignu stvarni podaci ili odluka da se prazna sekcija sakrije. Brojevi su iz lokalne baze (isti početni podaci kao produkcija); na produkciji ih treba provjeriti prije brisanja.

## 1. U bazi, označeno zastavicom

| Šta | Tabela (oznaka) | Lokalno | Gdje se vidi | Zamjena (pitanje) |
|---|---|---|---|---|
| Okolišne dozvole, 8 izmišljenih operatera „(demo)“ | `permits` (`isDemo`) | 8 | Registar okolišnih dozvola, karta | G3 |
| Rješenja uz dozvole i „(primjer)“ propisi | `documents` (`isDemo`) | 18 | Propisi i obrasci, dosje dozvole | G3, G9 |
| Smještajni objekti „(demo)“ | `registry_entries` u `mtto-smjestaj` (`isDemo`) i `facilities` | 7 + 7 | Registar ugostiteljskih objekata | G1 |
| Budžet (5) i javne nabavke (3) | `registry_entries` u `mtto-budzet`, `mtto-nabavke` | 8 | Transparentnost | F4 |
| Plan inspekcijskog nadzora 2027 | `registry_entries` u `mtto-plan-nadzora` | 8 | Inspekcija | G8 |
| Javni pozivi „(primjer)“ | `calls` (`isDemo`) | 2 | Javni pozivi, naslovna | G5 |
| Klizišta „(primjer)“ | `landslides` (`isDemo`) | 4 | Eko-rizik, karta | G4 |
| Objava „Obavijest o radnom vremenu pisarnice (nacrt za demonstraciju)“ | `posts` (`isDemo`) | 1 | Vijesti (vidi se i na produkciji) | — |
| Red vožnje, 2 linije i prijevoznik „(DEMO)“ | `transport_lines` (`demo`), institucija `demo` | 2 | Samo demo institucija | Pilot, ADR 0038 |
| Demo institucije | `tenants` (`demo`) | 3 | `/admin/platforma` | Brišu se tamo (podaci idu, dnevnik ostaje) |

Pažnja: zastavica na **registrima** (`registries.isDemo`: budžet, nabavke, plan nadzora, smještaj) i na **obrascima** (`forms.isDemo`: kategorizacija, upit, prijava inspekciji, prijava na poziv) znači „probni sadržaj“. Registri i obrasci ostaju; brišu se samo demo zapisi u njima, a obrascima se skida oznaka kad Ministarstvo potvrdi sadržaj (C2).

## 2. U bazi, bez zastavice

| Šta | Gdje | Napomena |
|---|---|---|
| Nalog `urednik@mtto.demo` (ADMIN) | `users`, iz `seed.ts` (`ADMIN_EMAIL` na Renderu) | Pred puštanje: stvarni administratori (A1, G7), zatim deaktivirati ovaj nalog skriptom `incident zakljucaj` |
| Testne eko-prijave i predmeti | `eco_reports`, `cases` | Provjeriti na produkciji šta je test (lokalno 7 i 2) |
| 9 lokacija na karti (zaštićena područja, turizam, projekti) | `map_locations`, iz `seed.ts` | Stvarna mjesta; potvrditi opise (E1) |
| Probne sigurnosne prijave „DEMO:“ | `security_incidents` | Samo lokalno |

## 3. U kodu (prikaz bez podataka)

| Šta | Fajl | Kada nestaje |
|---|---|---|
| Dva primjera poziva na naslovnoj (Plato Rujišta, Vrtaljica) | `app/(public)/page.tsx` (`showDemoCalls` u postavkama naslovne) | Isključiti u CMS-u: Izgled portala → Vijesti |
| „Proizvedeno u Hercegovini“: oznaka „Demo · bez upisanih proizvođača“ | `app/(public)/trgovina/page.tsx` | Kad se upišu proizvođači ili sekcija sakrije |
| Oznake „Faza 2“ (vodiči, otpad, dosje dozvole, GPX, WFS) | turizam, okoliš, registri, propisi, e-usluge | Kad stignu G11, G12, E4, G13, E1 |
| Primjeri PDF-ova „DEMO – primjer dokumenta“ | `seed.ts` (`demoPdf`) | Brišu se s dokumentima iz tačke 1 |

Svaka stavka iz tačke 1 već nosi oznaku „Demo“ na portalu i u CMS-u.

## 4. Redoslijed brisanja (kad dođe vrijeme)

1. Svježa rezervna kopija i test vraćanja ([rezervne-kopije.md](rezervne-kopije.md)).
2. Brisanje po stavkama, samo uz potvrdu Adisa, uz upis u dnevnik; prvo zapisi koje su zamijenili stvarni podaci.
3. Prolaz pretrage (indeks se obnavlja sam) i provjera stranica iz kolone „Gdje se vidi“.
4. Deaktivacija naloga `urednik@mtto.demo`.
