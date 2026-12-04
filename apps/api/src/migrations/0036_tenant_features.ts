/**
 * Katalog modula po instituciji (ADR 0037).
 * - tenant_features: uključen/isključen modul kataloga po instituciji (+ postavke); bez zapisa vrijedi zadano iz catalog.ts
 * - tenants."demo": demo institucija se jasno označava (pravilo: demo podaci kao demo)
 * - users."platformAdmin": administrator platforme (upravlja institucijama), odvojen od administratora institucije;
 *   dodjeljuje se samo skriptom (npm run platform-admin -w apps/api -- <email>), nikad iz CMS-a
 * MTTO zadržava sve što danas koristi: resorne module, uvoz i NASA FIRMS.
 */
export const m0036_tenant_features = {
  id: '0036_tenant_features',
  up: `
CREATE TABLE IF NOT EXISTS tenant_features (
  "tenantId" text NOT NULL REFERENCES tenants("id") ON DELETE CASCADE,
  "feature" text NOT NULL,
  "enabled" boolean NOT NULL,
  "settings" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  "updatedBy" text,
  PRIMARY KEY ("tenantId","feature")
);
ALTER TABLE tenant_features ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_features FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON tenant_features;
CREATE POLICY tenant_isolation ON tenant_features
  USING ("tenantId" = current_setting('app.tenant', true) OR current_setting('app.tenant', true) = '*')
  WITH CHECK ("tenantId" = current_setting('app.tenant', true) OR current_setting('app.tenant', true) = '*');

ALTER TABLE tenants ADD COLUMN IF NOT EXISTS "demo" boolean NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS "platformAdmin" boolean NOT NULL DEFAULT false;

INSERT INTO tenant_features ("tenantId","feature","enabled","updatedBy") VALUES
  ('mtto','okolis',true,'migracija 0036'), ('mtto','trgovina',true,'migracija 0036'), ('mtto','inspekcija',true,'migracija 0036'),
  ('mtto','firms',true,'migracija 0036'), ('mtto','uvoz',true,'migracija 0036')
ON CONFLICT DO NOTHING;
`,
};
