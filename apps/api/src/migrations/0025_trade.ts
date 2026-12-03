/**
 * Sprint 15, Trgovina.
 * - F4-03 checklists: kontrolne liste za samoprocjenu (trgovci ih prolaze na portalu, odgovori se ne čuvaju).
 *   Iste liste kasnije koristi inspekcija (F4-09). Sadržaj potvrđuje Ministarstvo (verified=false do tada).
 * - F4-04 registar „pracenje-cijena“: zapažanja cijena i dostupnosti osnovnih proizvoda; javno i kao otvoreni podaci.
 * - F4-05 životna situacija „Otvaram trgovačku radnju“ (vodič), u pripremi dok je Ministarstvo ne potvrdi.
 */
const rls = (t: string) => `
ALTER TABLE ${t} ENABLE ROW LEVEL SECURITY;
ALTER TABLE ${t} FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON ${t};
CREATE POLICY tenant_isolation ON ${t}
  USING ("tenantId" = current_setting('app.tenant', true) OR current_setting('app.tenant', true) = '*')
  WITH CHECK ("tenantId" = current_setting('app.tenant', true) OR current_setting('app.tenant', true) = '*');`;
const J = (x: unknown) => `$j$${JSON.stringify(x)}$j$::jsonb`;
const T = (s: string) => `$t$${s}$t$`;
const OPCINE = ['Čapljina', 'Čitluk', 'Jablanica', 'Konjic', 'Mostar', 'Neum', 'Prozor-Rama', 'Ravno', 'Stolac'];
const PROVJERITI = 'Propis i član provjeriti s Ministarstvom.';

/* F4-03: početna lista za trgovce na malo. Pitanja su formulisana tako da „Da“ znači usklađeno. */
const TRGOVAC = [
  { title: 'Radno vrijeme', items: [
    { id: 'rv-istaknuto', text: 'Radno vrijeme je istaknuto na ulazu u prodajni objekat i vidljivo spolja.', legal: 'Zakon o unutrašnjoj trgovini FBiH' },
    { id: 'rv-nedjelja', text: 'Objekat ne radi nedjeljom i praznikom, osim ako spada u izuzetke.', legal: 'Zakon o unutrašnjoj trgovini FBiH, član 18', link: '/trgovina/neradni-dani' },
    { id: 'rv-pridrzava', text: 'Objekat stvarno radi u istaknutom radnom vremenu.', legal: 'Zakon o unutrašnjoj trgovini FBiH' },
  ] },
  { title: 'Cijene', items: [
    { id: 'c-istaknute', text: 'Na svakom proizvodu ili polici je istaknuta prodajna cijena u KM.', legal: 'Zakon o zaštiti potrošača u BiH' },
    { id: 'c-jedinicna', text: 'Uz prodajnu cijenu je istaknuta i cijena po jedinici mjere (kg, l, kom).', legal: 'Zakon o zaštiti potrošača u BiH' },
    { id: 'c-akcija', text: 'Kod sniženja su istaknute i stara i nova cijena te trajanje akcije.', legal: 'Zakon o zaštiti potrošača u BiH' },
    { id: 'c-kasa', text: 'Cijena na kasi je ista kao istaknuta cijena.', legal: 'Zakon o zaštiti potrošača u BiH' },
  ] },
  { title: 'Računi i fiskalizacija', items: [
    { id: 'r-fiskalni', text: 'Za svaku prodaju se izdaje fiskalni račun.', legal: 'Zakon o fiskalnim sistemima FBiH' },
    { id: 'r-uredjaj', text: 'Fiskalni uređaj je ispravan i registrovan za ovaj prodajni objekat.', legal: 'Zakon o fiskalnim sistemima FBiH' },
  ] },
  { title: 'Proizvodi i deklaracije', items: [
    { id: 'p-deklaracija', text: 'Proizvodi imaju deklaraciju na jednom od službenih jezika u BiH.', legal: 'Zakon o zaštiti potrošača u BiH' },
    { id: 'p-rok', text: 'U prodaji nema proizvoda kojima je istekao rok trajanja.', legal: 'Zakon o hrani BiH' },
    { id: 'p-cuvanje', text: 'Proizvodi koji traže hlađenje čuvaju se na propisanoj temperaturi.', legal: 'Zakon o hrani BiH' },
  ] },
  { title: 'Prava potrošača', items: [
    { id: 'z-knjiga', text: 'Knjiga reklamacija (ili drugi način prijema prigovora) je dostupna kupcima.', legal: 'Zakon o zaštiti potrošača u BiH' },
    { id: 'z-odgovor', text: 'Na pisani prigovor kupca odgovara se u zakonskom roku.', legal: 'Zakon o zaštiti potrošača u BiH' },
    { id: 'z-podaci', text: 'Na objektu su istaknuti naziv i sjedište trgovca.', legal: 'Zakon o unutrašnjoj trgovini FBiH' },
  ] },
];

