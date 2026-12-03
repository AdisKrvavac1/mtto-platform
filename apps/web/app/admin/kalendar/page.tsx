'use client';
// Kalendar CMS-a (ADR 0031): događaji, sastanci, aktivnosti, napomene, planirane objave, konkursi i rokovi,
// dijeljenje s drugim korisnicima. Zakazane objave, rokovi poziva i konsultacije se prikazuju automatski (samo pregled).
import { useCallback, useEffect, useMemo, useState } from 'react';
import { adminFetch, getUser, useCan } from '@/lib/adminApi';
import { ButtonGroup, Card, PageTitle, btnPrimary, btnSecondary, iconBtn, input, useToast } from '@/components/admin/ui';
import { ArrowLeft, ArrowRight, Download01, Plus, SearchLg } from '@untitledui/icons';
import { AgendaView, MonthView, TimeGrid, monthTitle } from '@/components/admin/calendar/Views';
import EventPanel, { draftFrom } from '@/components/admin/calendar/EventPanel';
import { KINDS, MONTHS_SHORT, TONE, addDays, hm, isoWeek, longDate, startOfDay, startOfWeek, type CalEvent, type Kind, type Person } from '@/components/admin/calendar/model';

type View = 'mjesec' | 'sedmica' | 'dan' | 'lista';
type Tab = 'svi' | 'moji' | 'dijeljeni' | 'javni' | 'arhiva';
const TABS: [Tab, string][] = [['svi', 'Sve'], ['moji', 'Moje'], ['dijeljeni', 'Podijeljeno sa mnom'], ['javni', 'Za sve u CMS-u'], ['arhiva', 'Arhiva']];

function range(view: View, c: Date): [Date, Date] {
  if (view === 'mjesec') { const f = startOfWeek(new Date(c.getFullYear(), c.getMonth(), 1)); return [f, addDays(f, 42)]; }
  if (view === 'sedmica') { const f = startOfWeek(c); return [f, addDays(f, 7)]; }
  if (view === 'dan') { const f = startOfDay(c); return [f, addDays(f, 1)]; }
  const f = startOfDay(c); return [f, addDays(f, 30)];
}

