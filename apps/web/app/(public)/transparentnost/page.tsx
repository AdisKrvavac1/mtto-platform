// F2-10: transparentnost i pristup informacijama (ZOSPI FBiH). Podaci dolaze iz registara (budžet, nabavke,
// indeks-registar), dokumenata i e-pisarnice; Ministarstvo ih uređuje u CMS-u.
import Link from 'next/link';
import { apiSafe } from '@/lib/api';
import { km } from '@/lib/calls';
import { dateShort } from '@/lib/format';
import { BlogTag, PageHero } from '@/components/uui';
import { BarChart07, ChevronRight } from '@untitledui/icons';
import DocRow from '@/components/home/DocRow';
import { BottomActs, Note, ServiceCard, Stats, Sub } from '@/components/home/D';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Transparentnost i pristup informacijama', description: 'Budžet, javne nabavke i izvještaji Ministarstva, te zahtjev za pristup informacijama po ZOSPI FBiH.' };

type T = {
  budget: { years: { year: number; planned: number; spent: number; items: number; demo: boolean }[]; latest: number | null; kinds: { kind: string; planned: number; spent: number }[] };
  procurement: { byStatus: { year: number; status: string; count: number; estimated: number; contracted: number; demo: boolean }[]; latest: any[] };
  foi: { year: number; received: number; closed: number; onTime: number; refused: number }[];
  reports: { id: string; title: string; issuedAt: string | null; fileName: string; size: number; isDemo: boolean }[];
};
const EMPTY: T = { budget: { years: [], latest: null, kinds: [] }, procurement: { byStatus: [], latest: [] }, foi: [], reports: [] };
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const STATUS_TONE: Record<string, 'gray' | 'warning' | 'success' | 'pink'> = { Planirano: 'gray', 'U toku': 'warning', Ugovoreno: 'success', Poništeno: 'pink' };