/* F4-04: registar zapažanja cijena (jedan red = jedan proizvod u jednom objektu na jedan dan). */
const CIJENE_FIELDS = [
  { key: 'datum', label: 'Datum praćenja', type: 'date', required: true, public: true, filter: true, list: true },
  { key: 'proizvod', label: 'Proizvod', type: 'text', required: true, public: true, search: true, filter: true, list: true },
  { key: 'jedinica', label: 'Jedinica', type: 'text', required: true, public: true, list: true },
  { key: 'kategorija', label: 'Kategorija', type: 'select', options: ['Pekarski proizvodi', 'Mlijeko i mliječni proizvodi', 'Meso i jaja', 'Voće i povrće', 'Osnovne namirnice', 'Pića', 'Higijena', 'Gorivo', 'Ostalo'], public: true, filter: true },
  { key: 'opcina', label: 'Općina / grad', type: 'select', options: OPCINE, required: true, public: true, filter: true, list: true },
  { key: 'vrstaObjekta', label: 'Vrsta objekta', type: 'select', options: ['Hipermarket', 'Supermarket', 'Prodavnica', 'Pijaca', 'Benzinska pumpa'], public: true, filter: true },
  { key: 'cijena', label: 'Cijena (KM)', type: 'number', public: true, list: true },
  { key: 'dostupno', label: 'Dostupno u prodaji', type: 'boolean', required: true, public: true, list: true },
  { key: 'napomena', label: 'Interna napomena', type: 'longtext', public: false },
];

/* F4-05: vodič; koraci prate postojeći pregled na stranici Trgovina. */
const VODIC = {
  id: 'mtto-ls-trgovacka-radnja', slug: 'otvaram-trgovacku-radnju', title: 'Otvaram trgovačku radnju',
  summary: 'Koraci od registracije do prvog fiskalnog računa: ko je nadležan, šta treba pripremiti i šta provjerava inspekcija.',
  keywords: 'trgovina prodavnica radnja obrt market otvaranje registracija fiskalni minimalni tehnički uslovi samoprocjena',
  steps: [
    { title: 'Registrujte subjekt', text: 'Obrt se registruje u općini na čijem je području sjedište, a privredno društvo kod nadležnog općinskog suda. Nadležnost za vaš slučaj provjerite s općinom.', links: [] },
    { title: 'Porezni i identifikacioni broj', text: 'Nakon registracije slijedi upis kod Porezne uprave FBiH, a po potrebi i PDV registracija kod Uprave za indirektno oporezivanje BiH.', links: [] },
    { title: 'Uredite prodajni objekat', text: 'Prostor mora ispunjavati minimalne tehničke uslove za vrstu robe koju prodajete. Ko izdaje rješenje o ispunjenosti uslova: provjeriti s Ministarstvom.', links: [{ label: 'Propisi o trgovini', url: '/propisi?q=trgovin' }] },
    { title: 'Nabavite i registrujte fiskalni uređaj', text: 'Svaka prodaja evidentira se fiskalnim računom; uređaj se registruje za konkretan prodajni objekat.', links: [] },
    { title: 'Istaknite radno vrijeme i cijene', text: 'Radno vrijeme na ulazu, cijene na proizvodu ili polici, uz cijenu po jedinici mjere. Nedjeljom i praznikom trgovine ne rade, osim izuzetaka.', links: [{ label: 'Neradni dani', url: '/trgovina/neradni-dani' }] },
    { title: 'Provjerite se prije inspekcije', text: 'Prođite kontrolnu listu za samoprocjenu: ista pitanja provjerava tržišna inspekcija.', links: [{ label: 'Samoprocjena za trgovce', url: '/trgovina/samoprocjena' }] },
  ],
  links: [{ label: 'Trgovina i zaštita potrošača', url: '/trgovina' }, { label: 'Upit Ministarstvu', url: '/e-usluge/obrasci/upit-ministarstvu' }],
  contact: 'Sektor za trgovinu',
};

