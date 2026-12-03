/**
 * CMS stavke koje su bile „Faza 2“, usklađene s portalom.
 * - Resorni odjeli: profil sektora (naziv za portal, opis, djelokrug, rukovodilac, kontakt) → stranica O nama.
 *   Početni podaci su preuzeti s postojeće stranice O nama; Ministarstvo ih potvrđuje (pitanje G6).
 * - Objave: „zakačeno na vrh“ do datuma i izbor da li objava ide u e-bilten i push obavijesti.
 * - Multimedija: foto albumi (media_albums) i fotografije s alt tekstom, autorom i licencom (kolone na media).
 */
const rls = (t: string) => `
ALTER TABLE ${t} ENABLE ROW LEVEL SECURITY;
ALTER TABLE ${t} FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON ${t};
CREATE POLICY tenant_isolation ON ${t}
  USING ("tenantId" = current_setting('app.tenant', true) OR current_setting('app.tenant', true) = '*')
  WITH CHECK ("tenantId" = current_setting('app.tenant', true) OR current_setting('app.tenant', true) = '*');`;
const T = (s: string) => `$t$${s}$t$`;
const A = (xs: string[]) => `ARRAY[${xs.map(T).join(',')}]::text[]`;

const PROFILES: [string, string, string, string[], string, string, string][] = [
  ['mtto-trgovina', 'Sektor za trgovinu i tržišni nadzor', 'Provedba propisa o unutarnjoj trgovini, nadzor radnog vremena i neradne nedjelje, zaštita potrošača i praćenje cijena osnovnih namirnica.', ['Neradna nedjelja', 'Zaštita potrošača', 'Evidencija cijena'], 'Nazif Nezirić', '+387 36 551 823', ''],
  ['mtto-turizam', 'Sektor za turizam i ugostiteljstvo', 'Razvoj i promocija turizma, kategorizacija ugostiteljskih objekata, stručni ispiti za turističke vodiče i razvoj cikloturizma.', ['Kategorizacija objekata', 'Ispiti za vodiče', 'Razvoj Ćiro biciklističke staze'], 'Edina Jogunović', '+387 36 552 498', 'turizam@mtto.gov.ba'],
  ['mtto-okolis', 'Sektor za zaštitu okoliša i prirode', 'Okolišne dozvole, planiranje upravljanja otpadom, praćenje stanja okoliša sliva Neretve i parkovi prirode Hutovo blato i Blidinje.', ['Okolišne dozvole', 'Kvaliteta zraka i vode', 'Zaštićena područja'], 'dr. sc. Zejnil Trešnjo', '+387 36 551 324', ''],
  ['mtto-opce', 'Sektor za pravne, opće i financijske poslove', 'Usklađenost s propisima Vlade HNK, javne nabavke, pisarnica, budžet i zahtjevi za slobodan pristup informacijama.', ['Javne nabavke', 'Pristup informacijama', 'Pisarnica'], 'Vesna Krešić', '+387 36 552 807', 'tajnik@mtto.gov.ba'],
  ['mtto-inspekcija', 'Inspekcijski poslovi', 'Inspekcijski nadzor iz nadležnosti Ministarstva i prijem hitnih prijava zagađenja (provjeriti s Ministarstvom koje su inspekcije u sastavu).', ['Inspekcijski nadzor', 'Prijave građana'], 'Božana Babić', '+387 36 552 103', ''],
];

export const m0029_cms_f2 = {
  id: '0029_cms_f2',
  up: `
ALTER TABLE sectors ADD COLUMN IF NOT EXISTS "publicTitle" text NOT NULL DEFAULT '';
ALTER TABLE sectors ADD COLUMN IF NOT EXISTS "description" text NOT NULL DEFAULT '';
ALTER TABLE sectors ADD COLUMN IF NOT EXISTS "competences" text[] NOT NULL DEFAULT '{}';
ALTER TABLE sectors ADD COLUMN IF NOT EXISTS "headName" text NOT NULL DEFAULT '';
ALTER TABLE sectors ADD COLUMN IF NOT EXISTS "headTitle" text NOT NULL DEFAULT '';
ALTER TABLE sectors ADD COLUMN IF NOT EXISTS "phone" text NOT NULL DEFAULT '';
ALTER TABLE sectors ADD COLUMN IF NOT EXISTS "email" text NOT NULL DEFAULT '';
ALTER TABLE sectors ADD COLUMN IF NOT EXISTS "office" text NOT NULL DEFAULT '';
ALTER TABLE sectors ADD COLUMN IF NOT EXISTS "showOnPortal" boolean NOT NULL DEFAULT false;
ALTER TABLE sectors ADD COLUMN IF NOT EXISTS "verified" boolean NOT NULL DEFAULT false;
${PROFILES.map(([sid, t, d, c, h, p, e]) => `UPDATE sectors SET "publicTitle"=${T(t)},"description"=${T(d)},"competences"=${A(c)},"headName"=${T(h)},"phone"=${T(p)},"email"=${T(e)},"showOnPortal"=true WHERE "id"='${sid}' AND "publicTitle"='';`).join('\n')}

ALTER TABLE posts ADD COLUMN IF NOT EXISTS "pinnedUntil" timestamptz;
ALTER TABLE posts ADD COLUMN IF NOT EXISTS "notify" boolean NOT NULL DEFAULT true;

CREATE TABLE IF NOT EXISTS media_albums (
  "id" text PRIMARY KEY,
  "tenantId" text NOT NULL DEFAULT mtto_current_tenant() REFERENCES tenants("id"),
  "slug" text NOT NULL,
  "title" text NOT NULL,
  "description" text NOT NULL DEFAULT '',
  "place" text NOT NULL DEFAULT '',
  "sector" text,
  "coverId" text,
  "published" boolean NOT NULL DEFAULT false,
  "sort" integer NOT NULL DEFAULT 0,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  UNIQUE ("tenantId","slug")
);
${rls('media_albums')}
ALTER TABLE media ADD COLUMN IF NOT EXISTS "albumId" text REFERENCES media_albums("id") ON DELETE SET NULL;
ALTER TABLE media ADD COLUMN IF NOT EXISTS "alt" text NOT NULL DEFAULT '';
ALTER TABLE media ADD COLUMN IF NOT EXISTS "caption" text NOT NULL DEFAULT '';
ALTER TABLE media ADD COLUMN IF NOT EXISTS "author" text NOT NULL DEFAULT '';
ALTER TABLE media ADD COLUMN IF NOT EXISTS "license" text NOT NULL DEFAULT '';
ALTER TABLE media ADD COLUMN IF NOT EXISTS "sort" integer NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS media_album ON media("albumId","sort");
`,
};
