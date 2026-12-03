/** Moduli po korisniku (ADR 0033): administrator suzi šta korisnik vidi u CMS-u (prazno = sve što uloga dozvoljava). */
export const m0032_user_modules = {
  id: '0032_user_modules',
  up: `ALTER TABLE users ADD COLUMN IF NOT EXISTS "modules" text[] NOT NULL DEFAULT '{}';`,
};