export const m0025_trade = {
  id: '0025_trade',
  up: `
CREATE TABLE IF NOT EXISTS checklists (
  "id" text PRIMARY KEY,
  "tenantId" text NOT NULL DEFAULT mtto_current_tenant() REFERENCES tenants("id"),
  "slug" text NOT NULL,
  "title" text NOT NULL,
  "description" text NOT NULL DEFAULT '',
  "sector" text,
  "audience" text NOT NULL DEFAULT 'Trgovci',
  "sections" jsonb NOT NULL DEFAULT '[]',
  "legalNote" text NOT NULL DEFAULT '',
  "published" boolean NOT NULL DEFAULT true,
  "verified" boolean NOT NULL DEFAULT false,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  UNIQUE ("tenantId","slug")
);
${rls('checklists')}

INSERT INTO checklists ("id","tenantId","slug","title","description","sector","audience","sections","legalNote")
SELECT 'mtto-kl-trgovina','mtto','trgovina-na-malo',${T('Trgovina na malo')},
  ${T('Najčešće provjere tržišne inspekcije u prodavnicama, supermarketima i na kioscima.')},
  'Trgovina','Trgovci',${J(TRGOVAC)},${T(PROVJERITI)}
WHERE EXISTS (SELECT 1 FROM tenants WHERE "id"='mtto') ON CONFLICT DO NOTHING;

INSERT INTO registries ("id","tenantId","slug","name","description","sector","fields","titleField","geo","public","legalBasis")
SELECT 'mtto-cijene','mtto','pracenje-cijena',${T('Praćenje cijena i opskrbljenosti')},
  ${T('Cijene i dostupnost osnovnih proizvoda u prodajnim objektima na području kantona, po datumu praćenja i općini.')},
  'Trgovina',${J(CIJENE_FIELDS)},'proizvod',false,true,${T('Praćenje tržišta iz nadležnosti Ministarstva (provjeriti s Ministarstvom)')}
WHERE EXISTS (SELECT 1 FROM tenants WHERE "id"='mtto') ON CONFLICT DO NOTHING;

INSERT INTO life_events ("id","tenantId","slug","audience","title","summary","icon","sector","steps","links","contact","keywords","position")
SELECT ${T(VODIC.id)},'mtto',${T(VODIC.slug)},'PRIVREDA',${T(VODIC.title)},${T(VODIC.summary)},'storefront','Trgovina',${J(VODIC.steps)},${J(VODIC.links)},${T(VODIC.contact)},${T(VODIC.keywords)},
  COALESCE((SELECT max("position") FROM life_events WHERE "tenantId"='mtto'),0)+1
WHERE EXISTS (SELECT 1 FROM tenants WHERE "id"='mtto') ON CONFLICT DO NOTHING;
`,
};
