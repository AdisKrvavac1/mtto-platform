'use client';
/* „Eko-monitoring uživo“ (Figma: Metrics section, tamna). Kartice Untitled „Metric item“: zrak po zagađivaču (CAMS) i protok rijeka (GloFAS). */
import Link from 'next/link';
import { useId, useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUp, Send01, TrendDown01, TrendUp01 } from '@untitledui/icons';
import { SectionHead, btn, cx, wrap } from './ui';

export type AirDay = { date: string; pm10Mean: number | null; pm25Mean: number | null; o3Max8h: number | null; no2Max: number | null; forecast: boolean };
export type AirStation = { key: string; name: string; days: AirDay[] };
export type RiverLite = { key: string; name: string; days: string[]; discharge: (number | null)[]; todayIndex: number };

const POL = [
  { key: 'pm10Mean', label: 'PM10', title: 'PM10, dnevni prosjek' },
  { key: 'pm25Mean', label: 'PM2.5', title: 'PM2.5, dnevni prosjek' },
  { key: 'o3Max8h', label: 'Ozon', title: 'Ozon, najveći 8-satni prosjek' },
  { key: 'no2Max', label: 'NO₂', title: 'NO₂, najveća satna vrijednost' },
] as const;
type PolKey = (typeof POL)[number]['key'];

const fmtDay = (d: string) => { const [, m, day] = d.split('-'); return `${Number(day)}. ${Number(m)}.`; };
const pct = (a: number | null, b: number | null) => (a == null || b == null || b === 0 ? null : Math.round(((a - b) / b) * 100));

/** Glatka linija (Catmull-Rom) kroz tačke, s ispunom ispod i markerom na zadnjoj stvarnoj vrijednosti. */
function Spark({ values, mark, color, fill, w, h, className, flow }: { values: (number | null)[]; mark: number; color: string; fill: string; w: number; h: number; className?: string; flow?: boolean }) {
  const id = useId();
  const pts = values.map((v, i) => [i, v] as const).filter((p): p is readonly [number, number] => p[1] != null);
  if (pts.length < 2) return <div style={{ width: w, height: h }} className={className} />;
  const lo = Math.min(...pts.map((p) => p[1])), hi = Math.max(...pts.map((p) => p[1]));
  const pad = 6, i0 = pts[0][0], n = pts[pts.length - 1][0] - i0 || 1;
  const xy = pts.map(([i, v]) => [((i - i0) / n) * w, h - pad - ((v - lo) / (hi - lo || 1)) * (h - 2 * pad)] as const);
  let d = `M${xy[0][0]},${xy[0][1]}`;
  for (let k = 0; k < xy.length - 1; k++) {
    const p0 = xy[k - 1] ?? xy[k], p1 = xy[k], p2 = xy[k + 1], p3 = xy[k + 2] ?? p2;
    d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`;
  }
  const area = `${d} L${xy[xy.length - 1][0]},${h} L${xy[0][0]},${h} Z`;
  const m = xy[pts.findIndex((p) => p[0] === mark)] ?? xy[xy.length - 1];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} className={cx('overflow-visible', className)} aria-hidden preserveAspectRatio="none">
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={fill} stopOpacity="0.18" /><stop offset="1" stopColor={fill} stopOpacity="0" /></linearGradient></defs>
      <path d={area} fill={`url(#${id})`} />
      {flow && (
        <g clipPath={`url(#${id}-c)`} aria-hidden>
          <clipPath id={`${id}-c`}><path d={area} /></clipPath>
          {[0.45, 0.62, 0.78, 0.92].map((y, k) => {
            const yy = h * y, a = 2 + k * 0.6, len = 22 + k * 6;
            const wave = `M${-40},${yy} ` + Array.from({ length: Math.ceil((w + 80) / 40) }, (_, j) => `q10,${j % 2 ? a : -a} 20,0 t20,0`).join(' ');
            return <path key={k} d={wave} fill="none" stroke="#7dd3fc" strokeOpacity={0.35 - k * 0.05} strokeWidth="1.25" strokeLinecap="round" strokeDasharray={`${len} ${len * 1.8}`} className="eko-flow" style={{ ['--eko-d' as string]: `${7 + k * 2.5}s`, animationDelay: `${-k * 1.7}s` }} vectorEffect="non-scaling-stroke" />;
          })}
        </g>
      )}
      <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      <circle cx={m[0]} cy={m[1]} r="8.5" fill="none" stroke={color} strokeOpacity="0.2" strokeWidth="2" />
      <circle cx={m[0]} cy={m[1]} r="4.5" fill="#0a0a0a" stroke={color} strokeWidth="2" />
    </svg>
  );
}

function Change({ v, trend }: { v: number | null; trend?: boolean }) {
  if (v == null) return <span className="text-[14px] leading-5 font-medium text-[#a3a3a3]">bez promjene</span>;
  const up = v > 0;
  const I = trend ? (up ? TrendUp01 : TrendDown01) : (up ? ArrowUp : ArrowDown);
  return (
    <span className="flex min-w-0 flex-1 items-center gap-2 whitespace-nowrap">
      <span className={cx('flex shrink-0 items-center gap-0.5 text-[14px] leading-5 font-medium', trend ? (up ? 'text-[#4ade80]' : 'text-[#f87171]') : (up ? 'text-[#f87171]' : 'text-[#4ade80]'))}><I size={16} />{Math.abs(v)}%</span>
      <span className="min-w-0 truncate text-[14px] leading-5 font-medium text-[#a3a3a3]">u odnosu na jučer</span>
    </span>
  );
}

/** Pragovi Evropskog indeksa kvaliteta zraka (µg/m³) i boje razreda. */
const BANDS: Record<PolKey, number[]> = { pm10Mean: [20, 40, 50, 100, 150], pm25Mean: [10, 20, 25, 50, 75], o3Max8h: [50, 100, 130, 240, 380], no2Max: [40, 90, 120, 230, 340] };
const BAND_COLOR = ['#4ade80', '#a3e635', '#facc15', '#fb923c', '#f87171', '#c084fc'];
const level = (pol: PolKey, v: number | null) => (v == null ? -1 : BANDS[pol].findIndex((t) => v <= t) === -1 ? 5 : BANDS[pol].findIndex((t) => v <= t));
/** Deterministički „slučajni“ brojevi (isti na serveru i u pregledniku). */
const rnd = (i: number, k: number) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return Math.round((x - Math.floor(x)) * 1e4) / 1e4; };

