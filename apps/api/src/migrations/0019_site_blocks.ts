/**
 * Izgled portala (builder): sadržaj sekcija naslovne, zaglavlja i footera kao JSON po bloku.
 * Prazna tabela znači „zadane vrijednosti iz koda“; svako čuvanje ostavlja verziju u historiji (vraćanje).
 */
const rls = (t: string) => `
ALTER TABLE ${t} ENABLE ROW LEVEL SECURITY;
ALTER TABLE ${t} FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON ${t};
CREATE POLICY tenant_isolation ON ${t}
  USING ("tenantId" = current_setting('app.tenant', true) OR current_setting('app.tenant', true) = '*')
  WITH CHECK ("tenantId" = current_setting('app.tenant', true) OR current_setting('app.tenant', true) = '*');`;

export const m0019_site_blocks = {
  id: '0019_site_blocks',
  up: `
CREATE TABLE IF NOT EXISTS site_blocks (
  "tenantId" text NOT NULL DEFAULT mtto_current_tenant() REFERENCES tenants("id"),
  "key" text NOT NULL CHECK ("key" IN ('home','header','footer')),
  "data" jsonb NOT NULL,
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  "updatedBy" text,
  PRIMARY KEY ("tenantId","key")
);
${rls('site_blocks')}
CREATE TABLE IF NOT EXISTS site_block_history (
  "id" text PRIMARY KEY,
  "tenantId" text NOT NULL DEFAULT mtto_current_tenant() REFERENCES tenants("id"),
  "key" text NOT NULL,
  "data" jsonb NOT NULL,
  "savedAt" timestamptz NOT NULL DEFAULT now(),
  "savedBy" text
);
CREATE INDEX IF NOT EXISTS site_block_history_key ON site_block_history ("tenantId","key","savedAt" DESC);
${rls('site_block_history')}
`,
};
