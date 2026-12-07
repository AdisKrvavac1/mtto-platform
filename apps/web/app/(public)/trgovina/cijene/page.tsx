import Link from 'next/link';
import { apiSafe } from '@/lib/api';
import { dateLong } from '@/lib/format';
import { EMPTY_PRICES, km, pct, type Prices } from '@/lib/trade';
import { Badge, Card, Container, PageHero } from '@/components/uui';
import BasketChart from '@/components/trade/BasketChart';
import { Database01, Download01, FilterLines } from '@untitledui/icons';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Cijene i opskrbljenost', description: 'Cijene i dostupnost osnovnih proizvoda u trgovinama HNK, po datumu praćenja i općini.' };

const chg = (n: number | null) => (n == null ? 'text-[#6b6b6b]' : n > 0 ? 'text-[#d92d20]' : n < 0 ? 'text-[var(--gr-700,#067647)]' : 'text-[#6b6b6b]');

export default async function PricesPage({ searchParams }: { searchParams: Promise<{ opcina?: string }> }) {
  const { opcina } = await searchParams;
  const p = await apiSafe<Prices>(`/market/prices${opcina ? `?opcina=${encodeURIComponent(opcina)}` : ''}`, EMPTY_PRICES);
  const last = p.basket.series[p.basket.series.length - 1];
  const first = p.basket.series[0];
  const basketChange = last && first && p.basket.series.length > 1 ? (100 * (last.total - first.total)) / first.total : null;
  const scarce = p.products.filter((x) => x.dostupnost < 80);
  return (
    <>
      <PageHero crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Trgovina', href: '/trgovina' }, { label: 'Cijene i opskrbljenost' }]} eyebrow="Praćenje tržišta" title="Cijene i opskrbljenost"
        stats={p.lastDate ? [{ value: dateLong(p.lastDate), label: 'Zadnje praćenje' }, { value: p.products.length, label: 'Proizvoda' }, ...(last ? [{ value: `${km(last.total)} KM`, label: `Korpa od ${p.basket.products.length} proizvoda` }] : [])] : undefined}>
        Cijene i dostupnost osnovnih proizvoda u prodajnim objektima na području kantona. Prikazane su prosječne, najniže i najviše cijene iz zadnjeg praćenja.
      </PageHero>
      <section className="bg-white pb-20 pt-12 md:pt-16">
        <Container>
          {p.demo && <p className="mb-6"><Badge tone="warning" size="md">Demo podaci</Badge></p>}
          {!p.lastDate ? (
            <Card className="p-8 text-center">
              <Database01 size={28} className="mx-auto text-[#a3a3a3]" />
              <h2 className="mt-4 text-[18px] font-semibold text-[#171717]">Praćenje cijena još nije objavljeno</h2>
              <p className="mx-auto mt-2 max-w-[560px] text-[16px] text-[#525252]">Ovdje se pojavljuju rezultati čim Ministarstvo objavi prvo praćenje. Kada se počinje i koje proizvode obuhvata: provjeriti s Ministarstvom.</p>
            </Card>
          ) : (
            <div className="flex flex-col gap-8">
              <form className="flex flex-wrap items-end gap-3" action="/trgovina/cijene">
                <label className="flex flex-col gap-1.5 text-[14px] font-medium text-[#404040]">Općina / grad
                  <select name="opcina" defaultValue={opcina ?? ''} className="h-10 min-w-[220px] rounded-[8px] border border-[#d4d4d4] bg-white px-3 text-[16px] text-[#171717]">
                    <option value="">Cijeli kanton</option>
                    {p.opcine.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                </label>
                <button className="inline-flex h-10 items-center gap-1.5 rounded-[8px] bg-white px-3.5 text-[14px] font-semibold text-[#404040] ring-1 ring-inset ring-[#d4d4d4] hover:bg-[#fafafa]"><FilterLines size={20} />Prikaži</button>
              </form>

              <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
                <Card className="p-6">
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div><p className="text-[14px] font-medium text-[#525252]">Ukupno, korpa od {p.basket.products.length} proizvoda{opcina ? `, ${opcina}` : ''}</p><p className="mt-1 text-[36px] leading-[44px] font-semibold text-[#171717]">{last ? `${km(last.total)} KM` : '—'}</p></div>
                    {basketChange != null && <Badge tone={basketChange > 0 ? 'error' : 'success'} size="md">{pct(basketChange)} od {dateLong(first.datum)}</Badge>}
                  </div>
                  <div className="mt-6"><BasketChart series={p.basket.series} /></div>
                  {p.basket.products.length > 0 && <p className="mt-4 text-[12px] text-[#6b6b6b]">Korpa: {p.basket.products.join(', ')}. Ulaze proizvodi s cijenom u svakom prikazanom praćenju.</p>}
                </Card>
                <Card className="p-6">
                  <h2 className="text-[18px] font-semibold text-[#171717]">Opskrbljenost</h2>
                  <p className="mt-1 text-[14px] text-[#525252]">Udio objekata u kojima je proizvod bio u prodaji.</p>
                  {scarce.length === 0 ? <p className="mt-4 text-[14px] text-[#067647]">Svi praćeni proizvodi bili su dostupni u najmanje 80 % objekata.</p> : (
                    <ul className="mt-4 flex flex-col gap-3">{scarce.map((x) => (
                      <li key={x.proizvod + x.jedinica}>
                        <div className="flex justify-between text-[14px]"><span className="font-medium text-[#171717]">{x.proizvod} <span className="text-[#6b6b6b]">{x.jedinica}</span></span><span className="font-semibold text-[#b54708]">{x.dostupnost} %</span></div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#f5f5f5]"><div className="h-full rounded-full bg-[#f79009]" style={{ width: `${x.dostupnost}%` }} /></div>
                      </li>
                    ))}</ul>
                  )}
                </Card>
              </div>

              <Card className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5e5e5] px-6 py-5">
                  <div><h2 className="text-[18px] font-semibold text-[#171717]">Cijene po proizvodu</h2><p className="text-[14px] text-[#525252]">Praćenje {dateLong(p.lastDate)}{opcina ? `, ${opcina}` : ', cijeli kanton'}. Promjena je u odnosu na prethodno praćenje.</p></div>
                  <a href={`/api/registries/${p.registry?.slug}/export.csv`} className="inline-flex h-10 items-center gap-1.5 rounded-[8px] bg-white px-3.5 text-[14px] font-semibold text-[#404040] ring-1 ring-inset ring-[#d4d4d4] hover:bg-[#fafafa]"><Download01 size={20} />Svi podaci (CSV)</a>
                </div>
                <div tabIndex={0} role="region" aria-label="Tabela, može se pomjerati vodoravno" className="overflow-x-auto">
                  <table className="w-full min-w-[720px] text-[14px]">
                    <thead><tr className="bg-[#fafafa] text-left text-[12px] font-medium text-[#525252]">
                      <th className="px-6 py-3">Proizvod</th><th className="px-6 py-3 text-right">Prosjek</th><th className="px-6 py-3 text-right">Najniža</th><th className="px-6 py-3 text-right">Najviša</th><th className="px-6 py-3 text-right">Promjena</th><th className="px-6 py-3 text-right">Dostupnost</th>
                    </tr></thead>
                    <tbody>{p.products.map((x) => (
                      <tr key={x.proizvod + x.jedinica} className="border-t border-[#e5e5e5]">
                        <td className="px-6 py-3"><b className="font-semibold text-[#171717]">{x.proizvod}</b> <span className="text-[#6b6b6b]">{x.jedinica}</span>{x.kategorija && <span className="block text-[12px] text-[#6b6b6b]">{x.kategorija}</span>}</td>
                        <td className="px-6 py-3 text-right font-semibold text-[#171717]">{km(x.avg)} KM</td>
                        <td className="px-6 py-3 text-right text-[#525252]">{km(x.min)}</td>
                        <td className="px-6 py-3 text-right text-[#525252]">{km(x.max)}</td>
                        <td className={`px-6 py-3 text-right font-semibold ${chg(x.change)}`}>{pct(x.change)}</td>
                        <td className="px-6 py-3 text-right text-[#525252]">{x.dostupnost} %</td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              </Card>
              <p className="text-[14px] text-[#525252]">Podaci su otvoreni: pojedinačna zapažanja su u <Link href={`/registri/${p.registry?.slug}`} className="font-semibold text-[var(--br-700)] hover:underline">registru</Link> i u <Link href="/otvoreni-podaci" className="font-semibold text-[var(--br-700)] hover:underline">katalogu otvorenih podataka</Link>.</p>
            </div>
          )}
        </Container>
      </section>
    </>
  );
}
