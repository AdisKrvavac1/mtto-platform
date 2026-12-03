/**
 * F4-13: zaštita ličnih podataka.
 * - privacy_runs: zapis svakog automatskog brisanja/anonimizacije (pravilo, vrijeme, broj zapisa); bez ličnih podataka.
 * - Obrazac „Zahtjev u vezi s ličnim podacima“ (pristup, ispravka, brisanje, ograničenje, prigovor) kroz e-pisarnicu.
 *   Rok od 30 dana i pravni osnov provjeriti s Ministarstvom i službenikom za zaštitu podataka (P0-11).
 */
const J = (x: unknown) => `$j$${JSON.stringify(x)}$j$::jsonb`;
const ZZLP = 'Zakon o zaštiti ličnih podataka BiH (Sl. glasnik BiH 12/25)';

export const m0021_privacy = {
  id: '0021_privacy',
  up: `
CREATE TABLE IF NOT EXISTS privacy_runs (
  "id" bigserial PRIMARY KEY,
  "rule" text NOT NULL,
  "ranAt" timestamptz NOT NULL DEFAULT now(),
  "affected" integer NOT NULL DEFAULT 0,
  "error" text
);
CREATE INDEX IF NOT EXISTS privacy_runs_rule ON privacy_runs ("rule","ranAt" DESC);

INSERT INTO forms ("id","tenantId","slug","title","description","sector","fields","slaDays","attachments","attachmentHint","legalBasis","active","isDemo")
SELECT 'mtto-obrazac-licni-podaci','mtto','zahtjev-licni-podaci','Zahtjev u vezi s ličnim podacima',
  $t$Možete tražiti uvid u lične podatke koje Ministarstvo obrađuje o vama, njihovu ispravku ili brisanje, ograničenje obrade ili uložiti prigovor. Prije odgovora Ministarstvo može tražiti dokaz identiteta, da podatke ne bi dobio neko drugi.$t$,
  'Opće', ${J([
    { key: 'pravo', label: 'Šta tražite', type: 'select', options: ['Uvid u moje lične podatke', 'Ispravku netačnih podataka', 'Brisanje podataka', 'Ograničenje obrade', 'Prigovor na obradu', 'Otkazivanje pretplate na obavijesti'], required: true },
    { key: 'gdje', label: 'Gdje ste ostavili podatke', type: 'select', options: ['Elektronski zahtjev ili predmet', 'Prijava okolišnog incidenta', 'Prijava inspekciji', 'Pretplata na obavijesti', 'Nešto drugo / ne znam'], required: true },
    { key: 'opis', label: 'Opis zahtjeva', type: 'longtext', required: true, help: 'Npr. broj predmeta ili prijave, e-mail adresa koju ste koristili i šta treba ispraviti ili obrisati.' },
  ])}, 30, 'OPCIONO', 'Prilog nije obavezan. Ne šaljite kopiju lične karte; ako bude potrebna, Ministarstvo će je tražiti.',
  $t$${ZZLP}: prava ispitanika (pristup, ispravka, brisanje, ograničenje, prigovor). Rok odgovora provjeriti s Ministarstvom.$t$, true, false
WHERE EXISTS (SELECT 1 FROM tenants WHERE "id"='mtto') ON CONFLICT DO NOTHING;
`,
};
