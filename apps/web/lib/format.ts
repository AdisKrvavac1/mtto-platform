const MONTHS = ['januar', 'februar', 'mart', 'april', 'maj', 'juni', 'juli', 'august', 'septembar', 'oktobar', 'novembar', 'decembar'];

function parse(d: string | Date) {
  if (d instanceof Date) return d;
  return /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(d + 'T12:00:00') : new Date(d);
}

export function dateLong(d?: string | Date | null) {
  if (!d) return '';
  const x = new Date(parse(d).toLocaleString('en-US', { timeZone: 'Europe/Sarajevo' }));
  return `${x.getDate()}. ${MONTHS[x.getMonth()]} ${x.getFullYear()}.`;
}

export function dateShort(d?: string | Date | null) {
  if (!d) return '—';
  const p = sarajevo(parse(d));
  return `${p.day}. ${p.month}. ${p.year}.`;
}
/** Dijelovi datuma u Sarajevu, bez oslanjanja na ICU format za bs-BA (preglednici ga različito ispisuju). */
function sarajevo(x: Date) {
  const o = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Europe/Sarajevo' }).formatToParts(x).map((p) => [p.type, p.value]));
  return o as Record<'day' | 'month' | 'year' | 'hour' | 'minute', string>;
}

export function dateTime(d?: string | Date | null) {
  if (!d) return '';
  const p = sarajevo(parse(d));
  return `${p.day}. ${p.month}. ${p.year}. u ${p.hour}:${p.minute}`;
}

export function fileSize(b: number) {
  if (b > 1024 * 1024) return `${(b / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;
  return `${Math.max(1, Math.round(b / 1024))} KB`;
}

export function fileExt(name: string) {
  return (name.split('.').pop() || '').toUpperCase();
}

export function daysUntil(d?: string | null) {
  if (!d) return null;
  return Math.ceil((parse(d).getTime() - Date.now()) / 864e5);
}

export const POST_TYPE: Record<string, string> = { VIJEST: 'Vijest', JAVNI_POZIV: 'Javni poziv', SAOPCENJE: 'Saopćenje' };
export const DOC_TYPE: Record<string, string> = { ZAKON: 'Zakon', PRAVILNIK: 'Pravilnik', ODLUKA: 'Odluka / rješenje', OBRAZAC: 'Obrazac', UPUTSTVO: 'Uputstvo', IZVJESTAJ: 'Izvještaj', OSTALO: 'Ostalo' };
export const PERMIT_STATUS: Record<string, { label: string; cls: string }> = {
  VAZECA: { label: 'Važeća', cls: 'bg-eko-green-light text-eko-green border border-eko-green-border' },
  U_OBNOVI: { label: 'U obnovi', cls: 'bg-herzeg-gold-soft text-[#786000] border border-herzeg-gold' },
  ISTEKLA: { label: 'Istekla', cls: 'bg-error-container text-on-error-container border border-error/20' },
};

/** Kratki datum na karticama vijesti (Figma: „27. nov 2026“). */
export function dateCard(d?: string | Date | null) {
  if (!d) return '';
  const x = new Date(parse(d).toLocaleString('en-US', { timeZone: 'Europe/Sarajevo' }));
  return `${x.getDate()}. ${MONTHS[x.getMonth()].slice(0, 3)} ${x.getFullYear()}`;
}
/** Dugi datum bez završne tačke (Figma: „18. novembar 2026“). */
export function dateFull(d?: string | Date | null) {
  return dateLong(d).replace(/\.$/, '');
}
