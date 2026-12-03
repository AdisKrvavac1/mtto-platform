/**
 * Sprint 17, Inspekcija (bez Keycloaka).
 * - F4-09: kontrolne liste dobijaju namjenu (samoprocjena, inspekcija); javne liste inspekcije na /inspekcija/kontrolne-liste.
 *   Nova lista za ugostiteljske objekte; sadržaj je „u pripremi“ dok ga Ministarstvo ne potvrdi.
 * - F4-10: rezultati nadzora se objavljuju samo zbirno (bez naziva subjekata), iz registra „izvjestaj-nadzora“.
 */
const J = (x: unknown) => `$j$${JSON.stringify(x)}$j$::jsonb`;
const T = (s: string) => `$t$${s}$t$`;

const UGOSTITELJSTVO = [
  { title: 'Isticanje podataka', items: [
    { id: 'u-rjesenje', text: 'Na ulazu je istaknuto rješenje o kategoriji ili vrsti objekta.', legal: 'Zakon o ugostiteljskoj djelatnosti HNK' },
    { id: 'u-radno-vrijeme', text: 'Radno vrijeme je istaknuto na ulazu i objekat ga se pridržava.', legal: 'Zakon o ugostiteljskoj djelatnosti HNK' },
    { id: 'u-naziv', text: 'Istaknuti su naziv i sjedište ugostitelja.', legal: 'Zakon o ugostiteljskoj djelatnosti HNK' },
  ] },
  { title: 'Cijene i računi', items: [
    { id: 'u-cjenovnik', text: 'Cjenovnik hrane i pića je dostupan gostima, s cijenama u KM i količinom.', legal: 'Zakon o ugostiteljskoj djelatnosti HNK' },
    { id: 'u-racun', text: 'Za svaku uslugu izdaje se fiskalni račun.', legal: 'Zakon o fiskalnim sistemima FBiH' },
  ] },
  { title: 'Smještaj i gosti', items: [
    { id: 'u-prijava-gostiju', text: 'Gosti su prijavljeni u sistem prijave gostiju u propisanom roku.', legal: 'Propisi o boravišnoj taksi i prijavi gostiju', link: '/turizam-i-bastina/boravisna-taksa' },
    { id: 'u-taksa', text: 'Boravišna taksa se naplaćuje i uplaćuje u propisanom roku.', legal: 'Propisi o boravišnoj taksi', link: '/turizam-i-bastina/boravisna-taksa' },
    { id: 'u-kategorija-vazi', text: 'Rješenje o kategoriji je važeće (nije isteklo).', legal: 'Zakon o ugostiteljskoj djelatnosti HNK', link: '/registri/ugostiteljski-objekti' },
  ] },
  { title: 'Prava gostiju', items: [
    { id: 'u-prigovor', text: 'Gostima je dostupna knjiga žalbi ili drugi način prijema prigovora.', legal: 'Zakon o zaštiti potrošača u BiH' },
  ] },
];

export const m0028_inspection = {
  id: '0028_inspection',
  up: `
ALTER TABLE checklists ADD COLUMN IF NOT EXISTS "usage" text[] NOT NULL DEFAULT '{SAMOPROCJENA}';
ALTER TABLE checklists DROP CONSTRAINT IF EXISTS checklists_usage_check;
ALTER TABLE checklists ADD CONSTRAINT checklists_usage_check CHECK (cardinality("usage") > 0 AND "usage" <@ ARRAY['SAMOPROCJENA','INSPEKCIJA']::text[]);
ALTER TABLE checklists ADD COLUMN IF NOT EXISTS "inspection" text;
UPDATE checklists SET "usage"='{SAMOPROCJENA,INSPEKCIJA}', "inspection"='Tržišna' WHERE "id"='mtto-kl-trgovina';

INSERT INTO checklists ("id","tenantId","slug","title","description","sector","audience","sections","legalNote","usage","inspection")
SELECT 'mtto-kl-ugostiteljstvo','mtto','ugostiteljski-objekat',${T('Ugostiteljski objekat')},
  ${T('Provjere turističko-ugostiteljske inspekcije u restoranima, kafićima, hotelima i objektima za iznajmljivanje.')},
  'Turizam','Ugostitelji',${J(UGOSTITELJSTVO)},${T('Propis i član provjeriti s Ministarstvom.')},'{SAMOPROCJENA,INSPEKCIJA}','Turistička / ugostiteljska'
WHERE EXISTS (SELECT 1 FROM tenants WHERE "id"='mtto') ON CONFLICT DO NOTHING;
`,
};
