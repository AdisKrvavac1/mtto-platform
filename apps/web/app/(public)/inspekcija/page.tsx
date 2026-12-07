// F2-20: godišnji plan i izvještaj inspekcijskog nadzora u strukturiranom obliku.
// Podaci su u registrima „plan-nadzora“ i „izvjestaj-nadzora“ (CMS, CSV, javni API).
import Link from 'next/link';
import { apiSafe } from '@/lib/api';
import type { RegEntry } from '@/lib/registry';
import { BlogTag, PageHero } from '@/components/uui';
import { Building07, ChevronRight, ShoppingBag02 } from '@untitledui/icons';
import { Btn, Note, ServiceCard, Sub, cx } from '@/components/home/D';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Plan i izvještaj inspekcijskog nadzora', description: 'Šta inspekcija planira kontrolisati i šta je utvrdila, po područjima.' };

const km = (n: number) => n.toLocaleString('bs-BA');
type Group = { key: string; nadzora: number | null; planirano: number | null; nepravilnosti: number | null; nalozi: number | null; kazne: number | null; stopa: number | null; izvrsenje: number | null; suppressed: boolean };
type Results = { year: number; years: number[]; demo: boolean; minGroup: number; total: Group | null; byArea: Group[]; byInspection: Group[]; trend: Group[] };
type Checklist = { slug: string; title: string; description: string; inspection: string | null; verified: boolean; itemCount: number; usage: string[] };
const EMPTY: Results = { year: new Date().getFullYear(), years: [], demo: false, minGroup: 3, total: null, byArea: [], byInspection: [], trend: [] };
const v = (x: number | null, suf = '') => (x == null ? '—' : `${km(x)}${suf}`);

