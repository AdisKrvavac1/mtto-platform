'use client';
// Prikazi kalendara: mjesec, sedmica, dan i lista (Untitled UI „Calendar“).
import { useEffect, useRef } from 'react';
import { DAYS, KINDS, MONTHS, TONE, addDays, hm, lanes, longDate, onDay, sameDay, startOfDay, startOfWeek, type CalEvent } from './model';

type Open = (e: CalEvent) => void;
type Create = (d: Date, allDay?: boolean) => void;

export function Chip({ e, onOpen, compact = true }: { e: CalEvent; onOpen: Open; compact?: boolean }) {
  const t = TONE[e.kind];
  const sys = !!e.source;
  return (
    <button type="button" onClick={(ev) => { ev.stopPropagation(); onOpen(e); }} title={`${e.title}${sys ? ` (${e.source})` : ''}`}
      className={`flex w-full min-w-0 items-center gap-1 rounded-[6px] border px-2 py-1 text-left text-[12px] leading-[18px] ${sys ? 'border-dashed' : ''} ${e.archived ? 'opacity-60' : ''}`}
      style={{ background: t.bg, borderColor: t.border }}>
      {(e.kind === 'ROK' || e.kind === 'NAPOMENA' || e.allDay) && <span className="size-1.5 shrink-0 rounded-full" style={{ background: t.dot }} />}
      <span className="min-w-0 flex-1 truncate font-semibold" style={{ color: t.title }}>{e.title}</span>
      {compact && !e.allDay && <span className="shrink-0" style={{ color: t.time }}>{hm(new Date(e.startsAt))}</span>}
    </button>
  );
}

