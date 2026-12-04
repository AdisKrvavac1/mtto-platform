/** Režim „U izradi“ po instituciji (ADR 0039): dok je uključen, portal i CMS vidi samo administrator platforme. */
export const m0039_maintenance = {
  id: '0039_maintenance',
  up: `
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS "maintenance" boolean NOT NULL DEFAULT false;
`,
};
