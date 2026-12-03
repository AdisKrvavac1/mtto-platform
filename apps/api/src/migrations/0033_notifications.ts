/**
 * Obavještenja zaposlenima u CMS-u (ADR 0034): zvono u meniju, e-mail i web push po vrsti događaja.
 * - user_notifications: lista u CMS-u (pročitano / nepročitano).
 * - staff_push_subscriptions: push pretplate preglednika prijavljenog korisnika (odvojeno od pretplata građana).
 * - users.prefs: { kind: { email, push } } po vrsti (kalendar, obavijesti, odobrenja, predmeti, rokovi).
 */
const rls = (t: string) => `
ALTER TABLE ${t} ENABLE ROW LEVEL SECURITY;
ALTER TABLE ${t} FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON ${t};
CREATE POLICY tenant_isolation ON ${t}
  USING ("tenantId" = current_setting('app.tenant', true) OR current_setting('app.tenant', true) = '*')
  WITH CHECK ("tenantId" = current_setting('app.tenant', true) OR current_setting('app.tenant', true) = '*');`;
const tenant = `"tenantId" text NOT NULL DEFAULT mtto_current_tenant() REFERENCES tenants("id")`;

export const m0033_notifications = {
  id: '0033_notifications',
  up: `
CREATE TABLE IF NOT EXISTS user_notifications (
  "id" text PRIMARY KEY,
  ${tenant},
  "userId" text NOT NULL,
  "kind" text NOT NULL,
  "title" text NOT NULL,
  "body" text NOT NULL DEFAULT '',
  "url" text NOT NULL DEFAULT '',
  "readAt" timestamptz,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS user_notifications_user_idx ON user_notifications("userId","createdAt" DESC);
${rls('user_notifications')}

CREATE TABLE IF NOT EXISTS staff_push_subscriptions (
  "id" text PRIMARY KEY,
  ${tenant},
  "userId" text NOT NULL,
  "endpoint" text NOT NULL,
  "p256dh" text NOT NULL,
  "auth" text NOT NULL,
  "failures" integer NOT NULL DEFAULT 0,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  UNIQUE ("tenantId","endpoint")
);
${rls('staff_push_subscriptions')}
`,
};