export default function KalendarPage() {
  const toast = useToast();
  const canWrite = useCan('kalendar', 'write');
  const [view, setView] = useState<View>('mjesec');
  const [tab, setTab] = useState<Tab>('svi');
  const [cursor, setCursor] = useState(() => new Date());
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<Kind | ''>('');
  const [system, setSystem] = useState(true);
  const [data, setData] = useState<{ events: CalEvent[]; system: CalEvent[] } | null>(null);
  const [people, setPeople] = useState<Person[]>([]);
  const [panel, setPanel] = useState<{ event: CalEvent | null; draft: ReturnType<typeof draftFrom> | null } | null>(null);

  // Na mobitelu je lista preglednija od mjesečne mreže
  useEffect(() => { const v = getUser()?.ui?.calendarView as View | undefined; if (window.innerWidth < 768) setView('lista'); else if (v) setView(v); }, []);
  useEffect(() => { adminFetch<Person[]>('/admin/calendar/people').then(setPeople).catch(() => {}); }, []);

  const [from, to] = range(view, cursor);
  const load = useCallback(() => {
    const p = new URLSearchParams({ from: from.toISOString(), to: to.toISOString(), tab, system: system ? '1' : '0' });
    if (q.trim()) p.set('q', q.trim()); if (kind) p.set('kind', kind);
    adminFetch<{ events: CalEvent[]; system: CalEvent[] }>(`/admin/calendar/events?${p}`).then(setData).catch((e) => toast.err(e.message));
  }, [+from, +to, tab, system, q, kind]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const t = setTimeout(load, q ? 250 : 0); return () => clearTimeout(t); }, [load, q]);

  const all = useMemo(() => [...(data?.events ?? []), ...(data?.system ?? [])], [data]);
  const step = (n: number) => setCursor((c) => (view === 'mjesec' ? new Date(c.getFullYear(), c.getMonth() + n, 1) : addDays(c, n * (view === 'sedmica' ? 7 : view === 'dan' ? 1 : 30))));
  const open = async (e: CalEvent) => {
    if (e.source) { setPanel({ event: e, draft: null }); return; }
    try { setPanel({ event: await adminFetch<CalEvent>(`/admin/calendar/events/${e.seriesId ?? e.id}`), draft: null }); } catch (x: any) { toast.err(x.message); }
  };
  const create = (d: Date, allDay = false) => {
    if (!canWrite) return;
    const s = allDay ? new Date(d.getFullYear(), d.getMonth(), d.getDate(), 9, 0) : d;
    setPanel({ event: null, draft: { ...draftFrom({ startsAt: s.toISOString(), endsAt: new Date(+s + 3600e3).toISOString(), allDay }), kind: kind || 'DOGADJAJ' } });
  };
  const title = view === 'dan' ? longDate(cursor) : view === 'sedmica' ? `${longDate(from)} – ${longDate(addDays(to, -1))}` : monthTitle(view === 'lista' ? from : cursor);
  const sub = view === 'mjesec' ? `${longDate(new Date(cursor.getFullYear(), cursor.getMonth(), 1))} – ${longDate(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0))}` : view === 'lista' ? `${longDate(from)} – ${longDate(addDays(to, -1))}` : '';
  const today = new Date();
  const upcoming = all.filter((e) => new Date(e.endsAt) >= today && !e.archived).sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt));

  return (
    <>
      <PageTitle kicker="Događaji, sastanci, aktivnosti, napomene, planirane objave, konkursi i rokovi. Vidljivo samo u CMS-u." crumbs={['Kalendar']} title="Kalendar">
        <a href="/api/admin/calendar/feed.ics" className={btnSecondary} title="Vaši događaji za uvoz u Outlook, Google ili Apple kalendar"><Download01 />Preuzmi (.ics)</a>
        <label className="relative w-full md:w-[280px]"><span className="sr-only">Pretraga kalendara</span><SearchLg size={20} className="pointer-events-none absolute left-3 top-2.5 text-[#a3a3a3]" /><input className={`${input} pl-10`} placeholder="Pretraži" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      </PageTitle>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <ButtonGroup items={TABS.map(([v, l]) => ({ value: v, label: l }))} value={tab} onChange={setTab} />
        <label className="ml-auto flex items-center gap-2 text-[14px] text-[#404040]"><input type="checkbox" className="size-4 accent-[var(--br-600)]" checked={system} onChange={(e) => setSystem(e.target.checked)} />Objave, pozivi i konsultacije</label>
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-4 border-b border-[#e5e5e5] px-4 py-5 md:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <span className="flex w-16 shrink-0 flex-col overflow-hidden rounded-[8px] text-center ring-1 ring-inset ring-[#e5e5e5]">
              <span className="bg-[#fafafa] py-1 text-[12px] leading-[18px] font-semibold text-[#525252]">{MONTHS_SHORT[today.getMonth()]}</span>
              <span className="py-1 text-[18px] leading-7 font-bold text-[var(--br-700)]">{today.getDate()}</span>
            </span>
            <div className="min-w-0">
              <h2 className="flex flex-wrap items-center gap-2 text-[18px] leading-7 font-semibold text-[#171717]">{title}{view !== 'lista' && <span className="rounded-[6px] px-1.5 text-[12px] leading-[18px] font-medium text-[#404040] ring-1 ring-inset ring-[#d4d4d4]">Sedmica {isoWeek(view === 'mjesec' ? new Date(Math.max(+from, +new Date(cursor.getFullYear(), cursor.getMonth(), 1))) : cursor)}</span>}</h2>
              {sub && <p className="text-[14px] text-[#525252]">{sub}</p>}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-[8px] shadow-[0_1px_2px_rgba(10,13,18,0.05)] ring-1 ring-inset ring-[#d4d4d4]">
              <button type="button" className="flex h-10 w-10 items-center justify-center text-[#525252] hover:bg-[#fafafa]" onClick={() => step(-1)} aria-label="Prethodno"><ArrowLeft size={20} /></button>
              <button type="button" className="h-10 border-x border-[#d4d4d4] px-4 text-[14px] font-semibold text-[#404040] hover:bg-[#fafafa]" onClick={() => setCursor(new Date())}>Danas</button>
              <button type="button" className="flex h-10 w-10 items-center justify-center text-[#525252] hover:bg-[#fafafa]" onClick={() => step(1)} aria-label="Sljedeće"><ArrowRight size={20} /></button>
            </div>
            <select aria-label="Prikaz" className={`${input} !h-10 !w-auto pr-8 text-[14px] font-semibold`} value={view} onChange={(e) => setView(e.target.value as View)}>
              <option value="mjesec">Mjesec</option><option value="sedmica">Sedmica</option><option value="dan">Dan</option><option value="lista">Lista (30 dana)</option>
            </select>
            {canWrite && <button type="button" className={btnPrimary} onClick={() => create(view === 'mjesec' || view === 'lista' ? (cursor.getMonth() === today.getMonth() ? today : cursor) : cursor, false)}><Plus />Dodaj</button>}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-b border-[#e5e5e5] px-4 py-3 md:px-6">
          <button type="button" onClick={() => setKind('')} className={`rounded-full px-3 py-1 text-[12px] font-semibold ring-1 ring-inset ${!kind ? 'bg-[var(--br-50)] text-[var(--br-700)] ring-[var(--br-200)]' : 'text-[#525252] ring-[#e5e5e5] hover:bg-[#fafafa]'}`}>Sve vrste</button>
          {(Object.keys(KINDS) as Kind[]).map((k) => (
            <button key={k} type="button" onClick={() => setKind(kind === k ? '' : k)} aria-pressed={kind === k} className="flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold ring-1 ring-inset"
              style={kind === k ? { background: TONE[k].bg, color: TONE[k].title, boxShadow: `inset 0 0 0 1px ${TONE[k].border}` } : { color: '#525252', boxShadow: 'inset 0 0 0 1px #e5e5e5' }}>
              <span className="size-2 rounded-full" style={{ background: TONE[k].dot }} />{KINDS[k]}
            </button>
          ))}
        </div>
        {!data ? <div className="m-6 h-96 animate-pulse rounded-[8px] bg-[#f5f5f5]" />
          : view === 'mjesec' ? <MonthView cursor={cursor} events={all} onOpen={open} onCreate={create} onDay={(d) => { setCursor(d); setView('dan'); }} />
          : view === 'lista' ? <AgendaView from={from} days={30} events={all} onOpen={open} />
          : <TimeGrid days={view === 'dan' ? [startOfDay(cursor)] : Array.from({ length: 7 }, (_, i) => addDays(from, i))} events={all} onOpen={open} onCreate={create} />}
      </Card>

      {tab !== 'arhiva' && upcoming.length > 0 && view !== 'lista' && (
        <Card className="mt-6">
          <div className="border-b border-[#e5e5e5] px-4 py-5 md:px-6"><h3 className="text-[18px] font-semibold text-[#171717]">Sljedeće u ovom prikazu</h3></div>
          <ul className="divide-y divide-[#e5e5e5]">
            {upcoming.slice(0, 6).map((e) => (
              <li key={e.id}><button type="button" onClick={() => open(e)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-[#fafafa] md:px-6">
                <span className="size-2.5 shrink-0 rounded-full" style={{ background: TONE[e.kind].dot }} />
                <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-semibold text-[#171717]">{e.title}</span><span className="block truncate text-[12px] text-[#737373]">{e.source ?? KINDS[e.kind]}{e.participantCount ? ` · ${e.participantCount + 1} učesnika` : ''}</span></span>
                <span className="shrink-0 text-[14px] text-[#525252]">{longDate(new Date(e.startsAt))}{!e.allDay ? ` ${hm(new Date(e.startsAt))}` : ''}</span>
              </button></li>
            ))}
          </ul>
        </Card>
      )}

      {panel && <EventPanel key={panel.event?.id ?? 'new'} event={panel.event} draft={panel.draft} people={people} canWrite={canWrite} toast={toast}
        onClose={() => setPanel(null)} onChanged={(e) => { load(); if (e) setPanel({ event: e, draft: null }); }} />}
      {toast.node}
    </>
  );
}
