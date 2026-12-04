/**
 * Brisanje demo institucije (ADR 0037): podaci se brišu, a zapis institucije ostaje kao "obrisana" (deletedAt),
 * jer je dnevnik nepromjenjiv i ulančan kroz sve institucije (0005), pa njegovi zapisi ostaju radi revizije.
 */
export const m0038_tenant_delete = {
  id: '0038_tenant_delete',
  up: `
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS "deletedAt" timestamptz;
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS "deletedBy" text;
`,
};