/** Čestice koje lebde iza sadržaja kartice; boja i broj prate razred zagađenja. */
function Particles({ lvl }: { lvl: number }) {
  if (lvl < 0) return null;
  const color = BAND_COLOR[lvl], n = 8 + lvl * 4;
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: n }, (_, i) => {
        const size = 2 + rnd(i, 1) * 3;
        return <span key={i} className="eko-particle absolute rounded-full" style={{ left: `${rnd(i, 2) * 100}%`, top: `${25 + rnd(i, 3) * 60}%`, width: size, height: size, background: color, boxShadow: `0 0 ${size * 2}px ${color}`, ['--eko-o' as string]: String(0.25 + rnd(i, 4) * 0.45), ['--eko-d' as string]: `${5 + rnd(i, 5) * 6}s`, ['--eko-delay' as string]: `${-rnd(i, 6) * 10}s`, ['--eko-dx' as string]: `${(rnd(i, 7) - 0.5) * 24}px` }} />;
      })}
    </span>
  );
}

const card = 'relative flex flex-col overflow-hidden rounded-[12px] bg-[#0a0a0a]/50 ring-1 ring-inset ring-[#262626]';

export default function EkoLive({ stations, rivers, today, eyebrow = 'Mreža mjernih podataka', title = 'Eko-monitoring uživo', text = 'Kvalitet zraka (Copernicus CAMS), meteo upozorenja (Meteoalarm) i protok rijeka (GloFAS) za područje kantona.' }: { stations: AirStation[]; rivers: RiverLite[]; today: string; eyebrow?: string; title?: string; text?: string }) {
  const [pol, setPol] = useState<PolKey>('pm10Mean');
  const meta = POL.find((p) => p.key === pol)!;
  return (
    <section id="eko-monitoring" className="bg-[#0f172a] py-10 md:py-24">
      <div className={cx(wrap, 'flex flex-col gap-16')}>
        <SectionHead dark eyebrow={eyebrow} title={title}
          text={text ? <span className="text-[14px] leading-5 md:text-[20px] md:leading-[30px]">{text}</span> : undefined}
          action={
            <div className="flex shrink-0 gap-2">
              <Link href="/eko-rizik/prijava" className={cx(btn.md, btn.primary, 'flex-1 lg:flex-none')}><Send01 size={20} className="opacity-60" /><span className="px-0.5">Prijavi incident</span></Link>
              <Link href="/eko-rizik" className={cx(btn.md, btn.secondary, 'flex-1 lg:flex-none')}><span className="px-0.5">Karta rizika</span><ArrowRight size={20} className="text-[#a3a3a3]" /></Link>
            </div>
          } />

        <div className="flex flex-col gap-4">
          <div role="tablist" aria-label="Zagađivač" className="flex self-stretch rounded-[12px] bg-[#0a0a0a]/50 ring-1 ring-inset ring-[#404040] md:self-end">
            {POL.map((p) => (
              <button key={p.key} type="button" role="tab" aria-selected={pol === p.key} onClick={() => setPol(p.key)} title={p.title}
                className={cx('flex flex-1 items-center justify-center rounded-[8px] px-2.5 py-2 text-[14px] leading-5 font-semibold transition-colors md:flex-none', pol === p.key ? 'bg-[#0a0a0a] text-[#22c55e] ring-1 ring-inset ring-[#404040]' : 'text-[#737373] hover:text-[#d4d4d4]')}>
                <span className="px-0.5">{p.label}</span>
              </button>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" role="tabpanel" aria-label={meta.title}>
            {stations.map((s) => {
              const series = s.days.map((d) => d[pol]);
              const ti = s.days.findIndex((d) => d.date === today);
              let i = ti; if (i < 0) for (let k = s.days.length - 1; k >= 0; k--) if (!s.days[k].forecast) { i = k; break; }
              const v = i >= 0 ? s.days[i][pol] : null;
              const ch = i > 0 ? pct(v, s.days[i - 1][pol]) : null;
              const color = (ch ?? 0) > 0 ? '#f87171' : '#4ade80';
              return (
                <div key={s.key} className={card}>
                  <Particles key={pol} lvl={level(pol, v)} />
                  <div className="relative flex flex-col gap-5 px-4 py-5">
                    <p className="text-[16px] leading-6 font-semibold text-[#fafafa]">{s.name}</p>
                    <div className="flex flex-col gap-4">
                      <div className="flex items-center gap-3">
                        <p className="shrink-0 text-[30px] leading-[38px] font-semibold text-[#fafafa]" title={v != null ? `${v} µg/m³` : undefined}>{v ?? '—'}</p>
                        <Change v={ch} />
                      </div>
                      <Spark values={series} mark={i} color={color} fill={color} w={276} h={48} className="h-12 w-full" />
                    </div>
                  </div>
                  <div className="relative mt-auto flex justify-end border-t border-[#262626] p-4">
                    <Link href="/zastita-okolisa/kvalitet-zraka" className="text-[12px] leading-[18px] font-semibold text-[#d4d4d4] hover:text-white">{i >= 0 ? `Procjena za ${fmtDay(s.days[i].date)} · µg/m³` : 'Kvalitet zraka po općinama'}</Link>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid gap-6 md:grid-cols-3 md:gap-4">
            {rivers.map((r) => {
              const i = r.todayIndex >= 0 ? r.todayIndex : 0;
              const v = r.discharge[i];
              const ch = i > 0 ? pct(v, r.discharge[i - 1]) : null;
              return (
                <div key={r.key} className={card}>
                  <div className="flex flex-col gap-4 px-4 py-5 md:gap-5 md:p-5">
                    <div className="flex flex-col gap-2">
                      <p className="text-[14px] leading-5 font-medium text-[#a3a3a3]">{r.name}</p>
                      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 md:justify-start">
                        <p className="text-[30px] leading-[38px] font-semibold text-[#fafafa]">{v != null ? `${Math.round(v)} m³/s` : '—'}</p>
                        <Change v={ch} trend />
                      </div>
                    </div>
                    <Spark values={r.discharge} mark={i} color="#60a5fa" fill="#38bdf8" w={371} h={72} className="h-[72px] w-full" flow />
                  </div>
                  <div className="mt-auto hidden items-center justify-between gap-4 border-t border-[#262626] py-4 pl-4 pr-5 md:flex">
                    <span className="text-[12px] leading-[18px] text-[#737373]">GloFAS · {r.days[i] ? fmtDay(r.days[i]) : ''}</span>
                    <Link href="/eko-rizik" className={cx('inline-flex h-9 items-center rounded-[8px] bg-[#0a0a0a] px-3 text-[14px] leading-5 font-semibold text-[#d4d4d4] ring-1 ring-inset ring-[#404040] transition-colors hover:text-white')}><span className="px-0.5">Detalji</span></Link>
                  </div>
                </div>
              );
            })}
            {rivers.length === 0 && <p className="text-[14px] text-[#a3a3a3]">Model protoka trenutno nije dostupan.</p>}
          </div>
        </div>
      </div>
    </section>
  );
}
