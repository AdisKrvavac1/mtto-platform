/**
 * F4-11: web push obavijesti u pregledniku. Čuva se samo adresa push servisa preglednika i ključevi za šifriranje
 * poruke; nema imena ni e-maila. Neispravne pretplate (404/410 od push servisa) brišu se odmah.
 */
const rls = (t: string) => `
ALTER TABLE ${t} ENABLE ROW LEVEL SECURITY;
ALTER TABLE ${t} FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON ${t};
CREATE POLICY tenant_isolation ON ${t}
  USING ("tenantId" = current_setting('app.tenant', true) OR current_setting('app.tenant', true) = '*')
  WITH CHECK ("tenantId" = current_setting('app.tenant', true) OR current_setting('app.tenant', true) = '*');`;

export const m0022_push = {
  id: '0022_push',
  up: `
CREATE TABLE IF NOT EXISTS push_subscriptions (
  "id" text PRIMARY KEY,
  "tenantId" text NOT NULL DEFAULT mtto_current_tenant() REFERENCES tenants("id"),
  "endpoint" text NOT NULL UNIQUE,
  "p256dh" text NOT NULL,
  "auth" text NOT NULL,
  "topics" text[] NOT NULL CHECK (cardinality("topics") > 0),
  "lang" text NOT NULL DEFAULT 'bs',
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "lastSentAt" timestamptz,
  "lastOkAt" timestamptz,
  "failures" integer NOT NULL DEFAULT 0
);
${rls('push_subscriptions')}
`,
};
