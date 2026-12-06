// F2-20: godišnji plan i izvještaj inspekcijskog nadzora u strukturiranom obliku.
// Podaci su u registrima „plan-nadzora“ i „izvjestaj-nadzora“ (CMS, CSV, javni API).
import Link from 'next/link';
import { apiSafe } from '@/lib/api';
import type { RegEntry } from '@/lib/registry';
import { PageHero } from '@/components/uui';
import { Building07, Check, Clock, ShoppingBag02 } from '@untitledui/icons';
import { Arrow, DHead, InfoNote, LinkCard, cx, dbtn, dwrap } from '@/components/home/D';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Plan i izvještaj inspekcijskog nadzora', description: 'Šta inspekcija planira kontrolisati i šta je utvrdila, po područjima.' };

const km = (n: number) => n.toLocaleString('bs-BA');
type Group = { key: string; nadzora: number | null; planirano: number | null; nepravilnosti: number | null; nalozi: number | null; kazne: number | null; stopa: number | null; izvrsenje: number | null; suppressed: boolean };
type Results = { year: number; years: number[]; demo: boolean; minGroup: number; total: Group | null; byArea: Group[]; byInspection: Group[]; trend: Group[] };
type Checklist = { slug: string; title: string; description: string; inspection: string | null; verified: boolean; itemCount: number; usage: string[] };
const EMPTY: Results = { year: new Date().getFullYear(), years: [], demo: false, minGroup: 3, total: null, byArea: [], byInspection: [], trend: [] };
const v = (x: number | null, suf = '') => (x == null ? '—' : `${km(x)}${suf}`);

