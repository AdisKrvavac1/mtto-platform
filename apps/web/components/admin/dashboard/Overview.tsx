'use client';
// Kontrolna ploča po ulozi: period (7/30/90 dana), metrike s promjenom prema prethodnom periodu, mjerači,
// kretanje i aktivnost. Sadrži samo module koje korisnik smije vidjeti (API filtrira).
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { adminFetch } from '@/lib/adminApi';
import { dateTime } from '@/lib/format';
import { Avatar, BarChart, ButtonGroup, Card, CardHeader, MetricCard, btnTertiary } from '@/components/admin/ui';
import { Calendar } from '@untitledui/icons';
import DashMap, { PLACE, type Place } from './DashMap';

type O = {
  days: number; step: 'day' | 'week'; scope: 'sve' | 'moje';
  metrics: { key: string; label: string; value: number; prev: number; change: number | null; href: string }[];
  gauges: { key: string; label: string; value: number | null; detail: string; href: string }[];
  series: { key: string; label: string; points: { t: string; n: number }[] }[];
  activity: { id: string; userName: string; action: string; target: string; createdAt: string }[];
  upcoming: { id: string; title: string; kind: string; startsAt: string; allDay: boolean; location: string }[];
  places: Place[];
};
const COLORS = ['var(--br-700)', 'var(--br-500)', 'var(--br-300)'];
const PERIOD: Record<string, string> = { '7': 'prethodnih 7 dana', '30': 'prethodnih 30 dana', '90': 'prethodnih 90 dana' };

/** Kružni mjerač (Untitled UI „Activity gauge“). */
function Gauge({ value, label, detail, href }: { value: number | null; label: string; detail: string; href: string }) {
  const r = 52, c = 2 * Math.PI * r, v = value ?? 0;
  const color = value == null ? '#d4d4d4' : v >= 80 ? '#17b26a' : v >= 50 ? '#f79009' : '#f04438';
  return (
    <Link href={href} className="group flex items-center gap-4 rounded-[12px] p-3 hover:bg-[#fafafa]">
      <svg viewBox="0 0 120 120" className="size-24 shrink-0 -rotate-90" aria-hidden>
        <circle cx="60" cy="60" r={r} fill="none" stroke="#f0f0f0" strokeWidth="12" />
        <circle cx="60" cy="60" r={r} fill="none" stroke={color} strokeWidth="12" strokeLinecap="round" strokeDasharray={`${(c * v) / 100} ${c}`} />
        <text x="60" y="60" transform="rotate(90 60 60)" textAnchor="middle" dominantBaseline="central" className="fill-[#171717] text-[24px] font-semibold">{value == null ? '–' : `${value}%`}</text>
      </svg>
      <span className="min-w-0"><span className="block text-[14px] font-semibold text-[#171717] group-hover:text-[var(--br-700)]">{label}</span><span className="block text-[14px] leading-5 text-[#525252]">{detail}</span></span>
    </Link>
  );
}

