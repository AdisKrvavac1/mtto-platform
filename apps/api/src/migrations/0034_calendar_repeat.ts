/** Kalendar: ponavljajući događaji (ADR 0035). repeat: NE | DNEVNO | RADNI_DANI | SEDMICNO | MJESECNO; repeatUntil: zadnji dan (uključivo). */
export const m0034_calendar_repeat = {
  id: '0034_calendar_repeat',
  up: `
ALTER TABLE calendar_events ADD COLUMN IF NOT EXISTS "repeat" text NOT NULL DEFAULT 'NE';
ALTER TABLE calendar_events ADD COLUMN IF NOT EXISTS "repeatUntil" timestamptz;
ALTER TABLE users ADD COLUMN IF NOT EXISTS "ui" jsonb NOT NULL DEFAULT '{}'::jsonb;
`,
};