function PlanChart({ rows }: { rows: Group[] }) {
  const max = Math.max(1, ...rows.map((r) => Math.max(r.planirano ?? 0, r.nadzora ?? 0)));
  const W = 1000, L = 240, H = 30 * rows.length + 30, bw = W - L - 60;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Planirani i izvršeni nadzori po područjima">
      {rows.map((r, i) => {
        const y = 10 + i * 30;
        const p = ((r.planirano ?? 0) / max) * bw, d = ((r.nadzora ?? 0) / max) * bw;
        return (
          <g key={r.key}>
            <text x={L - 12} y={y + 15} textAnchor="end" fontSize="13" fill="#404040">{r.key}</text>
            <rect x={L} y={y + 3} width={Math.max(p, 1)} height={18} rx={4} fill="var(--br-100)" />
            <rect x={L} y={y + 7} width={Math.max(d, r.nadzora ? 2 : 0)} height={10} rx={3} fill="var(--br-600)" />
            <text x={L + Math.max(p, d) + 8} y={y + 16} fontSize="12" fill="#525252">{r.nadzora ?? '—'} / {r.planirano ?? '—'}</text>
          </g>
        );
      })}
    </svg>
  );
}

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
  const trend = res.trend.filter((g) => g.nadzora != null || g.nalozi != null);
  const chart = rows.some((r) => r.planirano || r.nadzora);
  const rY = rep.items.filter((e) => Number(e.data.godina) === year);

  const pill = (on: boolean) => cx('inline-flex h-9 items-center gap-1.5 rounded-[6px] px-3.5 text-[14px] font-semibold', on ? 'bg-[var(--br-700)] text-white' : 'border border-[#d4d4d4] bg-white text-[#404040] hover:border-[var(--br-700)] hover:text-[var(--br-700)]');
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

      <section className="bg-[var(--br-25)] py-16 md:py-20">
        <div className={dwrap}>
          <DHead eyebrow={`Godina ${year}.`} title="Plan i izvršenje po područjima" text="Objavljuju se samo zbirni brojevi po područjima, bez naziva kontrolisanih subjekata."
            actions={years.length > 1 ? <>{years.map((y) => <Link key={y} href={`/inspekcija?godina=${y}`} aria-current={y === year ? 'page' : undefined} className={pill(y === year)}>{y === year && <Check size={16} />}{y}.</Link>)}</> : undefined} />
          {res.demo && <InfoNote className="mt-8">Dio plana ili izvještaja sadrži demo vrijednosti. Službeni plan i izvještaj Ministarstvo upisuje u CMS.</InfoNote>}
          {rows.length === 0 ? <p className="mt-8 text-[16px] text-[#525252]">Za {year}. još nema upisanog plana ni izvještaja.</p> : (
            <>
              {chart && <div className="mt-6 rounded-[16px] border border-[#e5e5e5] bg-white p-6"><p className="mb-4 text-[13px] text-[#525252]">Svijetla traka je plan, tamna izvršeni nadzori.</p><PlanChart rows={rows} /></div>}
              <div className="mt-6 overflow-x-auto rounded-[16px] border border-[#e5e5e5] bg-white">
                <table className="w-full min-w-[820px] text-left text-[14px]">
                  <thead className="bg-[var(--br-25)] text-[11px] font-semibold uppercase tracking-[0.06em] text-[#737373]"><tr><th className="px-5 py-3">Područje</th><th className="px-5 py-3 text-right">Plan</th><th className="px-5 py-3 text-right">Izvršeno</th><th className="px-5 py-3 text-right">Izvršenje</th><th className="px-5 py-3 text-right">S nepravilnostima</th><th className="px-5 py-3 text-right">Udio</th><th className="px-5 py-3 text-right">Naloga</th><th className="px-5 py-3 text-right">Kazne (KM)</th></tr></thead>
                  <tbody className="divide-y divide-[#e5e5e5] text-[#404040]">
                    {rows.map((r) => (
                      <tr key={r.key}>
                        <td className="px-5 py-4 font-semibold text-[#171717]">{r.key}{r.suppressed && <span className="block text-[12px] font-normal text-[#737373]">Manje od {res.minGroup} nadzora: detalji se ne objavljuju</span>}</td>
                        <td className="px-5 py-4 text-right tabular-nums">{v(r.planirano)}</td><td className="px-5 py-4 text-right tabular-nums">{v(r.nadzora)}</td>
                        <td className="px-5 py-4 text-right tabular-nums">{v(r.izvrsenje, ' %')}</td>
                        <td className="px-5 py-4 text-right tabular-nums">{v(r.nepravilnosti)}</td><td className="px-5 py-4 text-right tabular-nums">{r.stopa != null ? `${r.stopa.toLocaleString('bs-BA')} %` : '—'}</td>
                        <td className="px-5 py-4 text-right tabular-nums">{v(r.nalozi)}</td><td className="px-5 py-4 text-right tabular-nums">{v(r.kazne)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <a href="/api/inspection/results.csv" className={cx(dbtn.sm, dbtn.secondary, 'mt-6')}>Zbirni rezultati (CSV)</a>
            </>
          )}
          {rY.some((e) => e.data.mjere || e.data.izvor) && (
            <ul className="mt-6 space-y-2 text-[14px] text-[#525252]">
              {rY.filter((e) => e.data.mjere || e.data.izvor).map((e) => <li key={e.id}><b className="font-medium text-[#404040]">{e.data.podrucje}{e.data.period ? `, ${e.data.period}` : ''}:</b> {e.data.mjere}{e.data.izvor && <> <a className="font-medium text-[var(--br-700)] underline" href={e.data.izvor} target="_blank" rel="noopener">Izvor</a></>}</li>)}
            </ul>
          )}
        </div>
      </section>

      {trend.length > 1 && (
        <section className="bg-white py-16 md:py-20">
          <div className={dwrap}>
            <DHead eyebrow="Kretanje" title="Rezultati po godinama" text="Zbir svih područja za svaku godinu s upisanim izvještajem." />
            <dl className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {trend.map((g) => (
                <div key={g.key} className="rounded-[12px] border border-[#e5e5e5] bg-white px-5 py-4">
                  <dt className="text-[13px] text-[#525252]">{g.key}.</dt>
                  <dd className="mt-1 text-[26px] leading-[34px] font-semibold text-[#171717]">{v(g.nalozi)} <span className="text-[14px] font-medium text-[#525252]">naloga</span></dd>
                  <dd className="text-[13px] text-[#525252]">{v(g.nadzora)} nadzora · {v(g.kazne, ' KM')} kazni</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      )}

      {/* F4-09: javne kontrolne liste */}
      <section id="kontrolne-liste" className="scroll-mt-24 bg-white py-16 md:py-20">
        <div className={dwrap}>
          <DHead eyebrow="Kontrolne liste" title="Šta inspekcija provjerava" text="Iste liste trgovci i ugostitelji mogu proći sami, prije nadzora." actions={<Link href="/inspekcija/kontrolne-liste" className={cx(dbtn.sm, dbtn.secondary)}>Sve liste<Arrow /></Link>} />
          {lists.length === 0 ? <p className="mt-8 text-[16px] text-[#525252]">Kontrolne liste još nisu objavljene.</p> : (
            <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {lists.map((l) => (
                <LinkCard key={l.slug} icon={/ugost/i.test(l.title) ? <Building07 size={20} /> : <ShoppingBag02 size={20} />} tag={l.verified ? (l.inspection ? `${l.inspection} inspekcija` : 'Objavljeno') : 'U pripremi'} tagTone={l.verified ? 'brand' : 'success'} title={l.title} text={l.description} meta={<Link href={`/inspekcija/kontrolne-liste/${l.slug}`} className="flex items-center gap-1.5 hover:underline"><Clock size={16} />Lista ({l.itemCount} pitanja)</Link>} cta={l.usage.includes('SAMOPROCJENA') ? 'Provjerite se sami' : 'Otvori listu'} href={l.usage.includes('SAMOPROCJENA') ? `/trgovina/samoprocjena/${l.slug}` : `/inspekcija/kontrolne-liste/${l.slug}`} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="bg-[#f5f5f5] py-14 md:py-16">
        <div className={dwrap}>
          <DHead eyebrow="Otvoreni podaci" title="Plan i izvještaj su javni registri" text="Pretraga, CSV i JSON bez prijave." actions={<><Link href="/registri/plan-nadzora" className={cx(dbtn.md, dbtn.primary)}>Registar plana<Arrow /></Link><Link href="/registri/izvjestaj-nadzora" className={cx(dbtn.md, dbtn.secondary)}>Registar izvještaja</Link></>} />
        </div>
      </section>
    </>
  );
}
