/**
 * F4-07: javne konsultacije s izvještajem o primjedbama.
 * - consultations: nacrt akta, plana ili zahtjeva za okolišnu dozvolu na javnom uvidu, s rokom za primjedbe
 * - consultation_comments: primjedbe građana i organizacija, odgovor Ministarstva i status (prihvaćena, odbijena…)
 * Primjedbe se objavljuju u izvještaju, s imenom samo ako je podnosilac to dozvolio; e-mail se nikad ne objavljuje.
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

export const m0027_consultations = {
  id: '0027_consultations',
  up: `
CREATE TABLE IF NOT EXISTS consultations (
  "id" text PRIMARY KEY,
  ${tenant},
  "slug" text NOT NULL,
  "title" text NOT NULL,
  "kind" text NOT NULL DEFAULT 'PROPIS' CHECK ("kind" IN ('PROPIS','PLAN','DOZVOLA','OSTALO')),
  "summary" text NOT NULL DEFAULT '',
  "body" text NOT NULL DEFAULT '',
  "sector" text,
  "permitId" text REFERENCES permits("id") ON DELETE SET NULL,
  "documents" jsonb NOT NULL DEFAULT '[]',
  "opensAt" timestamptz NOT NULL DEFAULT now(),
  "closesAt" timestamptz NOT NULL,
  "published" boolean NOT NULL DEFAULT false,
  "reportSummary" text NOT NULL DEFAULT '',
  "reportPublishedAt" timestamptz,
  "isDemo" boolean NOT NULL DEFAULT false,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  UNIQUE ("tenantId","slug"),
  CHECK ("closesAt" > "opensAt")
);
${rls('consultations')}

CREATE TABLE IF NOT EXISTS consultation_comments (
  "id" text PRIMARY KEY,
  ${tenant},
  "consultationId" text NOT NULL REFERENCES consultations("id") ON DELETE CASCADE,
  "name" text,
  "organization" text NOT NULL DEFAULT '',
  "email" text,
  "publishName" boolean NOT NULL DEFAULT false,
  "section" text NOT NULL DEFAULT '',
  "text" text NOT NULL,
  "status" text NOT NULL DEFAULT 'PRIMLJENA' CHECK ("status" IN ('PRIMLJENA','PRIHVACENA','DJELIMICNO','ODBIJENA','NIJE_PREDMET')),
  "response" text NOT NULL DEFAULT '',
  "hidden" boolean NOT NULL DEFAULT false,
  "hiddenReason" text NOT NULL DEFAULT '',
  "respondedBy" text,
  "respondedAt" timestamptz,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS consultation_comments_c ON consultation_comments("consultationId","createdAt");
${rls('consultation_comments')}
${addFooterLink('/javne-konsultacije', 'Javne konsultacije')}
`,
};
