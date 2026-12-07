import Link from 'next/link';
import { apiSafe } from '@/lib/api';
import { dateShort } from '@/lib/format';
import { BlogTag, Container, HB1, HB2, PageHero } from '@/components/uui';
import { Code02, Database01 } from '@untitledui/icons';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Otvoreni podaci i javni API' };

type L = { '@value': string };
type Dist = { 'dct:title': string; 'dcat:downloadURL': { '@id': string }; 'dct:format': { '@id': string } };
type Set = { 'dct:identifier': string; 'dct:title': L; 'dct:description': L; 'dcat:keyword': string[]; 'dcat:landingPage': { '@id': string }; 'dct:modified'?: { '@value': string }; 'dcat:distribution': Dist[] };
type Catalog = { 'dcat:dataset': Set[] };
type Spec = { paths: Record<string, { get: { summary: string; tags: string[] } }> };

const fmt = (d: Dist) => d['dct:format']['@id'].split('/').pop()!;
/** Apsolutne adrese iz kataloga pretvara u relativne, da linkovi rade i na drugoj domeni. */
const rel = (u: string) => u.replace(/^https?:\/\/[^/]+/, '');

export default async function OpenData() {
  const [cat, spec] = await Promise.all([apiSafe<Catalog>('/open-data/catalog', { 'dcat:dataset': [] }), apiSafe<Spec>('/openapi.json', { paths: {} })]);
  const sets = cat['dcat:dataset'];
  const regs = sets.filter((s) => s['dct:identifier'].startsWith('registar-')).length;
  const routes = Object.entries(spec.paths);
  const tags = [...new Set(routes.map(([, o]) => o.get.tags[0]))];
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Otvoreni podaci' }]}
        eyebrow="Transparentnost"
        title="Otvoreni podaci i javni API"
        stats={[{ label: 'Skupova podataka', value: sets.length }, { label: 'Javnih registara', value: regs }, { label: 'Ruta javnog API-ja', value: routes.length }, { label: 'Formati', value: 'CSV, JSON, RSS' }]}
        actions={<><a href="/api/open-data/catalog" className={HB2}><Database01 size={20} />Katalog (DCAT-AP)</a><a href="/api/openapi.json" className={HB1}><Code02 size={20} />OpenAPI 3.1</a></>}
      >
        Podaci Ministarstva u mašinski čitljivom obliku, bez prijave i bez naknade, za građane, medije, istraživače i druge institucije.
      </PageHero>

      <section className="bg-white pb-16 pt-10 md:py-24">
        <Container>
          <div className="flex flex-col gap-16 lg:px-8">
            <div className="flex flex-col gap-6">
              <h2 className="text-[24px] leading-8 font-semibold text-[#171717] md:text-[30px] md:leading-[38px]">Skupovi podataka</h2>
              <ul className="grid gap-4 md:grid-cols-2">
                {sets.map((s) => (
                  <li key={s['dct:identifier']} id={s['dct:identifier']} className="flex scroll-mt-24 flex-col gap-4 rounded-[16px] border border-black/10 p-6">
                    <div className="flex flex-col gap-2">
                      <Link href={rel(s['dcat:landingPage']['@id'])} className="text-[18px] leading-7 font-semibold text-[#171717] hover:text-[var(--br-700)]">{s['dct:title']['@value']}</Link>
                      <p className="text-[16px] leading-6 text-[#525252]">{s['dct:description']['@value']}</p>
                      {s['dct:modified'] && <p className="text-[14px] leading-5 text-[#6b6b6b]">Ažurirano {dateShort(s['dct:modified']['@value'])}</p>}
                    </div>
                    <div className="mt-auto flex flex-wrap gap-2">
                      {s['dcat:distribution'].map((d) => <a key={d['dcat:downloadURL']['@id']} href={rel(d['dcat:downloadURL']['@id'])} className="rounded-full hover:opacity-80"><BlogTag tone={fmt(d) === 'CSV' ? 'success' : fmt(d) === 'RSS' ? 'warning' : 'brand'}>{d['dct:title']}</BlogTag></a>)}
                    </div>
                  </li>
                ))}
              </ul>
              {sets.length === 0 && <p className="text-[16px] text-[#525252]">Katalog trenutno nije dostupan. Pokušajte ponovo za nekoliko minuta.</p>}
            </div>

            <div className="flex flex-col gap-6">
              <div>
                <h2 className="text-[24px] leading-8 font-semibold text-[#171717] md:text-[30px] md:leading-[38px]">Javni API</h2>
                <p className="mt-2 max-w-[768px] text-[16px] leading-6 text-[#525252]">Sve rute su samo za čitanje i ne traže prijavu. Osnovna adresa je <code className="rounded bg-[#f5f5f5] px-1.5 py-0.5 text-[14px]">/api</code>, a ograničenje je 300 zahtjeva u minuti po IP adresi. Potpun opis je u <a href="/api/openapi.json" className="font-semibold text-[var(--br-700)] hover:underline">OpenAPI 3.1 specifikaciji</a>.</p>
              </div>
              <div tabIndex={0} role="region" aria-label="Tabela, može se pomjerati vodoravno" className="overflow-x-auto rounded-[12px] border border-[#e5e5e5]">
                <table className="w-full min-w-[640px] text-left text-[14px] leading-5">
                  <thead className="bg-[#fafafa] text-[12px] leading-[18px] font-semibold text-[#525252]"><tr><th className="px-6 py-3">Ruta</th><th className="px-6 py-3">Opis</th><th className="px-6 py-3">Područje</th></tr></thead>
                  <tbody>{tags.flatMap((t) => routes.filter(([, o]) => o.get.tags[0] === t).map(([p, o]) => (
                    <tr key={p} className="border-t border-[#e5e5e5]"><td className="px-6 py-3"><code className="whitespace-nowrap font-mono text-[13px] text-[#171717]"><span className="mr-2 font-semibold text-[#067647]">GET</span>{p}</code></td><td className="px-6 py-3 text-[#525252]">{o.get.summary}</td><td className="px-6 py-3 text-[#6b6b6b]">{t}</td></tr>
                  )))}</tbody>
                </table>
              </div>
            </div>

            <p className="max-w-[768px] rounded-[12px] bg-[#fffaeb] px-5 py-4 text-[14px] leading-5 text-[#93370d] ring-1 ring-inset ring-[#fedf89]">Uslovi ponovne upotrebe (licenca) bit će objavljeni kad ih Ministarstvo odredi. Do tada navedite izvor: „Ministarstvo trgovine, turizma i zaštite okoliša HNK“. Skupovi označeni kao demo nisu službeni podaci.</p>
          </div>
        </Container>
      </section>
    </>
  );
}
