// F2-17: kvalitet zraka po općinama HNK. Model Copernicus CAMS (satno, uz prognozu 4 dana) i mjerne stanice
// Ministarstva (AMS Mostar – Kampus, AMS Jablanica) kad su mjerenja uvezena. Pragovi: Pravilnik FBiH 1/12.
import Link from 'next/link';
import { apiSafe } from '@/lib/api';
import { fmtTime } from '@/lib/risk';
import { BlogTag, PageHero } from '@/components/uui';
import { Bars, Note, RegTable, ServiceCard, Stats, Sub, SubHead, cx } from '@/components/home/D';
import { Wind01 } from '@untitledui/icons';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Kvalitet zraka', description: 'Indeks kvaliteta zraka, koncentracije čestica i ozona, prognoza i prekoračenja pragova po općinama HNK.' };

type Band = { max: number | null; label: string; color: string; advice: string };
type Hour = { ts: string; aqi: number | null; pm10: number | null; pm25: number | null; o3: number | null; no2: number | null; so2: number | null; co: number | null };
type Day = { date: string; aqiMax: number | null; pm10Mean: number | null; pm25Mean: number | null; o3Max8h: number | null; no2Max: number | null; forecast: boolean };
type Alert = { point: string; name: string; date: string; level: 'granicna' | 'upozorenje' | 'uzbuna'; pol: string; text: string; forecast: boolean };
type Loc = { key: string; name: string; now: Hour | null; band: Band | null; days: Day[]; alerts: Alert[]; pm10Year: { days: number; measured: number } | null; hasData?: boolean };
type Overview = {
  source: { okAt: string | null; error: string | null; stale: boolean };
  points: Loc[]; stations: Loc[]; alerts: Alert[]; bands: Band[];
  thresholds: { pol: string; period: string; limit: number; info?: number; alarm?: number; allowed?: string; unit?: string; note?: string }[];
  pollutants: Record<string, string>;
};
const EMPTY: Overview = { source: { okAt: null, error: 'nedostupno', stale: true }, points: [], stations: [], alerts: [], bands: [], thresholds: [], pollutants: {} };
type Hours = { point: string; source: string; past: Hour[]; forecast: Hour[] };