export default async function InspectionPage({ searchParams }: { searchParams: Promise<{ godina?: string }> }) {
  const sp = await searchParams;
  // F4-10: samo zbirni rezultati (bez naziva subjekata), male grupe se ne prikazuju
  const [res, rep, lists] = await Promise.all([
    apiSafe<Results>(`/inspection/results${sp.godina ? `?godina=${encodeURIComponent(sp.godina)}` : ''}`, EMPTY),
    apiSafe<{ items: RegEntry[] }>('/registries/izvjestaj-nadzora/entries?limit=500', { items: [] }),
    apiSafe<Checklist[]>('/checklists?usage=INSPEKCIJA', []),
  ]);
  const { year, years } = res;
  const rows = res.byArea;
  const t = res.total;
  const rY = rep.items.filter((e) => Number(e.data.godina) === year);

  const chip = (on: boolean) => cx('inline-flex h-10 items-center gap-2 rounded-[6px] border py-[9px] pl-3.5 pr-3 text-[14px] leading-5 font-semibold', on ? 'border-[var(--br-700)] bg-[var(--br-700)] text-white' : 'border-[#d4d4d4] bg-white text-[#404040] hover:border-[var(--br-700)]');
  const tick = <svg viewBox="0 0 14 14" className="size-3.5" fill="none" stroke="var(--mtto-institution-herzeg-gold)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m2.5 7.5 3 3 6-6.5" /></svg>;
  const meta = (r: Group) => [`Plan ${v(r.planirano)}`, `Izvršeno ${v(r.nadzora)}`, r.izvrsenje != null ? `${km(r.izvrsenje)} % izvršenja` : '', ...rY.filter((e) => e.data.podrucje === r.key && e.data.period).map((e) => String(e.data.period))].filter(Boolean).join(' · ');
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Resori' }, { label: 'Inspekcija' }]}
        eyebrow="Inspekcijski nadzor" title="Plan i izvještaj nadzora"
        search={{ action: '/registri/plan-nadzora', placeholder: 'Pretraži područja nadzora' }}
        actions={<Link href="/e-usluge/prijava-inspekciji">Prijavi inspekciji</Link>}
        stats={[
          { label: `Planiranih nadzora ${year}.`, value: v(t?.planirano ?? null) },
          { label: 'Izvršenih nadzora', value: v(t?.nadzora ?? null) },
          { label: 'Prekršajnih naloga', value: v(t?.nalozi ?? null) },
          { label: 'Iznos kazni', value: v(t?.kazne ?? null, ' KM') },
        ]}
      >
        Šta inspekcija planira kontrolisati, šta je izvršeno i šta je utvrđeno, po područjima. Podaci su dostupni i kao otvoreni podaci.
      </PageHero>

      {/* 05 · Plan i izvršenje (Figma 330:96667) */}
      <Sub bg="bg-[var(--br-25)]" gap="gap-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex max-w-[840px] flex-col gap-3">
            <p className="text-[14px] leading-5 font-semibold text-[var(--br-600)]">Godina {year}.</p>
            <h2 className="text-[30px] leading-[38px] font-semibold text-[#171717] lg:text-[36px] lg:leading-[44px]">Plan i izvršenje po područjima</h2>
            <p className="text-[16px] leading-6 text-[#525252] lg:text-[18px] lg:leading-7">Objavljuju se samo zbirni brojevi po područjima, bez naziva kontrolisanih subjekata.</p>
          </div>
          {years.length > 1 && <div className="flex gap-2">{years.map((y) => <Link key={y} href={`/inspekcija?godina=${y}`} aria-current={y === year ? 'page' : undefined} className={chip(y === year)}>{y === year && tick}{y}.</Link>)}</div>}
        </div>
        {res.demo && <Note>Dio plana ili izvještaja sadrži demo vrijednosti. Službeni plan i izvještaj Ministarstvo upisuje u CMS.</Note>}
        {rows.length === 0 ? <p className="text-[16px] text-[#525252]">Za {year}. još nema upisanog plana ni izvještaja.</p> : (
          <>
            <div className="overflow-hidden rounded-[20px] border border-[#d4d4d4] bg-white px-4 lg:px-0">
              <div className="hidden grid-cols-[594px_220px_minmax(0,1fr)_120px_20px] gap-6 border-b border-[#d4d4d4] bg-[var(--br-25)] px-6 py-3 text-[11px] leading-[14px] font-semibold uppercase tracking-[0.06em] text-[#6b6b6b] lg:grid"><span>Područje · plan / izvršeno</span><span>Subjekata s nepravilnostima</span><span>Naloga · kazne</span><span>Status</span><span /></div>
              <ul>
                {rows.map((r) => (
                  <li key={r.key} className="flex flex-col gap-1.5 border-b border-[#d4d4d4] py-4 last:border-0 lg:grid lg:grid-cols-[594px_220px_minmax(0,1fr)_120px_20px] lg:items-center lg:gap-6 lg:px-6 lg:py-[18px]">
                    <span className="lg:hidden"><BlogTag tone="brand">Objavljeno</BlogTag></span>
                    <span className="flex flex-col gap-0.5"><b className="text-[16px] leading-6 font-semibold text-[#171717]">{r.key}</b><span className="text-[14px] leading-5 text-[#525252]">{r.suppressed ? `Manje od ${res.minGroup} nadzora: detalji se ne objavljuju` : meta(r)}</span></span>
                    <span className="flex gap-3 text-[14px] leading-5 text-[#404040] lg:contents"><span>{v(r.nepravilnosti)}{r.stopa != null ? ` (${r.stopa.toLocaleString('bs-BA')} %)` : ''}</span><span>{v(r.nalozi)} · {v(r.kazne, ' KM')}</span></span>
                    <span className="hidden lg:block"><BlogTag tone="brand">Objavljeno</BlogTag></span>
                    <ChevronRight size={20} className="hidden text-[#a3a3a3] lg:block" />
                  </li>
                ))}
              </ul>
            </div>
            <span><Btn a={{ label: 'Zbirni rezultati (CSV)', href: '/api/inspection/results.csv', v: 'secondary' }} /></span>
          </>
        )}
      </Sub>

      {/* 06 · Kontrolne liste (F4-09) */}
      <Sub id="kontrolne-liste" eyebrow="Kontrolne liste" title="Šta inspekcija provjerava" text="Iste liste trgovci i ugostitelji mogu proći sami, prije nadzora." acts={[{ label: 'Sve liste', href: '/inspekcija/kontrolne-liste', v: 'secondary', arrow: true }]}>
        {lists.length === 0 ? <p className="text-[16px] text-[#525252]">Kontrolne liste još nisu objavljene.</p> : (
          <div className="grid gap-6 lg:grid-cols-2">
            {lists.map((l) => <ServiceCard key={l.slug} icon={/ugost/i.test(l.title) ? <Building07 size={22} /> : <ShoppingBag02 size={22} />} tag={l.verified ? (l.inspection ? `${l.inspection} inspekcija` : 'Objavljeno') : 'U pripremi'} tagTone={l.verified ? 'brand' : 'success'} title={l.title} text={l.description} meta={<Link href={`/inspekcija/kontrolne-liste/${l.slug}`} className="hover:underline">Lista ({l.itemCount} pitanja)</Link>} cta={l.usage.includes('SAMOPROCJENA') ? 'Provjerite se sami' : 'Otvori listu'} href={l.usage.includes('SAMOPROCJENA') ? `/trgovina/samoprocjena/${l.slug}` : `/inspekcija/kontrolne-liste/${l.slug}`} />)}
          </div>
        )}
      </Sub>

      {/* 07 · Otvoreni podaci */}
      <Sub bg="bg-[#f5f5f5]" eyebrow="Otvoreni podaci" title="Plan i izvještaj su javni registri" text="Pretraga, CSV i JSON bez prijave." acts={[{ label: 'Registar plana', href: '/registri/plan-nadzora', v: 'primary', arrow: true }, { label: 'Registar izvještaja', href: '/registri/izvjestaj-nadzora', v: 'secondary' }]} />
    </>
  );
}
