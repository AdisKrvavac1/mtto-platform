/* Tamna sekcija „Eko-monitoring uživo“ (Figma 318:86963 · 06): zrak po gradovima i protok rijeka. */
import type { ReactNode } from 'react';
import { BlogTag } from '@/components/uui';
import { aqiClass, type RiskSummary } from '@/lib/risk';
import { Sub, cx, type Act } from './D';

const RIVER = { NORMALNO: 'uobičajen protok', POVISENO: 'povišen protok', VISOKO: 'visok protok', NEPOZNATO: 'nema podataka' } as const;
const DEFAULT_ACTS: Act[] = [{ label: 'Karta rizika', href: '/eko-rizik', v: 'gold', arrow: true }, { label: 'Prijavi incident', href: '/eko-rizik/prijava', v: 'outlineDark' }];

function Cells({ cells, cols = 'lg:grid-cols-4' }: { cells: [string, string][]; cols?: string }) {
  return (
    <dl className={cx('grid grid-cols-2 gap-3 lg:gap-6', cols)}>
      {cells.map(([v, l]) => <div key={l} className="flex min-w-0 flex-col-reverse justify-end gap-1 rounded-[16px] bg-[var(--br-800)] px-6 py-5"><dt className="text-[14px] leading-5 font-medium text-[var(--br-200)]">{l}</dt><dd className="whitespace-nowrap text-[30px] leading-[38px] font-semibold text-white">{v}</dd></div>)}
    </dl>
  );
}

export default function EkoStrip({ risk, intro, title = 'Eko-monitoring uživo', rivers = 1, acts = DEFAULT_ACTS }: { risk: RiskSummary; intro?: ReactNode; title?: string; rivers?: number; acts?: Act[] }) {
  const air = (risk.air?.items ?? []).slice(0, 3);
  const rv = risk.rivers.items.slice(0, rivers);
  const airCells: [string, string][] = air.map((a) => [a.pm25 != null ? `${Math.round(a.pm25 * 10) / 10} µg/m³` : '—', `${a.name} · PM2.5 · ${aqiClass(a.aqi).label.toLowerCase()}`]);
  const riverCells: [string, string][] = rv.map((r) => { const q = r.discharge[r.todayIndex]; return [q != null ? `${Math.round(q)} m³/s` : '—', `${r.name} · ${RIVER[r.status]}`]; });
  const cells = rivers > 1 ? airCells : [...airCells, ...riverCells];
  return (
    <Sub id="eko-monitoring" bg="bg-[var(--br-800)]" dark eyebrow="Mreža mjernih podataka" title={title} text={intro} acts={acts}>
      {cells.length > 0 ? <Cells cells={cells} cols={rivers > 1 ? 'lg:grid-cols-3' : undefined} /> : <p className="text-[14px] text-[var(--br-300)]">Mjerni podaci trenutno nisu dostupni.</p>}
      {rivers > 1 && riverCells.length > 0 && <Cells cells={riverCells} />}
      <span className={cx('self-start max-w-full [&>span]:whitespace-normal')}><BlogTag tone="cyan">Zrak: Copernicus CAMS (EAQI) · Rijeke: Copernicus GloFAS, modelska procjena</BlogTag></span>
    </Sub>
  );
}
