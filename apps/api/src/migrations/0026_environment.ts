/**
 * Sprint 16, Okoliš (dio 1).
 * - F4-06: okolišne dozvole dobijaju izdavaoca (kanton ili Federacija); istek se označava automatski.
 * - F4-08: registar zaštićenih područja (registry builder, s tačkom na karti) i granice kao GeoJSON
 *   (registry_boundaries). Granice unosi Ministarstvo iz službenih izvora; do tada se prikazuje tačka.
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
const PROVJERITI = 'Provjeriti s Ministarstvom.';

const ZP_FIELDS = [
  { key: 'naziv', label: 'Naziv', type: 'text', required: true, public: true, search: true, list: true },
  { key: 'kategorija', label: 'Kategorija zaštite', type: 'select', options: ['Strogi rezervat prirode', 'Nacionalni park', 'Park prirode', 'Spomenik prirode', 'Zaštićeni pejzaž', 'Područje upravljanja staništem ili vrstom', 'Područje s održivim korištenjem resursa', 'Ostalo'], required: true, public: true, filter: true, list: true },
  { key: 'medjunarodno', label: 'Međunarodni status', type: 'text', public: true, list: true },
  { key: 'opcina', label: 'Općina / grad', type: 'text', public: true, filter: true, list: true, search: true },
  { key: 'povrsina', label: 'Površina (ha)', type: 'number', public: true },
  { key: 'akt', label: 'Akt o proglašenju', type: 'text', public: true },
  { key: 'upravljac', label: 'Upravljač', type: 'text', public: true },
  { key: 'planUpravljanja', label: 'Plan upravljanja (link)', type: 'url', public: true },
  { key: 'opis', label: 'Opis', type: 'longtext', public: true },
  { key: 'potvrdjeno', label: 'Podatke potvrdilo Ministarstvo', type: 'boolean', public: true, list: true },
  { key: 'napomena', label: 'Interna napomena', type: 'longtext', public: false },
];

/* Početni zapisi: nazivi i lokacije su opće poznati; akti, površine i upravljači se potvrđuju. */
const ZP = [
  { id: 'mtto-zp-hutovo', lat: 43.06, lng: 17.775, data: { naziv: 'Park prirode Hutovo blato', kategorija: 'Park prirode', medjunarodno: 'Ramsarski lokalitet', opcina: 'Čapljina', akt: PROVJERITI, upravljac: PROVJERITI, opis: 'Submediteranska močvara u donjem toku Neretve, značajno stanište ptica.', potvrdjeno: false } },
  { id: 'mtto-zp-blidinje', lat: 43.62, lng: 17.505, data: { naziv: 'Park prirode Blidinje', kategorija: 'Park prirode', opcina: 'Jablanica', akt: PROVJERITI, upravljac: PROVJERITI, opis: 'Planinski plato između Čvrsnice i Vrana. Dio parka je izvan HNK: nadležnost provjeriti s Ministarstvom.', potvrdjeno: false } },
];

export const m0026_environment = {
  id: '0026_environment',
  up: `
ALTER TABLE permits ADD COLUMN IF NOT EXISTS "authority" text NOT NULL DEFAULT 'KANTON';
ALTER TABLE permits DROP CONSTRAINT IF EXISTS permits_authority_check;
ALTER TABLE permits ADD CONSTRAINT permits_authority_check CHECK ("authority" IN ('KANTON','FEDERACIJA'));

INSERT INTO registries ("id","tenantId","slug","name","description","sector","fields","titleField","geo","public","legalBasis")
SELECT 'mtto-zp','mtto','zasticena-podrucja',${T('Zaštićena područja')},
  ${T('Zaštićena područja prirode na području kantona: kategorija zaštite, akt o proglašenju, upravljač i granice na karti.')},
  'Zaštita okoliša',${J(ZP_FIELDS)},'naziv',true,true,${T('Zakon o zaštiti prirode FBiH (provjeriti s Ministarstvom)')}
WHERE EXISTS (SELECT 1 FROM tenants WHERE "id"='mtto') ON CONFLICT DO NOTHING;
${ZP.map((z) => `
INSERT INTO registry_entries ("id","tenantId","registryId","data","searchText","lat","lng")
SELECT ${T(z.id)},'mtto','mtto-zp',${J(z.data)},${T(`${z.data.naziv} ${z.data.opcina}`.toLowerCase())},${z.lat},${z.lng}
WHERE EXISTS (SELECT 1 FROM registries WHERE "id"='mtto-zp') ON CONFLICT DO NOTHING;`).join('')}

CREATE TABLE IF NOT EXISTS registry_boundaries (
  "entryId" text PRIMARY KEY REFERENCES registry_entries("id") ON DELETE CASCADE,
  "tenantId" text NOT NULL DEFAULT mtto_current_tenant() REFERENCES tenants("id"),
  "geojson" jsonb NOT NULL,
  "source" text NOT NULL DEFAULT '',
  "vertices" integer NOT NULL DEFAULT 0,
  "updatedBy" text,
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);
${rls('registry_boundaries')}
`,
};
