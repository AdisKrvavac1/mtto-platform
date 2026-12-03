// Kalendar CMS-a: tipovi, boje po vrsti (Untitled UI utility boje) i pomoćne funkcije za datume (sedmica počinje ponedjeljkom).
export type Kind = 'DOGADJAJ' | 'SASTANAK' | 'AKTIVNOST' | 'NAPOMENA' | 'OBJAVA' | 'KONKURS' | 'ROK';
export type Person = { id: string; name: string; email: string; role?: string };
export type Participant = { userId: string; canEdit: boolean; name?: string; email?: string };
export type CalEvent = {
  id: string; title: string; kind: Kind; description: string; location: string; startsAt: string; endsAt: string; allDay: boolean;
  visibility: 'PRIVATNO' | 'JAVNO'; ownerId: string; ownerName: string; sector: string | null; link: string; archived: boolean;
  participantCount?: number; myCanEdit?: boolean | null; participants?: Participant[];
  my?: { owner: boolean; canEdit: boolean; canDelete: boolean; guest: boolean };
  repeat?: Repeat; repeatUntil?: string | null; seriesId?: string;
  /** sistemska stavka (objava, poziv, konsultacije): samo pregled */
  source?: string;
};

export type Repeat = 'NE' | 'DNEVNO' | 'RADNI_DANI' | 'SEDMICNO' | 'MJESECNO';
export const REPEAT: Record<Repeat, string> = { NE: 'Ne ponavlja se', DNEVNO: 'Svaki dan', RADNI_DANI: 'Radnim danima', SEDMICNO: 'Svake sedmice', MJESECNO: 'Svakog mjeseca' };
export const KINDS: Record<Kind, string> = { DOGADJAJ: 'Događaj', SASTANAK: 'Sastanak', AKTIVNOST: 'Aktivnost', NAPOMENA: 'Napomena', OBJAVA: 'Objava', KONKURS: 'Konkurs / javni poziv', ROK: 'Rok' };

// bg-50, border-200, naslov-700, vrijeme-600, tačka-500
export const TONE: Record<Kind, { bg: string; border: string; title: string; time: string; dot: string }> = {
  DOGADJAJ: { bg: '#eff6ff', border: '#bfdbfe', title: '#1d4ed8', time: '#2563eb', dot: '#3b82f6' },
  SASTANAK: { bg: '#eef2ff', border: '#c7d2fe', title: '#4338ca', time: '#4f46e5', dot: '#6366f1' },
  AKTIVNOST: { bg: '#ecfdf5', border: '#a7f3d0', title: '#047857', time: '#059669', dot: '#10b981' },
  NAPOMENA: { bg: '#fffbeb', border: '#fde68a', title: '#b45309', time: '#d97706', dot: '#f59e0b' },
  OBJAVA: { bg: '#f9f5ff', border: '#e9d7fe', title: '#6941c6', time: '#7f56d9', dot: '#9e77ed' },
  KONKURS: { bg: '#fff7ed', border: '#fed7aa', title: '#c2410c', time: '#ea580c', dot: '#f97316' },
  ROK: { bg: '#fdf2f8', border: '#fbcfe8', title: '#be185d', time: '#db2777', dot: '#ec4899' },
};

export const MONTHS = ['januar', 'februar', 'mart', 'april', 'maj', 'juni', 'juli', 'august', 'septembar', 'oktobar', 'novembar', 'decembar'];
export const MONTHS_SHORT = ['JAN', 'FEB', 'MAR', 'APR', 'MAJ', 'JUN', 'JUL', 'AUG', 'SEP', 'OKT', 'NOV', 'DEC'];
export const DAYS = ['Pon', 'Uto', 'Sri', 'Čet', 'Pet', 'Sub', 'Ned'];

export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, d.getHours(), d.getMinutes());
export const startOfWeek = (d: Date) => addDays(startOfDay(d), -((d.getDay() + 6) % 7));
export const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
export const hm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
export const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const longDate = (d: Date) => `${d.getDate()}. ${MONTHS[d.getMonth()]} ${d.getFullYear()}.`;

/** ISO broj sedmice. */
export function isoWeek(d: Date) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t.getTime() - y0.getTime()) / 864e5 + 1) / 7);
}

/** Da li stavka pada na dan d (višednevne se prikazuju svaki dan). */
export const onDay = (e: CalEvent, d: Date) => {
  const s = new Date(e.startsAt), en = new Date(e.endsAt);
  const d0 = startOfDay(d), d1 = addDays(d0, 1);
  return s < d1 && (en > d0 || (+en === +s && s >= d0));
};

/** Raspored preklapanja u danu: svakoj stavci kolona i broj kolona u njenoj grupi. */
export function lanes(list: CalEvent[]) {
  const sorted = [...list].sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt) || +new Date(b.endsAt) - +new Date(a.endsAt));
  const out = new Map<string, { col: number; cols: number }>();
  let group: CalEvent[] = []; let ends: number[] = []; let groupEnd = 0;
  const flush = () => { const n = ends.length; group.forEach((g) => { out.get(g.id)!.cols = n; }); group = []; ends = []; };
  for (const e of sorted) {
    const s = +new Date(e.startsAt); const en = Math.max(+new Date(e.endsAt), s + 30 * 60e3);
    if (group.length && s >= groupEnd) flush();
    let col = ends.findIndex((x) => x <= s);
    if (col < 0) { col = ends.length; ends.push(en); } else ends[col] = en;
    out.set(e.id, { col, cols: 1 }); group.push(e); groupEnd = Math.max(groupEnd, en);
  }
  flush();
  return out;
}
