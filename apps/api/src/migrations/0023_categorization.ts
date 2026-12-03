/**
 * F4-01: tok kategorizacije smještajnog objekta.
 * - categorization_inspections: komisijski pregled vezan uz predmet (termin, mjesto, članovi, nalaz, preporuka)
 * - cases."registryEntryId": predmet iz kojeg je upisana ili obnovljena kategorija u registru
 * - categorization_reminders: poslani podsjetnici pred istek kategorije (jedan po vrsti i roku važenja)
 */
const rls = (t: string) => `
ALTER TABLE ${t} ENABLE ROW LEVEL SECURITY;
ALTER TABLE ${t} FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON ${t};
CREATE POLICY tenant_isolation ON ${t}
  USING ("tenantId" = current_setting('app.tenant', true) OR current_setting('app.tenant', true) = '*')
  WITH CHECK ("tenantId" = current_setting('app.tenant', true) OR current_setting('app.tenant', true) = '*');`;
const tenant = `"tenantId" text NOT NULL DEFAULT mtto_current_tenant() REFERENCES tenants("id")`;

export const m0023_categorization = {
  id: '0023_categorization',
  up: `
CREATE TABLE IF NOT EXISTS categorization_inspections (
  "id" text PRIMARY KEY,
  ${tenant},
  "caseId" text NOT NULL REFERENCES cases("id") ON DELETE CASCADE,
  "scheduledAt" timestamptz NOT NULL,
  "location" text NOT NULL,
  "members" text[] NOT NULL DEFAULT '{}',
  "status" text NOT NULL DEFAULT 'PLANIRAN' CHECK ("status" IN ('PLANIRAN','OBAVLJEN','OTKAZAN')),
  "recommended" text CHECK ("recommended" IN ('1','2','3','4','5','NE_ISPUNJAVA')),
  "findings" text NOT NULL DEFAULT '',
  "createdBy" text,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS categorization_inspections_case ON categorization_inspections("caseId","scheduledAt");
${rls('categorization_inspections')}

ALTER TABLE cases ADD COLUMN IF NOT EXISTS "registryEntryId" text REFERENCES registry_entries("id") ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS cases_registry_entry ON cases("registryEntryId") WHERE "registryEntryId" IS NOT NULL;

CREATE TABLE IF NOT EXISTS categorization_reminders (
  ${tenant},
  "entryId" text NOT NULL REFERENCES registry_entries("id") ON DELETE CASCADE,
  "validTo" date NOT NULL,
  "kind" text NOT NULL CHECK ("kind" IN ('90','30','ISTEKLA')),
  "sentTo" text,
  "sentAt" timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY ("entryId","validTo","kind")
);
${rls('categorization_reminders')}
`,
};
