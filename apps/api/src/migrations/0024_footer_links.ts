/**
 * Footer sačuvan u CMS-u (site_blocks) zamjenjuje zadane kolone u cijelosti, pa stranice dodane poslije
 * (Obavijesti, Otvoreni podaci, Zaštita podataka) nisu imale link. Dodaju se u kolonu „Informacije“
 * (ili zadnju kolonu) samo ako ih urednik već nema; ostali sadržaj footera ostaje kakav jeste.
 */
export const addFooterLink = (href: string, label: string) => `
UPDATE site_blocks b SET "data" = jsonb_set(b."data", ARRAY['columns', idx::text, 'links'],
    (b."data"->'columns'->idx->'links') || jsonb_build_array(jsonb_build_object('label', '${label}', 'href', '${href}'))),
  "updatedAt" = now()
FROM (
  SELECT s."tenantId", s."key", COALESCE(
    (SELECT (o - 1)::int FROM jsonb_array_elements(s."data"->'columns') WITH ORDINALITY c(col, o) WHERE c.col->>'title' = 'Informacije' LIMIT 1),
    jsonb_array_length(s."data"->'columns') - 1) idx
  FROM site_blocks s
  WHERE s."key" = 'footer' AND jsonb_typeof(s."data"->'columns') = 'array' AND jsonb_array_length(s."data"->'columns') > 0
    AND NOT (s."data"->'columns') @? '$[*].links[*] ? (@.href == "${href}")'
) t
WHERE b."tenantId" = t."tenantId" AND b."key" = t."key";`;

export const m0024_footer_links = {
  id: '0024_footer_links',
  up: `
${addFooterLink('/obavijesti', 'Obavijesti i RSS')}
${addFooterLink('/otvoreni-podaci', 'Otvoreni podaci')}
${addFooterLink('/zastita-podataka', 'Zaštita podataka')}
`,
};