export function MonthView({ cursor, events, onOpen, onCreate, onDay: pickDay }: { cursor: Date; events: CalEvent[]; onOpen: Open; onCreate: Create; onDay: (d: Date) => void }) {
  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const start = startOfWeek(first);
  const weeks = Math.ceil(((first.getDay() + 6) % 7 + new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate()) / 7);
  const today = new Date();
  const MAX = 3;
  return (
    <div className="overflow-x-auto">
      <div className="min-w-[760px]">
        <div className="grid grid-cols-7 border-b border-[#e5e5e5] bg-[#fafafa]">{DAYS.map((d) => <p key={d} className="py-2 text-center text-[12px] leading-[18px] font-semibold text-[#525252]">{d}</p>)}</div>
        <div className="grid grid-cols-7">
          {Array.from({ length: weeks * 7 }, (_, i) => {
            const d = addDays(start, i);
            const inMonth = d.getMonth() === cursor.getMonth();
            const list = events.filter((e) => onDay(e, d)).sort((a, b) => Number(b.allDay) - Number(a.allDay) || +new Date(a.startsAt) - +new Date(b.startsAt));
            const isToday = sameDay(d, today);
            return (
              <div key={i} onClick={() => onCreate(d, true)} className={`group flex min-h-[128px] cursor-pointer flex-col gap-1 border-b border-r border-[#e5e5e5] p-2 [&:nth-child(7n)]:border-r-0 ${inMonth ? 'bg-white' : 'bg-[#fafafa]'} hover:bg-[var(--br-25)]`}>
                <button type="button" onClick={(ev) => { ev.stopPropagation(); pickDay(d); }} aria-label={`Prikaži dan ${longDate(d)}`}
                  className={`flex size-6 items-center justify-center rounded-full text-[12px] leading-[18px] font-semibold ${isToday ? 'bg-[var(--br-600)] text-white' : inMonth ? 'text-[#404040] hover:bg-[#f5f5f5]' : 'text-[#a3a3a3]'}`}>{d.getDate()}</button>
                {list.slice(0, MAX).map((e) => <Chip key={e.id} e={e} onOpen={onOpen} />)}
                {list.length > MAX && <button type="button" onClick={(ev) => { ev.stopPropagation(); pickDay(d); }} className="px-2 text-left text-[12px] leading-[18px] font-semibold text-[#525252] hover:text-[#171717]">još {list.length - MAX}…</button>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const HOUR = 64;

export function TimeGrid({ days, events, onOpen, onCreate }: { days: Date[]; events: CalEvent[]; onOpen: Open; onCreate: Create }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (box.current) box.current.scrollTop = 7 * HOUR; }, [days.length]);
  const today = new Date();
  const allDay = (d: Date) => events.filter((e) => onDay(e, d) && (e.allDay || !sameDay(new Date(e.startsAt), new Date(e.endsAt)) && !(sameDay(new Date(e.startsAt), d) && sameDay(new Date(e.endsAt), d))));
  const timed = (d: Date) => events.filter((e) => !e.allDay && sameDay(new Date(e.startsAt), d) && (sameDay(new Date(e.endsAt), d) || +new Date(e.endsAt) === +new Date(e.startsAt)));
  const cols = `56px repeat(${days.length}, minmax(${days.length > 1 ? 120 : 240}px, 1fr))`;
  const nowTop = (today.getHours() * 60 + today.getMinutes()) * (HOUR / 60);
  return (
    <div className="overflow-x-auto">
      <div style={{ minWidth: days.length > 1 ? 900 : 320 }}>
        <div className="grid border-b border-[#e5e5e5] bg-[#fafafa]" style={{ gridTemplateColumns: cols }}>
          <span />
          {days.map((d) => (
            <p key={+d} className="border-l border-[#e5e5e5] py-2 text-center text-[12px] leading-[18px] font-semibold text-[#525252]">
              {DAYS[(d.getDay() + 6) % 7]} <span className={`ml-1 inline-flex size-6 items-center justify-center rounded-full ${sameDay(d, today) ? 'bg-[var(--br-600)] text-white' : 'text-[#171717]'}`}>{d.getDate()}</span>
            </p>
          ))}
        </div>
        <div className="grid border-b border-[#e5e5e5]" style={{ gridTemplateColumns: cols }}>
          <span className="px-2 py-1.5 text-right text-[12px] leading-[18px] text-[#737373]">Cijeli dan</span>
          {days.map((d) => <div key={+d} onClick={() => onCreate(d, true)} className="flex min-h-9 cursor-pointer flex-col gap-1 border-l border-[#e5e5e5] p-1">{allDay(d).map((e) => <Chip key={e.id} e={e} onOpen={onOpen} compact={false} />)}</div>)}
        </div>
        <div ref={box} className="relative max-h-[640px] overflow-y-auto">
          <div className="grid" style={{ gridTemplateColumns: cols, height: 24 * HOUR }}>
            <div className="relative">{Array.from({ length: 24 }, (_, h) => <span key={h} className="absolute right-2 -translate-y-1/2 text-[12px] leading-[18px] text-[#737373]" style={{ top: h * HOUR }}>{h ? `${String(h).padStart(2, '0')}:00` : ''}</span>)}</div>
            {days.map((d) => {
              const list = timed(d); const lay = lanes(list);
              return (
                <div key={+d} className="relative border-l border-[#e5e5e5]" onClick={(ev) => {
                  const r = (ev.currentTarget as HTMLDivElement).getBoundingClientRect();
                  const min = Math.max(0, Math.floor(((ev.clientY - r.top) / HOUR) * 2) * 30);
                  onCreate(new Date(d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(min / 60), min % 60));
                }}>
                  {Array.from({ length: 24 }, (_, h) => <span key={h} className="pointer-events-none absolute inset-x-0 border-t border-[#f0f0f0]" style={{ top: h * HOUR }} />)}
                  {sameDay(d, today) && <span className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-[var(--br-600)]" style={{ top: nowTop }}><span className="absolute -left-1 -top-[5px] size-2 rounded-full bg-[var(--br-600)]" /></span>}
                  {list.map((e) => {
                    const s = new Date(e.startsAt); const en = new Date(e.endsAt);
                    const top = (s.getHours() * 60 + s.getMinutes()) * (HOUR / 60);
                    const h = Math.max(22, ((+en - +s) / 60e3) * (HOUR / 60) - 2);
                    const { col, cols: n } = lay.get(e.id)!; const t = TONE[e.kind];
                    return (
                      <button key={e.id} type="button" onClick={(ev) => { ev.stopPropagation(); onOpen(e); }}
                        className={`absolute overflow-hidden rounded-[6px] border px-2 py-1 text-left text-[12px] leading-[18px] ${e.source ? 'border-dashed' : ''}`}
                        style={{ top: top + 1, height: h, left: `calc(${(col / n) * 100}% + 2px)`, width: `calc(${100 / n}% - 4px)`, background: t.bg, borderColor: t.border }}>
                        <span className="block truncate font-semibold" style={{ color: t.title }}>{e.title}</span>
                        {h > 34 && <span className="block truncate" style={{ color: t.time }}>{hm(s)}{+en !== +s ? ` – ${hm(en)}` : ''}{e.location ? ` · ${e.location}` : ''}</span>}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Lista po danima: zgodna na mobitelu i za pregled raspona. */
export function AgendaView({ from, days, events, onOpen }: { from: Date; days: number; events: CalEvent[]; onOpen: Open }) {
  const rows = Array.from({ length: days }, (_, i) => addDays(from, i)).map((d) => ({ d, list: events.filter((e) => onDay(e, d)).sort((a, b) => Number(b.allDay) - Number(a.allDay) || +new Date(a.startsAt) - +new Date(b.startsAt)) })).filter((r) => r.list.length);
  if (!rows.length) return <p className="p-6 text-[14px] text-[#525252]">Nema stavki u ovom periodu.</p>;
  return (
    <ol className="divide-y divide-[#e5e5e5]">
      {rows.map(({ d, list }) => (
        <li key={+d} className="grid gap-3 px-4 py-4 md:grid-cols-[180px_1fr] md:px-6">
          <p className={`text-[14px] font-semibold ${sameDay(d, new Date()) ? 'text-[var(--br-700)]' : 'text-[#171717]'}`}>{DAYS[(d.getDay() + 6) % 7]}, {longDate(d)}</p>
          <ul className="flex flex-col gap-2">
            {list.map((e) => {
              const t = TONE[e.kind]; const s = new Date(e.startsAt); const en = new Date(e.endsAt);
              return (
                <li key={e.id}>
                  <button type="button" onClick={() => onOpen(e)} className="flex w-full items-start gap-3 rounded-[8px] p-2 text-left hover:bg-[#fafafa]">
                    <span className="mt-1.5 size-2.5 shrink-0 rounded-full" style={{ background: t.dot }} />
                    <span className="w-[92px] shrink-0 text-[14px] text-[#525252]">{e.allDay || !sameDay(s, en) && !sameDay(s, d) ? 'Cijeli dan' : `${hm(s)}${+en !== +s ? `–${hm(en)}` : ''}`}</span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-semibold text-[#171717]">{e.title}</span><span className="block truncate text-[12px] text-[#737373]">{[e.source ?? KINDS[e.kind], e.location].filter(Boolean).join(' · ')}</span></span>
                  </button>
                </li>
              );
            })}
          </ul>
        </li>
      ))}
    </ol>
  );
}

export const monthTitle = (d: Date) => `${MONTHS[d.getMonth()].replace(/^./, (c) => c.toUpperCase())} ${d.getFullYear()}.`;
export { startOfDay };
