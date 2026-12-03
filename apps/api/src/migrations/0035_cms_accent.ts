/** CMS: tamnoplava portala postaje zadana akcentna boja. Probna zadana vrijednost 'ljubicasta' (spremljena uz ostale postavke izgleda) se briše, pa korisnik dobija novu zadanu. */
export const m0035_cms_accent = {
  id: '0035_cms_accent',
  up: `
UPDATE users SET "ui" = "ui" - 'accent' WHERE "ui"->>'accent' = 'ljubicasta';
`,
};