export default async function Transparency() {
  const d = await apiSafe<T>('/transparency', EMPTY);
  const by = d.budget.years.find((y) => y.year === d.budget.latest);
  const procYear = d.procurement.byStatus[0]?.year;
  const proc = d.procurement.byStatus.filter((p) => p.year === procYear);
  const procDemo = proc.some((p) => p.demo);
  const foi = d.foi[0];

  const demo = !!by?.demo || procDemo;
  const steps: [string, string][] = [['Provjerite da li je već objavljeno', 'indeks-registar navodi koje informacije Ministarstvo posjeduje i gdje su dostupne.'], ['Podnesite zahtjev', 'elektronski, s opisom informacije i načinom dostave. Odmah dobijate broj predmeta.'], ['Odgovor u roku od 15 dana', 'Ministarstvo odobrava pristup ili donosi rješenje s poukom o pravu na žalbu. Možete se obratiti i Instituciji ombudsmena.']];
  return (
    <>
      <PageHero crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Informacije' }, { label: 'Transparentnost' }]} eyebrow="Otvorena uprava" title="Transparentnost i pristup informacijama"
        search={{ action: '/pretraga', placeholder: 'Pretraži budžet, nabavke, izvještaje' }}
        actions={<Link href="/registri/indeks-registar">Indeks-registar</Link>}>
        Kako Ministarstvo troši javni novac, šta nabavlja i kako odgovara na zahtjeve građana. Svaki podatak se može preuzeti, a ono što nije objavljeno možete zatražiti.
      </PageHero>

      {/* 04 · Pregled (Figma 331:97639) */}
      <Sub gap="gap-6">
        <Stats items={[
          [by ? km(by.planned) : '—', `Budžet ${d.budget.latest ?? ''}${by?.demo ? ' (primjer)' : ''}`.trim()],
          [by ? `${pct(by.spent, by.planned)} %` : '—', `Izvršeno${by?.demo ? ' (primjer)' : ''}`],
          [String(proc.reduce((t, p) => t + p.count, 0)), `Nabavke ${procYear ?? ''}${procDemo ? ' (primjer)' : ''}`.trim()],
          [foi?.closed ? `${pct(foi.onTime, foi.closed)} %` : '—', 'Zahtjeva za informacije riješeno u roku'],
        ]} />
        {demo && <span className="self-start max-w-full [&>span]:whitespace-normal"><BlogTag tone="gold">Demo podaci · iznosi nisu stvarni dok ih Ministarstvo ne upiše</BlogTag></span>}
      </Sub>

      {/* 05 · Pristup informacijama */}
      <Sub id="pristup-informacijama" bg="bg-[var(--br-25)]">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-16">
          <div className="flex flex-col gap-3 lg:flex-1">
            <div className="flex flex-col gap-3">
              <p className="text-[14px] leading-5 font-semibold text-[var(--br-600)]">ZOSPI FBiH</p>
              <h2 className="text-[30px] leading-[38px] font-semibold text-[#171717] lg:text-[36px] lg:leading-[44px]">Pristup informacijama</h2>
              <p className="text-[16px] leading-6 text-[#525252] lg:text-[18px] lg:leading-7">Svako fizičko i pravno lice ima pravo pristupa informacijama koje su pod kontrolom Ministarstva, bez obrazloženja zašto ih traži.</p>
            </div>
            <ol className="flex flex-col gap-3">
              {steps.map(([t, x], i) => <li key={t} className="flex gap-4 text-[18px] leading-[31px] text-[#404040]"><span className="mt-0.5 flex h-7 min-w-[27px] shrink-0 items-center justify-center rounded-[6px] bg-[var(--br-700)] text-[14px] leading-5 font-semibold text-white">{i + 1}</span><span><b className="font-semibold text-[#171717]">{t}</b> — {x}</span></li>)}
            </ol>
            <div className="flex flex-col gap-3 pt-3"><BottomActs acts={[{ label: 'Zahtjev za pristup informacijama', href: '/e-usluge/obrasci/zahtjev-za-pristup-informacijama', v: 'primary', arrow: true }, { label: 'Status predmeta', href: '/e-usluge/status', v: 'secondary' }]} /></div>
          </div>
          <div className="lg:w-[400px] lg:shrink-0">
            <ServiceCard icon={<BarChart07 size={22} />} tag="Iz e-pisarnice" title="Zahtjevi po godinama" text={d.foi.length ? (
              <table className="w-full text-left text-[14px]">
                <thead className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6b6b6b]"><tr className="border-b border-[#e5e5e5]"><th className="py-2">God.</th><th className="py-2 text-right">Prim.</th><th className="py-2 text-right">Rij.</th><th className="py-2 text-right">U roku</th><th className="py-2 text-right">Odb.</th></tr></thead>
                <tbody className="divide-y divide-[#f0f0f0] tabular-nums text-[#404040]">{d.foi.map((f) => <tr key={f.year}><td className="py-2 font-semibold">{f.year}</td><td className="py-2 text-right">{f.received}</td><td className="py-2 text-right">{f.closed}</td><td className="py-2 text-right">{f.closed ? `${pct(f.onTime, f.closed)} %` : '—'}</td><td className="py-2 text-right">{f.refused}</td></tr>)}</tbody>
              </table>
            ) : 'Elektronski zahtjevi primaju se od pokretanja portala. Statistika se prikazuje čim stigne prvi zahtjev.'} meta="Rok: 15 dana" cta="Indeks-registar" href="/registri/indeks-registar" />
          </div>
        </div>
      </Sub>

      {/* 06 · Budžet */}
      <Sub id="budzet" eyebrow="Javni novac" title={`Budžet${d.budget.latest ? ` ${d.budget.latest}.` : ''}`} text={`Planirana i izvršena sredstva po vrstama rashoda.${by?.demo ? ' Primjer: iznosi nisu stvarni dok ih Ministarstvo ne upiše.' : ''}`}
        acts={[{ label: 'Sve pozicije', href: '/registri/budzet', v: 'primary', arrow: true }, { label: 'CSV', href: '/api/registries/budzet/export.csv', v: 'secondary' }]}>
        {d.budget.kinds.length ? (
          <ul className="flex max-w-[840px] flex-col gap-5">
            {d.budget.kinds.map((k) => (
              <li key={k.kind} className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1"><span className="text-[16px] leading-6 font-semibold text-[#171717]">{k.kind}</span><span className="text-[14px] leading-5 tabular-nums text-[#525252]">{km(k.spent)} od {km(k.planned)} · {pct(k.spent, k.planned)} %</span></div>
                <div className="h-2 rounded-[4px] bg-[var(--br-50)]" role="img" aria-label={`${k.kind}: izvršeno ${pct(k.spent, k.planned)} posto`}><div className="h-2 rounded-[4px] bg-[var(--mtto-institution-neretva-cyan)]" style={{ width: `${Math.min(100, pct(k.spent, k.planned))}%` }} /></div>
              </li>
            ))}
          </ul>
        ) : <p className="text-[16px] text-[#525252]">Budžet još nije objavljen.</p>}
      </Sub>

      {/* 07 · Javne nabavke */}
      <Sub id="nabavke" bg="bg-[var(--br-900)]" dark gap="gap-6" eyebrow="Javne nabavke" title={`Nabavke${procYear ? ` ${procYear}.` : ''}`} text={`Obavještenja i tenderska dokumentacija objavljuju se na portalu e-Nabavke.${procDemo ? ' Primjer: postupci i dobavljači nisu stvarni.' : ''}`}
        acts={[{ label: 'Sve nabavke', href: '/registri/javne-nabavke', v: 'gold', arrow: true }, { label: 'e-Nabavke', href: 'https://next.ejn.gov.ba/', v: 'outlineDark', external: true }]}>
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-6">
          {['Planirano', 'U toku', 'Ugovoreno', 'Poništeno'].map((st) => { const p = proc.find((x) => x.status === st); return (
            <div key={st} className="flex flex-col-reverse justify-end gap-1 rounded-[16px] bg-[var(--br-800)] px-6 py-5"><dt className="text-[14px] leading-5 font-medium text-[var(--br-200)]">{st} · {st === 'U toku' ? 'procijenjeno ' : ''}{st === 'Ugovoreno' ? km(p?.contracted ?? 0) : km(p?.estimated ?? 0)}</dt><dd className="text-[30px] leading-[38px] font-semibold text-white">{p?.count ?? 0}</dd></div>
          ); })}
        </dl>
        {d.procurement.latest.length > 0 && (
          <div className="overflow-hidden rounded-[20px] bg-white px-4 lg:px-0">
            <div className="hidden grid-cols-[596px_minmax(0,1fr)_140px_120px_20px] gap-6 border-b border-[#d4d4d4] bg-[var(--br-25)] px-6 py-3 text-[11px] leading-[14px] font-semibold uppercase tracking-[0.06em] text-[#6b6b6b] lg:grid"><span>Predmet · Postupak</span><span>Dobavljač</span><span>Vrijednost</span><span>Status</span><span /></div>
            <ul>{d.procurement.latest.map((p) => (
              <li key={p.id} className="border-b border-[#d4d4d4] last:border-0"><Link href={`/registri/javne-nabavke/${p.id}`} className="group flex flex-col gap-1.5 py-4 lg:grid lg:grid-cols-[596px_minmax(0,1fr)_140px_120px_20px] lg:items-center lg:gap-6 lg:px-6 lg:py-[18px] lg:hover:bg-[var(--br-25)]">
                <span className="lg:hidden"><BlogTag tone={STATUS_TONE[p.status] ?? 'gray'}>{p.status}</BlogTag></span>
                <span className="flex flex-col gap-0.5"><b className="text-[16px] leading-6 font-semibold text-[#171717]">{p.predmet}</b><span className="text-[14px] leading-5 text-[#525252]">{p.postupak ?? '—'}</span></span>
                <span className="flex gap-3 text-[14px] leading-5 text-[#404040] lg:contents"><span>{p.dobavljac ?? '—'}</span><span className="tabular-nums">{km(p.ugovoreno ?? p.procijenjeno ?? null)}</span></span>
                <span className="hidden lg:block"><BlogTag tone={STATUS_TONE[p.status] ?? 'gray'}>{p.status}</BlogTag></span>
                <ChevronRight size={20} className="hidden text-[#a3a3a3] group-hover:text-[var(--br-700)] lg:block" />
              </Link></li>
            ))}</ul>
          </div>
        )}
      </Sub>

      {/* 08 · Izvještaji o radu */}
      <Sub id="izvjestaji" bg="bg-[var(--br-50)]" gap="gap-6" eyebrow="Izvještaji" title="Izvještaji o radu" text="Godišnji izvještaji, izvještaji o izvršenju budžeta i revizije." acts={[{ label: 'Svi izvještaji', href: '/propisi?docType=IZVJESTAJ#tablica', v: 'secondary', arrow: true }]}>
        {d.reports.length ? (
          <ul className="flex flex-col gap-3">
            {d.reports.map((r) => <DocRow key={r.id} id={r.id} title={r.title} fileName={r.fileName} size={r.size} tag="Izvještaj" card meta={[r.isDemo && 'Primjer', r.issuedAt && dateShort(r.issuedAt)].filter(Boolean).join(' · ')} />)}
          </ul>
        ) : <Note>Izvještaji se objavljuju u Dokumentima i propisima s vrstom „Izvještaj“ i ovdje se pojavljuju automatski.</Note>}
      </Sub>
    </>
  );
}
