/**
 * F4-11: pretplate na obavijesti (dvostruka potvrda, odjava jednim klikom) i zaglavlja e-maila (List-Unsubscribe).
 * Privola se čuva kao tekst i verzija teksta u trenutku prijave, uz sažetak IP adrese (ne sama adresa).
 */
const rls = (t: string) => `
ALTER TABLE ${t} ENABLE ROW LEVEL SECURITY;
ALTER TABLE ${t} FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON ${t};
CREATE POLICY tenant_isolation ON ${t}
  USING ("tenantId" = current_setting('app.tenant', true) OR current_setting('app.tenant', true) = '*')
  WITH CHECK ("tenantId" = current_setting('app.tenant', true) OR current_setting('app.tenant', true) = '*');`;

export const m0020_subscriptions = {
  id: '0020_subscriptions',
  up: `
CREATE TABLE IF NOT EXISTS subscribers (
  "id" text PRIMARY KEY,
  "tenantId" text NOT NULL DEFAULT mtto_current_tenant() REFERENCES tenants("id"),
  "email" text NOT NULL,
  "topics" text[] NOT NULL CHECK (cardinality("topics") > 0),
  "lang" text NOT NULL DEFAULT 'bs',
  "token" text NOT NULL UNIQUE,
  "status" text NOT NULL DEFAULT 'CEKA_POTVRDU' CHECK ("status" IN ('CEKA_POTVRDU','AKTIVNA','ODJAVLJENA')),
  "consentText" text NOT NULL,
  "consentVersion" text NOT NULL,
  "ipHash" text,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "confirmedAt" timestamptz,
  "unsubscribedAt" timestamptz,
  "lastDigestAt" timestamptz,
  UNIQUE ("tenantId","email")
);
CREATE INDEX IF NOT EXISTS subscribers_active ON subscribers ("status","lastDigestAt");
${rls('subscribers')}
ALTER TABLE mail_outbox ADD COLUMN IF NOT EXISTS "headers" jsonb;
`,
};
