import Link from 'next/link';
import { apiSafe, type Facility } from '@/lib/api';
import { dateShort } from '@/lib/format';
import { BlogTag, PageHero } from '@/components/uui';
import { Btn, Note, RegTable, SelectField, Stats, Sub, cx, dbtn } from '@/components/home/D';
import { XClose } from '@untitledui/icons';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Registar kategoriziranih ugostiteljskih objekata' };

const KINDS = ['Hotel', 'Motel', 'Pansion', 'Apartmani', 'Kamp'];
const MUNICIPALITIES = ['Čapljina', 'Čitluk', 'Jablanica', 'Konjic', 'Mostar', 'Neum', 'Prozor-Rama', 'Ravno', 'Stolac'];
const LABELS: Record<string, string> = { q: 'Pojam', kind: 'Vrsta', municipality: 'Općina', stars: 'Zvjezdice', status: 'Status' };
const fmt = (n: number) => n.toLocaleString('bs-BA');

export default async function FacilitiesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const qs = new URLSearchParams();
  for (const k of ['q', 'kind', 'municipality', 'stars', 'status']) if (sp[k]) qs.set(k, sp[k]!);
  const [rows, all] = await Promise.all([apiSafe<Facility[]>(`/facilities?${qs}`, []), apiSafe<Facility[]>('/facilities', [])]);
  const beds = all.reduce((s, f) => s + (f.beds || 0), 0);
  const hotels = all.filter((f) => f.kind === 'Hotel' && (f.stars ?? 0) >= 4).length;
  const motels = all.filter((f) => ['Motel', 'Pansion'].includes(f.kind)).length;
  const csv = `/registri/ugostiteljski-objekti/csv${qs.toString() ? `?${qs}` : ''}`;
  const pills = Object.keys(LABELS).filter((k) => sp[k]);
  const without = (k: string) => { const p = new URLSearchParams(qs); p.delete(k); return `/registri/ugostiteljski-objekti?${p}#rezultati`; };

  const demo = all.some((f) => f.isDemo);
  const tone = (st: string) => (st === 'Istekla' ? 'warning' : st === 'Ukinuta' ? 'red' : 'success') as 'warning' | 'red' | 'success';
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Svi registri', href: '/registri' }, { label: 'Ugostiteljski objekti' }]}
        eyebrow="Javni registar smještaja"
        title="Kategorizirani ugostiteljski objekti"
        search={{ action: '/registri/ugostiteljski-objekti#rezultati', placeholder: 'Naziv objekta ili mjesto' }}
        actions={<a href={csv}>Preuzmi CSV</a>}
      >
        Hoteli, moteli, pansioni, kampovi i objekti za iznajmljivanje s dodijeljenom kategorijom na području 9 općina i gradova kantona.
      </PageHero>

      {/* 04 · Pregled i filteri (Figma 314:83379) */}
      <Sub gap="gap-6">
        <Stats items={[[fmt(all.length), 'Ukupno objekata'], [fmt(beds), 'Registriranih ležaja'], [fmt(hotels), 'Hoteli 4★ i 5★'], [fmt(motels), 'Moteli i pansioni']]} />
        {demo && <Note>Prikazani su demo objekti. Stvarni popis kategoriziranih objekata uvozi se iz evidencije Sektora za turizam pri migraciji.</Note>}
        <form action="/registri/ugostiteljski-objekti#rezultati" className="flex flex-col gap-3 lg:flex-row lg:items-end lg:gap-4">
          {sp.q && <input type="hidden" name="q" value={sp.q} />}
          <SelectField label="Općina" name="municipality" value={sp.municipality} all="Sve općine" options={MUNICIPALITIES.map((m) => [m, m])} />
          <SelectField label="Vrsta" name="kind" value={sp.kind} all="Sve vrste" options={KINDS.map((m) => [m, m])} />
          <SelectField label="Zvjezdice" name="stars" value={sp.stars} all="Sve kategorije" options={[5, 4, 3, 2].map((n) => [String(n), `${n} ★`])} />
          <button className={cx(dbtn.md, dbtn.primary, 'h-12 shrink-0 max-lg:h-[52px] max-lg:text-[16px]')}>Primijeni filtere</button>
        </form>
        {pills.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {pills.map((k) => <Link key={k} href={without(k)} className="inline-flex items-center gap-1 rounded-[6px] border border-[#d4d4d4] bg-white py-1 pl-2.5 pr-1.5 text-[14px] font-medium text-[#404040] hover:border-[var(--br-700)]" title="Ukloni filter">{LABELS[k]}: {k === 'stars' ? `${sp[k]} ★` : sp[k]}<XClose size={14} className="text-[#a3a3a3]" /></Link>)}
            <Link href="/registri/ugostiteljski-objekti#rezultati" className="text-[14px] font-semibold text-[var(--br-700)] hover:underline">Očisti filtere</Link>
          </div>
        )}
      </Sub>

      {/* 05 · Tabela (tamna) */}
      <Sub id="rezultati" bg="bg-[var(--br-900)]" dark gap="gap-6" eyebrow={`${rows.length} od ${fmt(all.length)}`} title="Rješenja o kategorizaciji" text="Evidencija prema Zakonu o ugostiteljskoj djelatnosti; podaci su dostupni i kao otvoreni podaci.">
        <RegTable head={['Objekat', 'Lokacija', 'Kapacitet', 'Status']} empty="Nema objekata za odabrane kriterije."
          rows={rows.map((f) => ({
            key: f.id, href: `/registri/ugostiteljski-objekti/${f.id}`, title: f.name,
            meta: [`${f.kind}${f.stars ? ` ${'★'.repeat(f.stars)}` : ''}`, f.decisionNumber, f.decisionDate && dateShort(f.decisionDate), f.validUntil && `do ${dateShort(f.validUntil)}`].filter(Boolean).join(' · '),
            c2: f.municipality, c3: `${f.rooms ?? '—'} jedinica · ${f.beds ?? '—'} ležaja`,
            status: <BlogTag tone={tone(f.categoryStatus ?? 'Važeća')}>{f.categoryStatus ?? 'Važeća'}</BlogTag>,
          }))} />
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {demo ? <span className="self-start"><BlogTag tone="gold">Demo podaci</BlogTag></span> : <span />}
          <div className="flex gap-3"><Btn a={{ label: 'Preuzmi CSV', href: csv, v: 'gold', arrow: true }} /><Btn a={{ label: 'Dosje i lokacija', href: '/mapa', v: 'outlineDark' }} /></div>
        </div>
      </Sub>
    </>
  );
}
