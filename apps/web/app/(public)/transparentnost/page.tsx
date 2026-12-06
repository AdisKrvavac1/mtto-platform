// F2-10: transparentnost i pristup informacijama (ZOSPI FBiH). Podaci dolaze iz registara (budžet, nabavke,
// indeks-registar), dokumenata i e-pisarnice; Ministarstvo ih uređuje u CMS-u.
import Link from 'next/link';
import { apiSafe } from '@/lib/api';
import { km } from '@/lib/calls';
import { dateShort } from '@/lib/format';
import { BlogTag, PageHero } from '@/components/uui';
import { ArrowUpRight, BarChart07, ChevronRight, Clock, LinkExternal01 } from '@untitledui/icons';
import DocRow from '@/components/home/DocRow';
import { Arrow, DHead, InfoNote, cx, dbtn, dwrap } from '@/components/home/D';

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
  return (
    <>
      <PageHero crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Informacije' }, { label: 'Transparentnost' }]} eyebrow="Otvorena uprava" title="Transparentnost i pristup informacijama"
        search={{ action: '/pretraga', placeholder: 'Pretraži budžet, nabavke, izvještaje' }}
        actions={<Link href="/registri/indeks-registar">Indeks-registar</Link>}
        stats={[
          { label: `Budžet ${d.budget.latest ?? ''}${by?.demo ? ' (primjer)' : ''}`.trim(), value: by ? km(by.planned) : '—' },
          { label: `Izvršeno${by?.demo ? ' (primjer)' : ''}`, value: by ? `${pct(by.spent, by.planned)} %` : '—' },
          { label: `Nabavke ${procYear ?? ''}${procDemo ? ' (primjer)' : ''}`.trim(), value: String(proc.reduce((t, p) => t + p.count, 0)) },
          { label: 'Zahtjeva za informacije riješeno u roku', value: foi?.closed ? `${pct(foi.onTime, foi.closed)} %` : '—' },
        ]}>
        Kako Ministarstvo troši javni novac, šta nabavlja i kako odgovara na zahtjeve građana. Svaki podatak se može preuzeti, a ono što nije objavljeno možete zatražiti.
      </PageHero>
      {demo && <div className={cx(dwrap, '-mt-6 mb-10 md:-mt-8')}><BlogTag tone="warning">Demo podaci · iznosi nisu stvarni dok ih Ministarstvo ne upiše</BlogTag></div>}

      <section id="pristup-informacijama" className="scroll-mt-24 bg-[var(--br-25)] py-16 md:py-20">
        <div className={cx(dwrap, 'grid gap-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:gap-16')}>
          <div>
            <DHead eyebrow="ZOSPI FBiH" title="Pristup informacijama" text="Svako fizičko i pravno lice ima pravo pristupa informacijama koje su pod kontrolom Ministarstva, bez obrazloženja zašto ih traži." />
            <ol className="mt-6 flex flex-col gap-3 text-[15px] leading-6 text-[#404040]">
              {[['Provjerite da li je već objavljeno', 'indeks-registar navodi koje informacije Ministarstvo posjeduje i gdje su dostupne.'], ['Podnesite zahtjev', 'elektronski, s opisom informacije i načinom dostave. Odmah dobijate broj predmeta.'], ['Odgovor u roku od 15 dana', 'Ministarstvo odobrava pristup ili donosi rješenje s poukom o pravu na žalbu. Možete se obratiti i Instituciji ombudsmena.']].map(([t, x], i) => (
                <li key={t} className="flex gap-3"><span className="flex size-[22px] shrink-0 items-center justify-center rounded-[4px] bg-[var(--br-700)] text-[12px] font-semibold text-white">{i + 1}</span><span><b className="font-semibold text-[#171717]">{t}</b> — {x}</span></li>
              ))}
            </ol>
            <div className="mt-6 flex flex-wrap gap-2"><Link href="/e-usluge/obrasci/zahtjev-za-pristup-informacijama" className={cx(dbtn.sm, dbtn.primary)}>Zahtjev za pristup informacijama<Arrow /></Link><Link href="/e-usluge/status" className={cx(dbtn.sm, dbtn.secondary)}>Status predmeta</Link></div>
            <p className="mt-6 text-[13px] text-[#737373]">Zakon o slobodi pristupa informacijama u Federaciji BiH (Sl. novine FBiH 32/01, 48/11). Za ličnu informaciju o sebi Ministarstvo može tražiti dokaz identiteta.</p>
          </div>
          <div className="flex flex-col rounded-[16px] border border-[#e5e5e5] bg-white p-6">
            <span className="flex items-start justify-between"><span className="flex size-10 items-center justify-center rounded-[8px] bg-[var(--br-50)] text-[var(--br-700)]"><BarChart07 size={20} /></span><BlogTag tone="success">Iz e-pisarnice</BlogTag></span>
            <h3 className="mt-5 text-[18px] leading-7 font-semibold text-[#171717]">Zahtjevi po godinama</h3>
            {d.foi.length ? (
              <table className="mt-3 w-full text-left text-[13px]">
                <thead className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#737373]"><tr className="border-b border-[#e5e5e5]"><th className="py-2">God.</th><th className="py-2 text-right">Prim.</th><th className="py-2 text-right">Rij.</th><th className="py-2 text-right">U roku</th><th className="py-2 text-right">Odb.</th></tr></thead>
                <tbody className="divide-y divide-[#f0f0f0] tabular-nums text-[#404040]">{d.foi.map((f) => <tr key={f.year}><td className="py-2 font-semibold">{f.year}</td><td className="py-2 text-right">{f.received}</td><td className="py-2 text-right">{f.closed}</td><td className="py-2 text-right">{f.closed ? `${pct(f.onTime, f.closed)} %` : '—'}</td><td className="py-2 text-right">{f.refused}</td></tr>)}</tbody>
              </table>
            ) : <p className="mt-1 text-[14px] leading-5 text-[#525252]">Elektronski zahtjevi primaju se od pokretanja portala. Statistika se prikazuje čim stigne prvi zahtjev.</p>}
            <span className="mt-5 flex items-center justify-between border-t border-[#e5e5e5] pt-4 text-[13px]"><span className="flex items-center gap-1.5 text-[#525252]"><Clock size={16} />Rok: 15 dana</span><Link href="/registri/indeks-registar" className="inline-flex items-center gap-1 font-semibold text-[var(--br-700)]">Indeks-registar<ArrowUpRight size={16} /></Link></span>
          </div>
        </div>
      </section>

      <section id="budzet" className="scroll-mt-24 bg-white py-16 md:py-20">
        <div className={dwrap}>
          <DHead eyebrow="Javni novac" title={`Budžet${d.budget.latest ? ` ${d.budget.latest}.` : ''}`} text={`Planirana i izvršena sredstva po vrstama rashoda.${by?.demo ? ' Primjer: iznosi nisu stvarni dok ih Ministarstvo ne upiše.' : ''}`}
            actions={<><Link href="/registri/budzet" className={cx(dbtn.sm, dbtn.primary)}>Sve pozicije<Arrow /></Link><a href="/api/registries/budzet/export.csv" className={cx(dbtn.sm, dbtn.secondary)}>CSV</a></>} />
          {d.budget.kinds.length ? (
            <ul className="mt-8 flex max-w-[840px] flex-col gap-5">
              {d.budget.kinds.map((k) => (
                <li key={k.kind}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2"><span className="text-[15px] font-semibold text-[#171717]">{k.kind}</span><span className="text-[13px] tabular-nums text-[#525252]">{km(k.spent)} od {km(k.planned)} · {pct(k.spent, k.planned)} %</span></div>
                  <div className="mt-2 h-1.5 rounded-full bg-[var(--br-50)]" role="img" aria-label={`${k.kind}: izvršeno ${pct(k.spent, k.planned)} posto`}>
                    <div className="h-1.5 rounded-full bg-[var(--mtto-institution-neretva-cyan)]" style={{ width: `${Math.min(100, pct(k.spent, k.planned))}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          ) : <p className="mt-8 text-[15px] text-[#525252]">Budžet još nije objavljen.</p>}
        </div>
      </section>

      <section id="nabavke" className="scroll-mt-24 bg-[var(--br-900)] py-16 md:py-20">
        <div className={dwrap}>
          <DHead dark eyebrow="Javne nabavke" title={`Nabavke${procYear ? ` ${procYear}.` : ''}`} text={`Obavještenja i tenderska dokumentacija objavljuju se na portalu e-Nabavke.${procDemo ? ' Primjer: postupci i dobavljači nisu stvarni.' : ''}`}
            actions={<><Link href="/registri/javne-nabavke" className={cx(dbtn.sm, dbtn.gold)}>Sve nabavke<Arrow /></Link><a href="https://next.ejn.gov.ba/" target="_blank" rel="noopener" className={cx(dbtn.sm, dbtn.darkOutline)}>e-Nabavke<LinkExternal01 size={14} /></a></>} />
          <dl className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {['Planirano', 'U toku', 'Ugovoreno', 'Poništeno'].map((st) => { const p = proc.find((x) => x.status === st); return (
              <div key={st} className="flex flex-col-reverse rounded-[12px] bg-[var(--br-800)] px-5 py-4"><dt className="text-[13px] text-[var(--br-300)]">{st} · {st === 'Ugovoreno' ? km(p?.contracted ?? 0) : km(p?.estimated ?? 0)}</dt><dd className="text-[26px] leading-[34px] font-semibold text-white">{p?.count ?? 0}</dd></div>
            ); })}
          </dl>
          {d.procurement.latest.length > 0 && (
            <div className="mt-6 overflow-hidden rounded-[16px] bg-white">
              <div className="hidden grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_140px_130px_24px] gap-4 border-b border-[#e5e5e5] bg-[var(--br-25)] px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#737373] md:grid"><span>Predmet · Postupak</span><span>Dobavljač</span><span>Vrijednost</span><span>Status</span><span /></div>
              <ul className="divide-y divide-[#e5e5e5]">{d.procurement.latest.map((p) => (
                <li key={p.id}><Link href={`/registri/javne-nabavke/${p.id}`} className="group grid gap-1 px-6 py-4 hover:bg-[var(--br-25)] md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_140px_130px_24px] md:items-center md:gap-4">
                  <span><b className="block text-[15px] font-semibold text-[#171717]">{p.predmet}</b><span className="text-[13px] text-[#737373]">{p.postupak ?? '—'}</span></span>
                  <span className="text-[14px] text-[#525252]">{p.dobavljac ?? '—'}</span>
                  <span className="text-[14px] tabular-nums text-[#404040]">{km(p.ugovoreno ?? p.procijenjeno ?? null)}</span>
                  <span><BlogTag tone={STATUS_TONE[p.status] ?? 'gray'}>{p.status}</BlogTag></span>
                  <ChevronRight size={18} className="hidden text-[#a3a3a3] group-hover:text-[var(--br-700)] md:block" />
                </Link></li>
              ))}</ul>
            </div>
          )}
        </div>
      </section>

      <section id="izvjestaji" className="scroll-mt-24 bg-[var(--br-50)] py-16 md:py-20">
        <div className={dwrap}>
          <DHead eyebrow="Izvještaji" title="Izvještaji o radu" text="Godišnji izvještaji, izvještaji o izvršenju budžeta i revizije." actions={<Link href="/propisi?docType=IZVJESTAJ#tablica" className={cx(dbtn.sm, dbtn.secondary)}>Svi izvještaji<Arrow /></Link>} />
          {d.reports.length ? (
            <ul className="mt-8 flex flex-col gap-3">
              {d.reports.map((r) => <DocRow key={r.id} id={r.id} title={r.title} fileName={r.fileName} size={r.size} tag="Izvještaj" card meta={[r.isDemo && 'Primjer', r.issuedAt && dateShort(r.issuedAt)].filter(Boolean).join(' · ')} />)}
            </ul>
          ) : <InfoNote className="mt-8">Izvještaji se objavljuju u Dokumentima i propisima s vrstom „Izvještaj“ i ovdje se pojavljuju automatski.</InfoNote>}
        </div>
      </section>
    </>
  );
}
