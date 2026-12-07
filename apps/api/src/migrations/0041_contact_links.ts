/**
 * Kontakt je od b81c83e na /kontakt, ali meni i footer sačuvani u CMS-u (site_blocks) i dalje vode na /o-nama#kontakt.
 * Stari linkovi se zamjenjuju u svim sačuvanim blokovima (zaglavlje, footer, naslovna); stavci „Kontakt“ u meniju
 * postavlja se i aktivna putanja /kontakt. Ostali sadržaj blokova ostaje kakav je.
 */
export const m0041_contact_links = {
  id: '0041_contact_links',
  up: `
UPDATE site_blocks SET "data" = replace(replace("data"::text, '"/o-nama#kontakt"', '"/kontakt"'), '"/o-nama#upit"', '"/kontakt#upit"')::jsonb, "updatedAt" = now()
WHERE "data"::text LIKE '%"/o-nama#kontakt"%' OR "data"::text LIKE '%"/o-nama#upit"%';

UPDATE site_blocks b SET "data" = jsonb_set(b."data", '{nav}', (
    SELECT jsonb_agg(CASE WHEN n->>'href' = '/kontakt' THEN jsonb_set(n, '{match}', '["/kontakt"]'::jsonb) ELSE n END ORDER BY o)
    FROM jsonb_array_elements(b."data"->'nav') WITH ORDINALITY x(n, o)))
WHERE b."key" = 'header' AND jsonb_typeof(b."data"->'nav') = 'array' AND jsonb_array_length(b."data"->'nav') > 0;
`,
};
