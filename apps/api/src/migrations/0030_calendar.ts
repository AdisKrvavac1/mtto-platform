/**
 * Kalendar CMS-a: događaji, aktivnosti, sastanci, napomene, planirane objave, konkursi i rokovi.
 * Vidljivost: PRIVATNO (vlasnik i pozvani), JAVNO (svi korisnici CMS-a). Na javni portal ništa ne ide.
 * Pozvani korisnici (calendar_event_users) mogu samo pregledati ili i uređivati događaj.
 */
const rls = (t: string) => `
ALTER TABLE ${t} ENABLE ROW LEVEL SECURITY;
ALTER TABLE ${t} FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON ${t};
CREATE POLICY tenant_isolation ON ${t}
  USING ("tenantId" = current_setting('app.tenant', true) OR current_setting('app.tenant', true) = '*')
  WITH CHECK ("tenantId" = current_setting('app.tenant', true) OR current_setting('app.tenant', true) = '*');`;

export const m0030_calendar = {
  id: '0030_calendar',
  up: `
CREATE TABLE IF NOT EXISTS calendar_events (
  "id" text PRIMARY KEY,
  "tenantId" text NOT NULL DEFAULT mtto_current_tenant() REFERENCES tenants("id"),
  "title" text NOT NULL,
  "kind" text NOT NULL DEFAULT 'DOGADJAJ',
  "description" text NOT NULL DEFAULT '',
  "location" text NOT NULL DEFAULT '',
  "startsAt" timestamptz NOT NULL,
  "endsAt" timestamptz NOT NULL,
  "allDay" boolean NOT NULL DEFAULT false,
  "visibility" text NOT NULL DEFAULT 'PRIVATNO',
  "ownerId" text NOT NULL,
  "ownerName" text NOT NULL DEFAULT '',
  "sector" text,
  "link" text NOT NULL DEFAULT '',
  "archived" boolean NOT NULL DEFAULT false,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  CHECK ("endsAt" >= "startsAt")
);
CREATE INDEX IF NOT EXISTS calendar_events_range_idx ON calendar_events("startsAt","endsAt");
CREATE INDEX IF NOT EXISTS calendar_events_owner_idx ON calendar_events("ownerId");
${rls('calendar_events')}

CREATE TABLE IF NOT EXISTS calendar_event_users (
  "tenantId" text NOT NULL DEFAULT mtto_current_tenant() REFERENCES tenants("id"),
  "eventId" text NOT NULL REFERENCES calendar_events("id") ON DELETE CASCADE,
  "userId" text NOT NULL,
  "canEdit" boolean NOT NULL DEFAULT false,
  "addedAt" timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY ("eventId","userId")
);
CREATE INDEX IF NOT EXISTS calendar_event_users_user_idx ON calendar_event_users("userId");
${rls('calendar_event_users')}
`,
};
