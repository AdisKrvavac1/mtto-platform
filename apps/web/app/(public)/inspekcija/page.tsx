// F2-20: godišnji plan i izvještaj inspekcijskog nadzora u strukturiranom obliku.
// Podaci su u registrima „plan-nadzora“ i „izvjestaj-nadzora“ (CMS, CSV, javni API).
import Link from 'next/link';
import { apiSafe } from '@/lib/api';
import type { RegEntry } from '@/lib/registry';
import { Badge, Card, Container, HB1, HB2, Head, PageHero } from '@/components/uui';
import { Code02, Download01, ShieldTick } from '@untitledui/icons';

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

  return (
    <>
      <PageHero
        crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Inspekcija' }]}
        eyebrow="Inspekcijski nadzor" title="Plan i izvještaj nadzora"
        stats={[
          { label: `Planiranih nadzora ${year}.`, value: v(t?.planirano ?? null) },
          { label: 'Izvršenih nadzora', value: v(t?.nadzora ?? null) },
          { label: 'Prekršajnih naloga', value: v(t?.nalozi ?? null) },
          { label: 'Iznos kazni', value: v(t?.kazne ?? null, ' KM') },
        ]}
        actions={<><Link href="/e-usluge/prijava-inspekciji" className={HB1}><ShieldTick size={20} />Prijavi inspekciji</Link><a href="/api/registries/plan-nadzora/export.csv" className={HB2}><Download01 size={20} />Plan (CSV)</a></>}
      >
        Šta inspekcija planira kontrolisati, šta je izvršeno i šta je utvrđeno, po područjima. Podaci su dostupni i kao otvoreni podaci.
      </PageHero>

      <section className="bg-white py-16 md:py-20">
        <Container>
          <Head k={`Godina ${year}.`} t="Plan i izvršenje po područjima" s="Svijetla traka je plan, tamna izvršeni nadzori."
            action={years.length > 1 ? <div className="flex gap-2">{years.map((y) => <Link key={y} href={`/inspekcija?godina=${y}`} className={`rounded-[8px] px-3 py-1.5 text-[14px] font-semibold ${y === year ? 'bg-[var(--br-50)] text-[var(--br-700)]' : 'text-[#525252] hover:bg-[#fafafa]'}`}>{y}.</Link>)}</div> : undefined} />
          {res.demo && <p className="mt-6 flex items-start gap-2 rounded-[12px] bg-[#fffcf5] p-4 text-[14px] text-[#b54708] ring-1 ring-inset ring-[#fedf89]"><Badge tone="warning">Demo</Badge>Dio plana ili izvještaja sadrži demo vrijednosti. Službeni plan i izvještaj Ministarstvo upisuje u CMS.</p>}
          {rows.length === 0 ? <p className="mt-8 text-[16px] text-[#525252]">Za {year}. još nema upisanog plana ni izvještaja.</p> : (
            <>
              {chart && <Card className="mt-8 p-6"><PlanChart rows={rows} /></Card>}
              <div className="mt-8 overflow-x-auto rounded-[12px] ring-1 ring-inset ring-[#e5e5e5]">
                <table className="w-full min-w-[820px] text-left text-[14px]">
                  <thead className="bg-[#fafafa] text-[12px] font-medium text-[#525252]"><tr><th className="px-5 py-3">Područje</th><th className="px-5 py-3 text-right">Plan</th><th className="px-5 py-3 text-right">Izvršeno</th><th className="px-5 py-3 text-right">Izvršenje plana</th><th className="px-5 py-3 text-right">Subjekata s nepravilnostima</th><th className="px-5 py-3 text-right">Udio</th><th className="px-5 py-3 text-right">Naloga</th><th className="px-5 py-3 text-right">Kazne (KM)</th></tr></thead>
                  <tbody className="divide-y divide-[#e5e5e5]">
                    {rows.map((r) => (
                      <tr key={r.key}>
                        <td className="px-5 py-4 font-medium text-[#171717]">{r.key}{r.suppressed && <span className="block text-[12px] font-normal text-[#737373]">Manje od {res.minGroup} nadzora: detalji se ne objavljuju</span>}</td>
                        <td className="px-5 py-4 text-right tabular-nums">{v(r.planirano)}</td><td className="px-5 py-4 text-right tabular-nums">{v(r.nadzora)}</td>
                        <td className="px-5 py-4 text-right tabular-nums">{v(r.izvrsenje, ' %')}</td>
                        <td className="px-5 py-4 text-right tabular-nums">{v(r.nepravilnosti)}</td><td className="px-5 py-4 text-right tabular-nums">{r.stopa != null ? `${r.stopa.toLocaleString('bs-BA')} %` : '—'}</td>
                        <td className="px-5 py-4 text-right tabular-nums">{v(r.nalozi)}</td><td className="px-5 py-4 text-right tabular-nums">{v(r.kazne)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-4 text-[14px] text-[#525252]">Objavljuju se samo zbirni brojevi po područjima, bez naziva kontrolisanih subjekata. Udio je dio nadzora u kojima je utvrđena nepravilnost. <a href="/api/inspection/results.csv" className="font-semibold text-[var(--br-700)] hover:underline">Zbirni rezultati (CSV)</a></p>
            </>
          )}
          {rY.some((e) => e.data.mjere || e.data.izvor) && (
            <ul className="mt-6 space-y-2 text-[14px] text-[#525252]">
              {rY.filter((e) => e.data.mjere || e.data.izvor).map((e) => <li key={e.id}><b className="font-medium text-[#404040]">{e.data.podrucje}{e.data.period ? `, ${e.data.period}` : ''}:</b> {e.data.mjere}{e.data.izvor && <> <a className="font-medium text-[var(--br-700)] underline" href={e.data.izvor} target="_blank" rel="noopener">Izvor</a></>}</li>)}
            </ul>
          )}
        </Container>
      </section>

      {trend.length > 1 && (
        <section className="bg-[#fafafa] py-16 md:py-20">
          <Container>
            <Head k="Kretanje" t="Rezultati po godinama" s="Zbir svih područja za svaku godinu s upisanim izvještajem." />
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {trend.map((g) => (
                <Card key={g.key} className="p-6">
                  <p className="text-[14px] font-medium text-[#525252]">{g.key}.</p>
                  <p className="mt-2 text-[24px] leading-8 font-semibold text-[#171717]">{v(g.nalozi)} <span className="text-[14px] font-medium text-[#525252]">naloga</span></p>
                  <p className="mt-1 text-[14px] text-[#525252]">{v(g.nadzora)} nadzora · {v(g.kazne, ' KM')} kazni</p>
                </Card>
              ))}
            </div>
          </Container>
        </section>
      )}

      {/* F4-09: javne kontrolne liste */}
      <section id="kontrolne-liste" className="scroll-mt-28 bg-white py-16 md:py-20">
        <Container>
          <Head k="Kontrolne liste" t="Šta inspekcija provjerava" s="Iste liste trgovci i ugostitelji mogu proći sami, prije nadzora." action={<Link href="/inspekcija/kontrolne-liste" className="text-[14px] font-semibold text-[var(--br-700)] hover:underline">Sve liste</Link>} />
          {lists.length === 0 ? <p className="mt-8 text-[16px] text-[#525252]">Kontrolne liste još nisu objavljene.</p> : (
            <ul className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {lists.map((l) => (
                <li key={l.slug}>
                  <Card className="flex h-full flex-col p-6">
                    <div className="flex flex-wrap items-center gap-2">{l.inspection && <Badge tone="brand">{l.inspection} inspekcija</Badge>}{!l.verified && <Badge tone="warning">U pripremi</Badge>}</div>
                    <h3 className="mt-4 text-[18px] font-semibold text-[#171717]">{l.title}</h3>
                    <p className="mt-2 flex-1 text-[14px] text-[#525252]">{l.description}</p>
                    <div className="mt-5 flex flex-wrap gap-3 border-t border-[#e5e5e5] pt-4 text-[14px] font-semibold">
                      <Link href={`/inspekcija/kontrolne-liste/${l.slug}`} className="text-[var(--br-700)] hover:underline">Lista ({l.itemCount} pitanja)</Link>
                      {l.usage.includes('SAMOPROCJENA') && <Link href={`/trgovina/samoprocjena/${l.slug}`} className="text-[var(--br-700)] hover:underline">Provjerite se sami</Link>}
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </Container>
      </section>

      <section className="bg-[#fafafa] py-12">
        <Container>
          <div className="flex flex-col gap-4 rounded-[16px] bg-white p-6 ring-1 ring-inset ring-[#e5e5e5] md:flex-row md:items-center md:justify-between">
            <div><p className="flex items-center gap-2 text-[16px] font-semibold text-[#171717]"><Code02 size={20} className="text-[#737373]" />Otvoreni podaci</p>
              <p className="mt-1 text-[14px] text-[#525252]">Plan i izvještaj su javni registri: pretraga, CSV i JSON bez prijave.</p></div>
            <div className="flex flex-wrap gap-3">
              <Link href="/registri/plan-nadzora" className="inline-flex h-10 items-center rounded-[8px] px-4 text-[14px] font-semibold text-[#404040] ring-1 ring-inset ring-[#d4d4d4] hover:bg-[#fafafa]">Registar plana</Link>
              <Link href="/registri/izvjestaj-nadzora" className="inline-flex h-10 items-center rounded-[8px] px-4 text-[14px] font-semibold text-[#404040] ring-1 ring-inset ring-[#d4d4d4] hover:bg-[#fafafa]">Registar izvještaja</Link>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
