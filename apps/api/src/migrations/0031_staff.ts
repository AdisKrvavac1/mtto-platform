/**
 * Postavke korisnika, evidencija zaposlenih, radne grupe i interne obavijesti (ADR 0032).
 * - users: telefon, funkcija, fotografija, postavke obavijesti, rukovodilac sektora (headOf = ključevi sektora).
 * - employees: evidencija zaposlenih odvojena od naloga u CMS-u (veza s nalogom po e-mailu).
 * - work_groups / work_group_members: radne grupe; kreira ih administrator ili rukovodilac sektora.
 * - notices / notice_recipients: interne obavijesti sektoru, grupi ili pojedincima, s oznakom pročitano.
 * - documents: publika (sektori i grupe) za interne dokumente.
 */
const rls = (t: string) => `
ALTER TABLE ${t} ENABLE ROW LEVEL SECURITY;
ALTER TABLE ${t} FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON ${t};
CREATE POLICY tenant_isolation ON ${t}
  USING ("tenantId" = current_setting('app.tenant', true) OR current_setting('app.tenant', true) = '*')
  WITH CHECK ("tenantId" = current_setting('app.tenant', true) OR current_setting('app.tenant', true) = '*');`;
const tenant = `"tenantId" text NOT NULL DEFAULT mtto_current_tenant() REFERENCES tenants("id")`;

export const m0031_staff = {
  id: '0031_staff',
  up: `
ALTER TABLE users ADD COLUMN IF NOT EXISTS "phone" text NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS "jobTitle" text NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS "avatarId" text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS "headOf" text[] NOT NULL DEFAULT '{}';
ALTER TABLE users ADD COLUMN IF NOT EXISTS "prefs" jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE TABLE IF NOT EXISTS employees (
  "id" text PRIMARY KEY,
  ${tenant},
  "firstName" text NOT NULL,
  "lastName" text NOT NULL,
  "email" text NOT NULL DEFAULT '',
  "phone" text NOT NULL DEFAULT '',
  "jobTitle" text NOT NULL DEFAULT '',
  "sector" text,
  "office" text NOT NULL DEFAULT '',
  "active" boolean NOT NULL DEFAULT true,
  "source" text NOT NULL DEFAULT 'RUCNO',
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS employees_email_key ON employees("tenantId", lower("email")) WHERE "email" <> '';
CREATE INDEX IF NOT EXISTS employees_sector_idx ON employees("sector");
${rls('employees')}

CREATE TABLE IF NOT EXISTS work_groups (
  "id" text PRIMARY KEY,
  ${tenant},
  "name" text NOT NULL,
  "description" text NOT NULL DEFAULT '',
  "sector" text,
  "ownerId" text NOT NULL,
  "ownerName" text NOT NULL DEFAULT '',
  "archived" boolean NOT NULL DEFAULT false,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);
${rls('work_groups')}

CREATE TABLE IF NOT EXISTS work_group_members (
  ${tenant},
  "groupId" text NOT NULL REFERENCES work_groups("id") ON DELETE CASCADE,
  "employeeId" text NOT NULL REFERENCES employees("id") ON DELETE CASCADE,
  "coordinator" boolean NOT NULL DEFAULT false,
  PRIMARY KEY ("groupId","employeeId")
);
CREATE INDEX IF NOT EXISTS work_group_members_emp_idx ON work_group_members("employeeId");
${rls('work_group_members')}

CREATE TABLE IF NOT EXISTS notices (
  "id" text PRIMARY KEY,
  ${tenant},
  "title" text NOT NULL,
  "body" text NOT NULL DEFAULT '',
  "authorId" text NOT NULL,
  "authorName" text NOT NULL DEFAULT '',
  "sectors" text[] NOT NULL DEFAULT '{}',
  "groups" text[] NOT NULL DEFAULT '{}',
  "documentId" text REFERENCES documents("id") ON DELETE SET NULL,
  "eventId" text REFERENCES calendar_events("id") ON DELETE SET NULL,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);
${rls('notices')}

CREATE TABLE IF NOT EXISTS notice_recipients (
  ${tenant},
  "noticeId" text NOT NULL REFERENCES notices("id") ON DELETE CASCADE,
  "employeeId" text NOT NULL REFERENCES employees("id") ON DELETE CASCADE,
  "emailed" boolean NOT NULL DEFAULT false,
  "readAt" timestamptz,
  PRIMARY KEY ("noticeId","employeeId")
);
CREATE INDEX IF NOT EXISTS notice_recipients_emp_idx ON notice_recipients("employeeId");
${rls('notice_recipients')}

ALTER TABLE documents ADD COLUMN IF NOT EXISTS "audienceSectors" text[] NOT NULL DEFAULT '{}';
ALTER TABLE documents ADD COLUMN IF NOT EXISTS "audienceGroups" text[] NOT NULL DEFAULT '{}';
`,
};
