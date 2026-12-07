/**
 * F3-05: evidencija sigurnosnih incidenata i prijava propusta (ADR 0041).
 * Link „Prijava sigurnosnog propusta“ dodaje se i u footer sačuvan u CMS-u (kao 0024).
 * Jedna tabela za prijave izvana (portal /sigurnost, security.txt) i interne incidente.
 * Povrede ličnih podataka se evidentiraju po čl. 35 st. 5 Zakona o zaštiti ličnih podataka BiH (12/25):
 * činjenice, posljedice i poduzete mjere, rok od 72 sata za obavještenje Agenciji.
 */
import { addFooterLink } from './0024_footer_links';

const rls = (t: string) => `
ALTER TABLE ${t} ENABLE ROW LEVEL SECURITY;
ALTER TABLE ${t} FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON ${t};
CREATE POLICY tenant_isolation ON ${t}
  USING ("tenantId" = current_setting('app.tenant', true) OR current_setting('app.tenant', true) = '*')
  WITH CHECK ("tenantId" = current_setting('app.tenant', true) OR current_setting('app.tenant', true) = '*');`;
const tenant = `"tenantId" text NOT NULL DEFAULT mtto_current_tenant() REFERENCES tenants("id")`;

export const m0040_security_incidents = {
  id: '0040_security_incidents',
  up: `
CREATE TABLE IF NOT EXISTS security_incidents (
  "id" text PRIMARY KEY,
  ${tenant},
  "number" text NOT NULL,
  "source" text NOT NULL DEFAULT 'INTERNO',
  "title" text NOT NULL,
  "description" text NOT NULL DEFAULT '',
  "category" text NOT NULL DEFAULT 'OSTALO',
  "severity" text,
  "status" text NOT NULL DEFAULT 'NOVO',
  "affectedUrl" text NOT NULL DEFAULT '',
  "reporterName" text,
  "reporterEmail" text,
  "assigneeId" text,
  "detectedAt" timestamptz NOT NULL DEFAULT now(),
  "personalData" boolean NOT NULL DEFAULT false,
  "affectedSubjects" integer,
  "affectedRecords" integer,
  "consequences" text NOT NULL DEFAULT '',
  "measures" text NOT NULL DEFAULT '',
  "agencyNotifiedAt" timestamptz,
  "agencyNotRequired" text,
  "subjectsNotifiedAt" timestamptz,
  "agencyReminderAt" timestamptz,
  "lessons" text NOT NULL DEFAULT '',
  "timeline" jsonb NOT NULL DEFAULT '[]',
  "closedAt" timestamptz,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  UNIQUE ("tenantId","number")
);
CREATE INDEX IF NOT EXISTS security_incidents_status_idx ON security_incidents("tenantId","status","createdAt" DESC);
${rls('security_incidents')}
${addFooterLink('/sigurnost', 'Prijava sigurnosnog propusta')}
`,
};
