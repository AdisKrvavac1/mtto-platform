'use client';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { LEVEL, fmtTime, type RiskSummary, down } from '@/lib/risk';

const RiskMap = dynamic(() => import('./RiskMap'), { ssr: false, loading: () => <div className="h-full min-h-[420px] bg-white/5 animate-pulse rounded-[8px]" /> });
const REFRESH = 5 * 60_000;

/** Krizni prikaz za operativni centar / zidni ekran: tamna tema, automatsko osvježavanje svakih 5 minuta. */
export default function CrisisBoard({ initial }: { initial: RiskSummary }) {
  const [d, setD] = useState(initial);
  const [now, setNow] = useState<Date | null>(null);
  const [stale, setStale] = useState(false);

  useEffect(() => {
    setNow(new Date());
    const clock = setInterval(() => setNow(new Date()), 1000);
    const poll = setInterval(async () => {
      try {
        const r = await fetch('/api/risk/summary', { cache: 'no-store' });
        if (!r.ok) throw new Error(String(r.status));
        setD(await r.json()); setStale(false);
      } catch { setStale(true); }
    }, REFRESH);
    return () => { clearInterval(clock); clearInterval(poll); };
  }, []);

  const lv = LEVEL[d.level] ?? LEVEL[1];
  const active = d.landslides.filter((l) => l.status !== 'SANIRANO');

  const stats: [string, string][] = [
    [down(d.fires) ? '—' : String(d.fires.last24h), 'Žarišta 24 h'],
    [down(d.warnings) ? '—' : String(d.warnings.items.length), 'Upozorenja'],
    [String(d.rivers.items.filter((r) => r.status === 'POVISENO' || r.status === 'VISOKO').length), 'Rijeke povišeno'],
    [String(active.length), 'Aktivna klizišta'],
  ];
  // Figma 329:95767: tamna (#020d1a) stranica 40/80, zaglavlje s dugmadi, 4 statistike, karta sa slojevima, oznaka izvora.
  return (
    <div className="flex min-h-screen flex-col bg-[#020d1a] text-white">
      <div className="border-b-2 border-[var(--mtto-institution-herzeg-gold)] bg-[var(--br-900)]">
        <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4 px-5 py-2.5 text-[12px] leading-[18px] font-medium lg:px-20">
          <span className="text-[var(--br-200)] max-lg:hidden">Službeni portal Ministarstva trgovine, turizma i zaštite okoliša HNK</span>
          <span className="flex items-center gap-2"><span className="text-[var(--br-300)]">{lv.label}</span><span className="tabular-nums font-semibold text-white" suppressHydrationWarning>{now ? now.toLocaleTimeString('bs-BA', { timeZone: 'Europe/Sarajevo' }) : '--:--:--'}</span></span>
        </div>
      </div>
      {stale && <p className="bg-[#93000a] px-5 py-1.5 text-[13px] lg:px-20">Osvježavanje nije uspjelo – prikazani su zadnji dostupni podaci ({fmtTime(d.generatedAt)}).</p>}
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-6 px-5 py-8 lg:px-20 lg:py-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex max-w-[840px] flex-col gap-3">
            <p className="text-[14px] leading-5 font-semibold text-[var(--mtto-institution-herzeg-gold)]">Eko-rizik HNK · uživo</p>
            <h1 className="text-[30px] leading-[38px] font-semibold lg:text-[36px] lg:leading-[44px]">Krizni prikaz</h1>
            <p className="text-[16px] leading-6 text-[var(--br-200)] lg:text-[18px] lg:leading-7">Prikaz za krizni štab i medije: žarišta, upozorenja, rijeke i klizišta na jednoj karti.</p>
          </div>
          <div className="flex flex-col gap-3 lg:flex-row">
            <Link href="/eko-rizik/prijava" className="inline-flex h-10 items-center justify-center gap-2 rounded-[6px] bg-[var(--mtto-institution-herzeg-gold)] px-4 text-[14px] font-semibold text-[var(--br-900)] hover:brightness-95">Prijavi incident<svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M5 12h14M12 5l7 7-7 7" /></svg></Link>
            <Link href="/eko-rizik" className="inline-flex h-10 items-center justify-center rounded-[6px] border border-[var(--br-300)] bg-[var(--br-700)] px-4 text-[14px] font-semibold text-white hover:bg-white/10">Izlaz iz kriznog prikaza</Link>
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-6">
          {stats.map(([v, l]) => <div key={l} className="flex flex-col-reverse justify-end gap-1 rounded-[16px] bg-[var(--br-700)] px-6 py-5"><dt className="text-[14px] leading-5 font-medium text-[var(--br-200)]">{l}</dt><dd className="text-[30px] leading-[38px] font-semibold tabular-nums">{v}</dd></div>)}
        </dl>
        <div className="overflow-hidden rounded-[24px]"><RiskMap data={d} height={520} /></div>
        <span className="self-start rounded-[4px] border border-[var(--mtto-institution-neretva-cyan)] py-1 pl-2 pr-[9px] text-[11px] leading-[14px] font-semibold uppercase tracking-[0.06em] text-[var(--mtto-institution-neretva-cyan)]">■ Opasnost od požara: EFFIS / Copernicus EMS · Žarišta: NASA FIRMS · Rijeke: Copernicus GloFAS (modelska procjena) · © OpenStreetMap © CARTO</span>
        <p className="text-[12px] text-white/50">Osvježava se svakih 5 minuta · zadnje {fmtTime(d.generatedAt)} · hitno: 121 / 123 / 124</p>
      </div>
    </div>
  );
}