export default function Overview() {
  const [days, setDays] = useState<'7' | '30' | '90'>('30');
  const [o, setO] = useState<O | null>(null);
  useEffect(() => { adminFetch<O>(`/admin/overview?days=${days}`).then(setO).catch(() => setO(null)); }, [days]);
  const label = (t: string) => { const d = new Date(t); return o?.step === 'week' ? `${d.getDate()}.${d.getMonth() + 1}.` : days === '7' ? ['Ned', 'Pon', 'Uto', 'Sri', 'Čet', 'Pet', 'Sub'][d.getDay()] : `${d.getDate()}.`; };
  return (
    <section aria-label="Pregled za period" className="mb-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[18px] font-semibold text-[#171717]">Pregled {o?.scope === 'moje' ? '(vaši moduli)' : ''}</h2>
        <ButtonGroup items={[{ value: '7', label: '7 dana' }, { value: '30', label: '30 dana' }, { value: '90', label: '90 dana' }]} value={days} onChange={setDays} />
      </div>
      {!o ? <div className="h-40 animate-pulse rounded-[12px] bg-[#f5f5f5]" /> : <>
        <div className="grid grid-cols-2 gap-3 md:gap-6 xl:grid-cols-3 2xl:grid-cols-6">
          {o.metrics.map((m) => <MetricCard key={m.key} title={m.label} value={m.value} trend={m.change} trendLabel={PERIOD[days]} href={m.href} footer={m.change == null && m.prev === 0 && m.value > 0 ? 'Novo u ovom periodu' : undefined} />)}
        </div>
        <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_400px]">
          {o.series.length > 0 && (
            <Card className="overflow-hidden">
              <CardHeader title="Kretanje" description={o.step === 'week' ? 'Po sedmicama' : 'Po danima'} />
              <div className="p-4 md:p-6"><BarChart labels={(o.series[0]?.points ?? []).map((p) => label(p.t))} series={o.series.map((s, i) => ({ name: s.label, data: s.points.map((p) => p.n), color: COLORS[i % 3] }))} /></div>
            </Card>
          )}
          <Card className="overflow-hidden">
            <CardHeader title="Pokazatelji" description="Za odabrani period." />
            <div className="flex flex-col gap-1 p-3">{o.gauges.length ? o.gauges.map(({ key, ...g }) => <Gauge key={key} {...g} />) : <p className="p-3 text-[14px] text-[#525252]">Nema pokazatelja za vaše module.</p>}</div>
          </Card>
        </div>
        {o.places.length > 0 && (
          <Card className="mt-6 overflow-hidden">
            <CardHeader title="Na terenu" description="Prijave građana u periodu i okolišne dozvole koje ističu u 90 dana." actions={<span className="flex flex-wrap gap-3 text-[12px] text-[#525252]">{(Object.keys(PLACE) as Place['kind'][]).map((k) => <span key={k} className="flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: PLACE[k].color }} />{PLACE[k].label} ({o.places.filter((p) => p.kind === k).length})</span>)}</span>} />
            <DashMap places={o.places} />
          </Card>
        )}
        <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_400px]">
          <Card className="flex flex-col">
            <CardHeader title="Aktivnost" description={o.scope === 'sve' ? 'Izmjene u CMS-u u periodu.' : 'Vaše izmjene u periodu.'} />
            <ul className="flex-1 divide-y divide-[#e5e5e5] px-4 md:px-6">
              {o.activity.length === 0 && <li className="py-6 text-[14px] text-[#525252]">Nema aktivnosti u periodu.</li>}
              {o.activity.map((a) => (
                <li key={a.id} className="flex gap-3 py-3">
                  <Avatar name={a.userName || '?'} size={32} />
                  <div className="min-w-0 flex-1"><p className="text-[14px] leading-5 text-[#525252]"><span className="font-semibold text-[#404040]">{a.userName}</span> {a.action.charAt(0).toLowerCase() + a.action.slice(1)}{a.target && <> <span className="font-medium text-[var(--br-700)]">{a.target}</span></>}</p><p className="text-[12px] text-[#737373]">{dateTime(a.createdAt)}</p></div>
                </li>
              ))}
            </ul>
            {o.scope === 'sve' && <div className="border-t border-[#e5e5e5] px-4 py-3 text-right md:px-6"><Link href="/admin/korisnici#audit" className={btnTertiary}>Cijeli dnevnik</Link></div>}
          </Card>
          <Card className="flex flex-col">
            <CardHeader title="Narednih 7 dana" description="Iz vašeg kalendara." />
            <ul className="flex-1 divide-y divide-[#e5e5e5]">
              {o.upcoming.length === 0 && <li className="px-4 py-6 text-[14px] text-[#525252] md:px-6">Nema zakazanih stavki.</li>}
              {o.upcoming.map((e) => { const s = new Date(e.startsAt); return (
                <li key={e.id}><Link href="/admin/kalendar" className="flex items-center gap-3 px-4 py-3 hover:bg-[#fafafa] md:px-6">
                  <span className="flex w-12 shrink-0 flex-col overflow-hidden rounded-[8px] text-center ring-1 ring-inset ring-[#e5e5e5]"><span className="bg-[#fafafa] text-[10px] font-semibold text-[#525252]">{['NED', 'PON', 'UTO', 'SRI', 'ČET', 'PET', 'SUB'][s.getDay()]}</span><span className="text-[16px] font-bold text-[var(--br-700)]">{s.getDate()}</span></span>
                  <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-medium text-[#171717]">{e.title}</span><span className="block truncate text-[12px] text-[#737373]">{e.allDay ? 'Cijeli dan' : s.toLocaleTimeString('bs-BA', { hour: '2-digit', minute: '2-digit' })}{e.location ? ` · ${e.location}` : ''}</span></span>
                </Link></li>); })}
            </ul>
            <div className="border-t border-[#e5e5e5] px-4 py-3 text-right md:px-6"><Link href="/admin/kalendar" className={btnTertiary}><Calendar />Kalendar</Link></div>
          </Card>
        </div>
      </>}
    </section>
  );
}
