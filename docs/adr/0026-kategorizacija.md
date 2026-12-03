# 0026 — Tok kategorizacije smještajnog objekta

Status: Prihvaćena (3. 12. 2026.)

## Kontekst
Zahtjev za kategorizaciju već je bio elektronski obrazac s predmetom, statusima i praćenjem (F2-05). Nedostajali su koraci specifični za kategorizaciju: komisijski pregled, rješenje s rokom važenja i upis u javni registar.

## Odluka
- Tok ostaje na postojećem predmetu; nema posebnog statusa. Panel „Kategorizacija“ pojavljuje se na spisu predmeta iz obrasca `zahtjev-za-kategorizaciju`.
- Komisijski pregled (`categorization_inspections`): termin, mjesto i članovi komisije. Zakazivanje prebacuje predmet u obradu, podnosilac dobija e-mail i javni korak u historiji. Imena članova, nalaz i preporuka su interni.
- Rješenje se može upisati tek nakon obavljenog pregleda. Upisuje novi zapis u registar „Kategorizirani smještajni objekti“ ili obnavlja postojeći (rekategorizacija, isti naziv u istoj općini). Broj rješenja je jedinstven u registru. Status predmeta referent mijenja zasebno, uz obavještenje podnosiocu.
- Svako jutro u 06:00: podsjetnik podnosiocu 90 i 30 dana prije isteka, a nakon isteka status u registru prelazi u „Istekla“ uz obavještenje. Svaki podsjetnik se šalje jednom po roku važenja (`categorization_reminders`).
- Rok važenja, sastav komisije i rokovi postupka unose se ručno: provjeriti s Ministarstvom koji propis ih određuje.
