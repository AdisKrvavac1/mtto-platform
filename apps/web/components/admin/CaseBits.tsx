'use client';
import { daysLeft } from '@/lib/cases';
import { dateShort } from '@/lib/format';

/** Rok predmeta: preostali dani, kašnjenje ili datum zatvaranja. */
export function Due({ c }: { c: { status: string; dueAt: string; closedAt: string | null } }) {
  if (c.closedAt) return <span className="text-cm-t2">Zatvoren {dateShort(c.closedAt)}</span>;
  const d = daysLeft(c.dueAt);
  if (c.status === 'DOPUNA') return <span className="text-cm-t2">Rok miruje</span>;
  return <span className={d < 0 ? 'font-medium text-cm-er' : d <= 3 ? 'font-medium text-cm-up' : 'text-cm-t2'}>{d < 0 ? `Kasni ${-d} d.` : d === 0 ? 'Danas' : `Još ${d} d.`}<span className="block text-[12px] font-normal text-cm-t3">{dateShort(c.dueAt)}</span></span>;
}

