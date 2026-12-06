/* Sekcija „Eko-monitoring uživo“ na podstranicama (Zaštita okoliša, Turizam i baština): isti prikaz kao na naslovnoj
   (kartice zraka, rijeke i meteo upozorenja, legenda EAQI), uz opcionalni red kartica za sve rijeke. */
import type { ReactNode } from 'react';
import { apiSafe } from '@/lib/api';
import type { RiskSummary } from '@/lib/risk';
import { Sub, type Act } from './D';
import EkoTrio, { EkoRow, RiverCard, type AirLoc } from './EkoCards';

const DEFAULT_ACTS: Act[] = [{ label: 'Prijavi incident', href: '/eko-rizik/prijava', v: 'secondary' }, { label: 'Karta rizika', href: '/eko-rizik', v: 'primary', arrow: true }];

export default async function EkoStrip({ risk, intro, title = 'Eko-monitoring uživo', rivers = 1, acts = DEFAULT_ACTS }: { risk: RiskSummary; intro?: ReactNode; title?: string; rivers?: number; acts?: Act[] }) {
  const air = await apiSafe<{ points: AirLoc[] }>('/air', { points: [] });
  const more = rivers > 1 ? risk.rivers.items.filter((r) => r.key !== 'mostar').slice(0, rivers - 1) : [];
  return (
    <Sub id="eko-monitoring" bg="bg-[var(--br-100)]" eyebrow="Mreža mjernih podataka" title={title} text={intro} acts={acts}>
      <EkoTrio risk={risk} air={air.points} />
      {more.length > 0 && <EkoRow>{more.map((r) => <RiverCard key={r.key} river={r} />)}</EkoRow>}
    </Sub>
  );
}
