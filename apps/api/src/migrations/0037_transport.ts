/**
 * Pilot resornog modula za Ministarstvo prometa i veza (ADR 0038): red vožnje javnog prijevoza.
 * Linija ima stanice s minutama od polaska i polaske s vrstom dana (R radni, S subota, N nedjelja i praznik).
 * Modul kataloga 'promet' je zadano isključen; demo linije su označene ("demo").
 */
const rls = (t: string) => `
ALTER TABLE ${t} ENABLE ROW LEVEL SECURITY;
ALTER TABLE ${t} FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON ${t};
CREATE POLICY tenant_isolation ON ${t}
  USING ("tenantId" = current_setting('app.tenant', true) OR current_setting('app.tenant', true) = '*')
  WITH CHECK ("tenantId" = current_setting('app.tenant', true) OR current_setting('app.tenant', true) = '*');`;

export const m0037_transport = {
  id: '0037_transport',
  up: `
CREATE TABLE IF NOT EXISTS transport_lines (
  "id" text PRIMARY KEY,
  "tenantId" text NOT NULL DEFAULT mtto_current_tenant() REFERENCES tenants("id"),
  "code" text NOT NULL,
  "name" text NOT NULL,
  "carrier" text NOT NULL DEFAULT '',
  "kind" text NOT NULL DEFAULT 'medjugradski',
  "stops" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "departures" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "validFrom" date,
  "validTo" date,
  "note" text NOT NULL DEFAULT '',
  "published" boolean NOT NULL DEFAULT false,
  "demo" boolean NOT NULL DEFAULT false,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  "updatedBy" text
);
CREATE INDEX IF NOT EXISTS transport_lines_tenant_idx ON transport_lines("tenantId","published");
${rls('transport_lines')}
`,
};