const POL = { pm10: { l: 'PM10', limit: 50, note: 'dnevna granična vrijednost 50 µg/m³' }, pm25: { l: 'PM2.5', limit: 25, note: 'godišnja granična vrijednost 25 µg/m³' }, o3: { l: 'Ozon', limit: 180, note: 'prag upozorenja 180 µg/m³ (satno)' }, no2: { l: 'NO₂', limit: 200, note: 'satna granična vrijednost 200 µg/m³' } } as const;
type PolKey = keyof typeof POL;
const LEVEL = { uzbuna: ['Prag uzbune', 'error'], upozorenje: ['Upozorenje', 'warning'], granicna: ['Granična vrijednost', 'warning'] } as const;
const day = (d: string) => new Intl.DateTimeFormat('bs-BA', { weekday: 'short', day: 'numeric', month: 'numeric', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`));
const nf = (v: number | null | undefined, d = 0) => (v == null ? '—' : v.toLocaleString('bs-BA', { maximumFractionDigits: d }));

/** Kvadratić u boji razreda indeksa. Boja nikad nije jedini nosilac informacije: uz nju ide i naziv razreda. */
const Swatch = ({ b, size = 12 }: { b: Band | null; size?: number }) => <span aria-hidden className="inline-block shrink-0 rounded-[3px] ring-1 ring-inset ring-black/10" style={{ width: size, height: size, background: b?.color ?? '#e5e5e5' }} />;
const bandOf = (bands: Band[], v: number | null) => (v == null ? null : bands.find((b) => b.max == null || v <= b.max) ?? null);

export default async function AirPage({ searchParams }: { searchParams: Promise<{ lokacija?: string; zagadjivac?: string }> }) {
  const sp = await searchParams;
  const d = await apiSafe<Overview>('/air', EMPTY);
  const all = [...d.points, ...d.stations];
  const sel = all.find((p) => p.key === sp.lokacija) ?? d.points[0];
  const pol: PolKey = (sp.zagadjivac && sp.zagadjivac in POL ? sp.zagadjivac : 'pm10') as PolKey;
  const hours = sel ? await apiSafe<Hours>(`/air/hours?point=${sel.key}&days=5`, { point: sel.key, source: '', past: [], forecast: [] }) : null;
  const worst = d.points.filter((p) => p.now?.aqi != null).sort((a, b) => b.now!.aqi! - a.now!.aqi!)[0];
  const mostar = d.points.find((p) => p.key === 'mostar');
  const year = new Date().getFullYear();
  const today = d.alerts.filter((a) => !a.forecast), ahead = d.alerts.filter((a) => a.forecast);
  const csvTo = new Date().toISOString().slice(0, 10), csvFrom = new Date(Date.now() - 30 * 86400_000).toISOString().slice(0, 10);

  const tone = (b: Band | null) => (!b ? 'gray' : /dobar|prihvatljiv/i.test(b.label) ? 'success' : /umjeren/i.test(b.label) ? 'yellow' : /^loš/i.test(b.label) ? 'warning' : 'red') as 'gray' | 'success' | 'yellow' | 'warning' | 'red';
  const last24 = hours ? [...hours.past].slice(-24) : [];
  const label = (l: Loc) => [l.name, l.band?.label, `PM10 ${nf(l.now?.pm10)}`, `PM2.5 ${nf(l.now?.pm25)}`, `O₃ ${nf(l.now?.o3)} µg/m³`].filter(Boolean).join(' · ');
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Zaštita okoliša', href: '/zastita-okolisa' }, { label: 'Kvalitet zraka' }]}
        eyebrow="Zaštita okoliša" title="Kvalitet zraka"
        search={{ action: '/zastita-okolisa/kvalitet-zraka', placeholder: 'Odaberite općinu' }}
        actions={<Link href="/eko-rizik/prijava?vrsta=ZRAK">Prijavi zagađenje zraka</Link>}
      >
        Evropski indeks kvaliteta zraka i koncentracije čestica, ozona i dušikovog dioksida za svaku općinu kantona, sat po sat, s prognozom za naredna četiri dana.
      </PageHero>

      {/* 04 · Pregled (Figma 329:93005) */}
      <Sub gap="gap-6">
        <Stats items={[
          [mostar?.now?.aqi != null ? `${nf(mostar.now.aqi)} · ${mostar.band?.label.toLowerCase()}` : '—', 'Indeks u Mostaru'],
          [worst ? `${worst.name}, ${nf(worst.now!.aqi)}` : '—', 'Najlošije trenutno'],
          [String(today.length), 'Prekoračenja danas'],
          [String(ahead.length), 'Prekoračenja u prognozi (4 dana)'],
        ]} />
        {(d.source.error || d.source.stale) && <Note>{d.source.okAt ? `Model trenutno ne odgovara. Prikazani su zadnji podaci od ${fmtTime(d.source.okAt)}.` : 'Podaci o kvalitetu zraka trenutno nisu dostupni. Pokušajte kasnije.'}</Note>}
        <span className="max-w-full self-start [&>span]:whitespace-normal"><BlogTag tone="cyan">Copernicus CAMS (EAQI) · procjena modela ~10 km, nije službeno mjerenje · osvježeno {d.source.okAt ? fmtTime(d.source.okAt) : '—'}</BlogTag></span>
      </Sub>

      {/* 05 · Stanje po općinama */}
      <Sub bg="bg-[var(--br-25)]" eyebrow="Stanje po općinama" title="Indeks po općinama" text={`Odaberite općinu za satni grafikon i prognozu.${d.alerts.length === 0 && d.points.length ? ' Ni danas ni u prognozi nema prekoračenja propisanih pragova.' : ''}`}>
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-5 lg:gap-6">
          {d.points.map((p) => (
            <Link key={p.key} href={`?lokacija=${p.key}#graf`} scroll={false} aria-current={sel?.key === p.key ? 'true' : undefined} className={cx('flex min-w-0 flex-col gap-1 rounded-[16px] border bg-white px-6 py-5 hover:border-[var(--br-600)]', sel?.key === p.key ? 'border-[var(--br-700)] ring-1 ring-[var(--br-700)]' : 'border-[#d4d4d4]')}>
              <dd className="flex items-center gap-2 text-[30px] leading-[38px] font-semibold text-[#171717]">{nf(p.now?.aqi)}<Swatch b={p.band} size={12} /></dd>
              <dt className="text-[14px] leading-5 font-medium text-[#525252]">{label(p)}</dt>
            </Link>
          ))}
        </dl>
        {d.alerts.length > 0 && (
          <RegTable bordered head={['Prekoračenje', 'Lokacija', 'Dan', 'Razina']} rows={d.alerts.map((a, i) => ({ key: String(i), title: a.text, c2: a.name, c3: `${day(a.date)}${a.forecast ? ' · prognoza' : ''}`, status: <BlogTag tone={a.level === 'uzbuna' ? 'red' : 'warning'}>{LEVEL[a.level][0]}</BlogTag> }))} />
        )}
      </Sub>

      {/* 06 · Satno za odabranu općinu */}
      {sel && hours && (
        <section id="graf" className="scroll-mt-24 bg-white">
          <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-5 py-14 lg:gap-10 lg:px-20 lg:py-24">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <SubHead eyebrow={`${sel.name} · ${POL[pol].l}, satno`} title={`Dnevni sažetak za ${sel.name}`} text={`Crvena linija: ${POL[pol].note}; prognoza je isprekidana.${sel.pm10Year ? ` Dana s PM10 iznad 50 µg/m³ u ${year}.: ${sel.pm10Year.days} od ${sel.pm10Year.measured} dana s podacima (dozvoljeno 35 godišnje).` : ''}`} />
              <nav aria-label="Zagađujuća materija" className="flex shrink-0 flex-wrap gap-2">{(Object.keys(POL) as PolKey[]).map((k) => <Link key={k} href={`?lokacija=${sel.key}&zagadjivac=${k}#graf`} scroll={false} aria-current={k === pol ? 'true' : undefined} className={cx('inline-flex h-10 items-center rounded-[6px] border px-3.5 text-[14px] font-semibold', k === pol ? 'border-[var(--br-700)] bg-[var(--br-700)] text-white' : 'border-[#d4d4d4] bg-white text-[#404040] hover:border-[var(--br-700)]')}>{POL[k].l}</Link>)}</nav>
            </div>
            {last24.length > 1 ? <div className="flex flex-col gap-2"><Bars values={last24.map((h) => h[pol])} labels={[fmtTime(last24[0].ts), fmtTime(last24.at(-1)!.ts)]} /></div> : <Note>Za ovu lokaciju još nema satnih podataka.</Note>}
            <RegTable bordered head={['Dan', 'Najlošiji indeks', 'PM10 / PM2.5 prosjek', 'Status']}
              rows={sel.days.slice(-7).map((x) => { const b = bandOf(d.bands, x.aqiMax); return { key: x.date, title: `${day(x.date)}${x.forecast ? ' · prognoza' : ''}`, meta: `O₃ maks. 8 h ${nf(x.o3Max8h)} · NO₂ maks. 1 h ${nf(x.no2Max)}`, c2: nf(x.aqiMax), c3: <span className={(x.pm10Mean ?? 0) > 50 ? 'font-semibold text-[#b42318]' : ''}>{nf(x.pm10Mean, 1)} / {nf(x.pm25Mean, 1)}</span>, status: <BlogTag tone={tone(b)}>{b?.label ?? '—'}</BlogTag> }; })} />
            <p className="text-[14px] leading-5 text-[#737373]">Vrijednosti u µg/m³. {hours.source === 'AMS' ? 'Izmjereno na stanici Ministarstva.' : 'Procjena modela Copernicus CAMS (prostorna rezolucija oko 10 km), nije službeno mjerenje.'}</p>
          </div>
        </section>
      )}

      {/* 07 · Mjerne stanice */}
      <Sub bg="bg-[var(--br-50)]" eyebrow="Mreža Ministarstva" title="Mjerne stanice" text={d.stations.every((s) => !s.hasData) ? 'Dok se ne uspostavi automatsko preuzimanje s Federalnog hidrometeorološkog zavoda, satna mjerenja stanica objavljuju se ručno. Do tada su prikazane procjene modela za općine.' : 'Automatske mjerne stanice kojima upravlja Ministarstvo. Mjerenja se objavljuju nakon provjere.'}>
        <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
          {d.stations.map((st) => <ServiceCard key={st.key} icon={<Wind01 size={22} />} tag="AMS" tagTone="brand" title={st.name} text={st.hasData ? `Indeks ${nf(st.now?.aqi)} · ${st.band?.label ?? '—'} · PM10 ${nf(st.now?.pm10)} · PM2.5 ${nf(st.now?.pm25)}` : 'Automatska mjerna stanica kojom upravlja Ministarstvo. Mjerenja još nisu objavljena.'} meta="Mjerenja se objavljuju nakon provjere" cta="Satni grafikon" href={`?lokacija=${st.key}#graf`} />)}
        </div>
      </Sub>

      {/* 08 · Šta znači indeks */}
      <Sub bg="bg-[var(--br-900)]" dark eyebrow="Indeks kvaliteta zraka" title="Šta znači indeks" text="Evropski indeks (EEA) od 0 naviše; računa se prema najlošijoj zagađujućoj materiji u tom satu.">
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-6">
          {d.bands.map((b, i) => <div key={b.label} className="flex min-w-0 flex-col-reverse justify-end gap-1 rounded-[16px] bg-[var(--br-800)] px-6 py-5"><dt className="text-[14px] leading-5 font-medium text-[var(--br-200)]">{b.label} · {b.advice}</dt><dd className="flex items-center gap-2 whitespace-nowrap text-[30px] leading-[38px] font-semibold text-white"><Swatch b={b} size={12} />{i === 0 ? `0–${b.max}` : b.max == null ? `>${d.bands[i - 1].max}` : `${d.bands[i - 1].max}–${b.max}`}</dd></div>)}
        </dl>
      </Sub>

      {/* 09 · Granične vrijednosti */}
      <Sub eyebrow="Propisi" title="Granične vrijednosti i pragovi" text="Pravilnik o načinu vršenja monitoringa kvaliteta zraka (Službene novine FBiH 1/12, 9/16).">
        <RegTable bordered head={['Materija · period', 'Granična', 'Dozvoljeno prekoračenja', 'Status']}
          rows={d.thresholds.map((t, i) => ({ key: String(i), title: d.pollutants[t.pol] ?? t.pol, meta: `${t.period}${t.info || t.alarm ? ` · upozorenje / uzbuna ${[t.info, t.alarm].filter(Boolean).join(' / ')}` : ''}`, c2: `${t.limit} ${t.unit ?? 'µg/m³'}`, c3: t.allowed ?? '—', status: <BlogTag tone="brand">Pravilnik</BlogTag> }))} />
        <p className="text-[14px] leading-5 text-[#737373]">Prag uzbune za SO₂ i NO₂ važi kad je prekoračen tri sata zaredom. Za ozon je 120 µg/m³ ciljna 8-satna vrijednost.</p>
      </Sub>

      {/* 10 · Otvoreni podaci */}
      <Sub bg="bg-[#f5f5f5]" gap="gap-6" eyebrow="Otvoreni podaci" title="Satne vrijednosti od početka arhive" text="CSV i JSON, bez prijave. Do 400 dana po preuzimanju." acts={[{ label: 'Model CAMS (CSV)', href: `/api/air/export.csv?from=${csvFrom}&to=${csvTo}`, v: 'primary', arrow: true }, { label: 'Mjerne stanice (CSV)', href: `/api/air/export.csv?source=AMS&from=${csvFrom}&to=${csvTo}`, v: 'secondary' }]} />
    </>
  );
}
