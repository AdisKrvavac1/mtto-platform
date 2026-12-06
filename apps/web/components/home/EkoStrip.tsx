/* Sažeta tamna traka „Eko-monitoring uživo“ (Figma 318:86963): zrak po gradovima i protok Neretve. */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { aqiClass, type RiskSummary } from '@/lib/risk';
import { Arrow, DHead, cx, dbtn, dwrap } from './D';

const RIVER = { NORMALNO: 'uobičajen protok', POVISENO: 'povišen protok', VISOKO: 'visok protok', NEPOZNATO: 'nema podataka' } as const;

export default function EkoStrip({ risk, intro, title = 'Eko-monitoring uživo', rivers = 1, actions }: { risk: RiskSummary; intro?: ReactNode; title?: string; rivers?: number; actions?: ReactNode }) {
  const air = (risk.air?.items ?? []).slice(0, 3);
  const rv = risk.rivers.items.slice(0, rivers);
  const airCells: [string, string][] = air.map((a) => [a.pm25 != null ? `${Math.round(a.pm25 * 10) / 10} µg/m³` : '—', `${a.name} · PM2.5 · ${aqiClass(a.aqi).label.toLowerCase()}`]);
  const riverCells: [string, string][] = rv.map((r) => { const q = r.discharge[r.todayIndex]; return [q != null ? `${Math.round(q)} m³/s` : '—', `${r.name} · ${RIVER[r.status]}`]; });
  const cells = rivers > 1 ? airCells : [...airCells, ...riverCells];
  return (
    <section id="eko-monitoring" className="bg-[var(--br-900)] py-14 md:py-16">
      <div className={dwrap}>
        <DHead dark eyebrow="Mreža mjernih podataka" title={title} text={intro} actions={actions ?? <><Link href="/eko-rizik" className={cx(dbtn.sm, dbtn.gold)}>Karta rizika<Arrow /></Link><Link href="/eko-rizik/prijava" className={cx(dbtn.sm, dbtn.darkOutline)}>Prijavi incident</Link></>} />
        {cells.length > 0 ? (
          <dl className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {cells.map(([v, l]) => <div key={l} className="flex flex-col-reverse gap-1 border-l-2 border-[var(--br-700)] pl-4"><dt className="text-[13px] text-[var(--br-300)]">{l}</dt><dd className="text-[24px] leading-8 font-semibold text-white">{v}</dd></div>)}
          </dl>
        ) : <p className="mt-8 text-[14px] text-[var(--br-300)]">Mjerni podaci trenutno nisu dostupni.</p>}
        {rivers > 1 && riverCells.length > 0 && (
          <dl className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {riverCells.map(([v, l]) => <div key={l} className="flex flex-col-reverse gap-1 border-l-2 border-[var(--mtto-institution-neretva-cyan)] pl-4"><dt className="text-[13px] text-[var(--br-300)]">{l}</dt><dd className="text-[24px] leading-8 font-semibold text-white">{v}</dd></div>)}
          </dl>
        )}
        <p className="mt-8 inline-flex items-center gap-1.5 rounded-[4px] border border-[var(--br-700)] px-2 py-0.5 text-[11px] leading-4 font-semibold uppercase tracking-[0.06em] text-[var(--br-300)]"><span aria-hidden className="size-1.5 bg-[var(--mtto-institution-neretva-cyan)]" />Zrak: Copernicus CAMS (EAQI) · Rijeke: Copernicus GloFAS, modelska procjena</p>
      </div>
    </section>
  );
}
