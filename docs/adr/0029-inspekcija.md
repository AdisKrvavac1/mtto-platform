# 0029 — Inspekcija: javne kontrolne liste i zbirni rezultati nadzora

Status: Prihvaćena (3. 12. 2026.)

## Odluka
- **F4-09:** kontrolne liste (ADR 0027) dobijaju namjenu: samoprocjena, javna lista inspekcije ili oboje, i oznaku inspekcije. Liste inspekcije su na `/inspekcija/kontrolne-liste` (za štampu), uz link na samoprocjenu s istim pitanjima. Dodana lista „Ugostiteljski objekat“; obje liste su „u pripremi“ dok Ministarstvo ne potvrdi propise.
- **F4-10:** rezultati nadzora objavljuju se samo zbirno (`GET /inspection/results`, CSV) po godini, području i inspekciji, iz registara plana i izvještaja nadzora. Nazivi subjekata se ne objavljuju dok Ministarstvo ne utvrdi pravni osnov (pitanje B6). Grupe s manje od 3 nadzora ne pokazuju broj nepravilnosti, naloga i kazni, da se pojedinačni subjekt ne bi mogao prepoznati iz zbira. Uz rezultate se računaju izvršenje plana i udio nadzora s nepravilnostima.
- **F4-14 Keycloak je odgođen:** prijava u CMS ostaje vlastita s obaveznim MFA (ADR 0007). Keycloak se uvodi kao zaseban servis (oko 2 GB RAM) kad se poveže druga aplikacija ili institucija, ili eID; mogućnost korištenja servera Vlade HNK provjeriti s Ministarstvom.
