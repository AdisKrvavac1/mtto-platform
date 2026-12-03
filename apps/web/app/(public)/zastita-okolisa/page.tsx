import Link from 'next/link';
import { apiSafe, type Permit, type PostListItem, type MapPoint } from '@/lib/api';
import { EMPTY, type RiskSummary } from '@/lib/risk';
import { dateLong, dateShort, daysUntil } from '@/lib/format';
import EkoMonitoring from '@/components/uui/EkoMonitoring';
import ProtectedAreas from '@/components/uui/ProtectedAreas';
import InquiryForm from '@/components/figma/InquiryForm';
import { Badge, Button, Card, Container, FeaturedIcon, GRAD, HB1, HB2, Head, PageHero, TableCard, td, th } from '@/components/uui';
import { AlertTriangle, MessageChatSquare, ArrowRight, Clock, Download01, Edit05, File06, FileSearch02, Map01, MessageTextSquare01, SearchLg, ShieldTick, Ticket01, Waves } from '@untitledui/icons';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Zaštita okoliša' };

type Stats = { permits: number; permitsRenewal: number; documents: number; locations: number; facilities: number };
type List = { items: PostListItem[] };
const PERMIT_ST: Record<string, [string, 'success' | 'warning' | 'error' | 'gray']> = { VAZECA: ['Važeća', 'success'], U_OBNOVI: ['U obnovi', 'warning'], ISTEKLA: ['Istekla', 'error'] };

export default async function OkolisPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const qs = new URLSearchParams(); if (sp.q) qs.set('q', sp.q); if (sp.municipality) qs.set('municipality', sp.municipality);
  const [stats, permits, envPosts, calls, points, risk] = await Promise.all([
    apiSafe<Stats>('/stats', { permits: 0, permitsRenewal: 0, documents: 0, locations: 0, facilities: 0 }),
    apiSafe<Permit[]>(`/permits?${qs}`, []),
    apiSafe<List>(`/posts?category=${encodeURIComponent('Zaštita okoliša')}&limit=3`, { items: [] }),
    apiSafe<List>('/posts?type=JAVNI_POZIV&limit=3', { items: [] }),
    apiSafe<MapPoint[]>('/map', []),
    apiSafe<RiskSummary>('/risk/summary', EMPTY),
  ]);
  const openCall = calls.items.find((c) => !c.deadline || new Date(c.deadline) > new Date());

  return (
    <>
      <PageHero
        crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Zaštita okoliša' }]}
        eyebrow="Sektor za zaštitu okoliša"
        title="Zaštita okoliša i krša"
        stats={[
          { label: 'Okolišnih dozvola', value: stats.permits },
          { label: 'U postupku obnove', value: stats.permitsRenewal },
          { label: 'Lokacija na GIS karti', value: points.length },
          { label: 'Eko-alarm', value: '24/7' },
        ]}
        actions={<><Link href="/eko-rizik" className={HB2}><Waves size={20} />Eko-rizik uživo</Link><Link href="#podrucja" className={HB1}><Map01 size={20} />Istraži zaštićena područja</Link></>}
      >
        Okolišne dozvole, upravljanje otpadom, javni uvidi i praćenje rizika od požara, poplava i klizišta u slivu Neretve.
      </PageHero>

      {/* BRZI LINKOVI */}
      <section className="border-b border-[#e5e5e5] bg-white">
        <Container className="grid gap-2 py-4 sm:grid-cols-2 lg:grid-cols-4">
          {([[Ticket01, 'Javni pozivi', 'Eko-fond i sufinanciranje', '/javni-pozivi', !!openCall], [MessageChatSquare, 'Javne konsultacije', 'Primjedbe na nacrte i dozvole', '/javne-konsultacije', false], [FileSearch02, 'Registar dozvola', `${stats.permits} izdanih dozvola`, '/registri/okolisne-dozvole', false], [AlertTriangle, 'Eko-inspekcija', 'Građanski alarm i prijave', '/eko-rizik/prijava', false]] as const).map(([I, t, s, href, rip]) => (
            <Link key={t} href={href} className="group flex items-center gap-3 rounded-[12px] p-3 hover:bg-[#fafafa]"><FeaturedIcon icon={I} tone={rip ? 'success' : 'brand'} size="md" ripple={rip} /><span><b className="block text-[16px] font-semibold text-[#171717] group-hover:text-[var(--br-700)]">{t}</b><span className="text-[14px] text-[#525252]">{s}</span></span></Link>
          ))}
        </Container>
      </section>

      <EkoMonitoring risk={risk} title="Automatski eko-monitoring uživo" />

      <section id="podrucja" className="scroll-mt-28 bg-[#fafafa] py-16 md:py-24"><Container><ProtectedAreas points={points} more={false} /></Container></section>

      {/* JAVNI UVIDI + AARHUS */}
      <section id="uvidi" className="scroll-mt-28 bg-white py-16 md:py-24">
        <Container className="grid gap-8 lg:grid-cols-[1fr_440px]">
          <div>
            <Head k="Aarhuška konvencija" t="Javni uvidi, rasprave i učešće javnosti" s="Pravo javnosti na pristup informacijama, sudjelovanje u odlučivanju i pravnu zaštitu u okolišnim pitanjima." />
            <div className="mt-8 flex flex-col gap-4">
              {envPosts.items.map((p) => {
                const left = daysUntil(p.deadline);
                const open = left === null || left >= 0;
                return (
                  <Card key={p.id} className="group uui-lift p-5 md:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2"><Badge tone={open ? 'success' : 'gray'} dot>{p.type === 'JAVNI_POZIV' ? 'Javni poziv' : p.deadline && open ? 'Otvoreno za primjedbe' : 'Objava'}</Badge>{p.deadline && <span className={`flex items-center gap-1.5 text-[14px] font-semibold ${open ? 'text-[#d92d20]' : 'text-[#737373]'}`}><Clock size={16} />{open ? `Rok: još ${left} dana` : `Zaključeno ${dateLong(p.deadline)}`}</span>}</div>
                    <h3 className="mt-3 text-[18px] leading-7 font-semibold text-[#171717]"><Link href={`/vijesti/${p.slug}`} className="hover:text-[var(--br-700)]">{p.title}</Link></h3>
                    {p.excerpt && <p className="mt-2 line-clamp-2 text-[14px] text-[#525252]">{p.excerpt}</p>}
                    <div className="mt-4 flex flex-col gap-3 border-t border-[#e5e5e5] pt-4 sm:flex-row sm:items-center sm:justify-between">
                      <Link href={`/vijesti/${p.slug}${p.attachmentCount ? '#dokumenti' : ''}`} className="flex items-center gap-1.5 text-[14px] font-semibold text-[var(--br-700)]"><Download01 size={16} />{p.attachmentCount ? `Studija i prilozi (${p.attachmentCount})` : 'Tekst objave'}</Link>
                      <span className="text-[12px] text-[#737373]">Objavljeno {dateShort(p.publishedAt)}</span>
                    </div>
                  </Card>
                );
              })}
              {envPosts.items.length === 0 && <p className="text-[16px] text-[#525252]">Trenutno nema otvorenih javnih uvida.</p>}
            </div>
          </div>
          <Card className="self-start p-6">
            <h3 className="flex items-center gap-2 text-[18px] font-semibold text-[#171717]"><MessageTextSquare01 size={20} className="text-[var(--br-600)]" />Dostava komentara i primjedbi</h3>
            <p className="mt-2 text-[14px] text-[#525252]">Građani, udruženja i institucije mogu dostaviti pisana mišljenja na objavljene studije i nacrte.</p>
            <div className="mt-5"><InquiryForm /></div>
            <p className="mt-4 flex items-start gap-2 text-[12px] text-[#737373]"><ShieldTick size={16} className="shrink-0 text-[var(--gr-600)]" />Lični podaci obrađuju se u skladu sa Zakonom o zaštiti ličnih podataka.</p>
          </Card>
        </Container>
      </section>

      {/* REGISTAR DOZVOLA */}
      <section className="bg-[#fafafa] py-16 md:py-24">
        <Container>
          <Head k="Javne baze podataka" t="Službeni registri i e-usluge zaštite okoliša" s="Pretražite registrirane subjekte, izdane dozvole i preuzmite podatke za istraživanje." action={<Button href="/registri/okolisne-dozvole/izvoz?format=csv" variant="secondary" icon={Download01}>Izvoz CSV</Button>} />
          <div className="mt-8">
            <TableCard title="Okolišne dozvole" badge={<Badge tone="brand">{permits.length}</Badge>} actions={
              <form action="/zastita-okolisa" className="flex h-10 items-center gap-2 rounded-[8px] bg-white px-3 ring-1 ring-inset ring-[#d4d4d4] md:w-[300px]"><SearchLg size={18} className="text-[#a3a3a3]" /><input name="q" defaultValue={sp.q} placeholder="Subjekt, grad ili djelatnost" aria-label="Pretraga dozvola" className="min-w-0 flex-1 border-0 bg-transparent p-0 text-[14px] !shadow-none focus:outline-none focus:ring-0" /></form>
            }>
              <table className="w-full min-w-[900px]">
                <thead><tr><th className={th}>Broj dozvole</th><th className={th}>Pravni subjekt / operater</th><th className={th}>Općina</th><th className={th}>Djelatnost</th><th className={th}>Važi do</th><th className={th}>Status</th><th className={`${th} text-right`}>Rješenje</th></tr></thead>
                <tbody>
                  {permits.filter((p) => !/^test/i.test(p.operator)).slice(0, 8).map((p) => {
                    const [sl, tone] = PERMIT_ST[p.status] ?? PERMIT_ST.VAZECA;
                    return (
                      <tr key={p.id} className="hover:bg-[#fafafa]">
                        <td className={td}><Link href={`/registri/okolisne-dozvole/${p.id}`} className="font-semibold text-[var(--br-700)] hover:underline whitespace-nowrap">{p.registerNumber}</Link></td>
                        <td className={td}><span className="font-semibold text-[#171717]">{p.operator}</span>{p.isDemo && <Badge tone="warning" className="ml-2">Demo</Badge>}</td>
                        <td className={td}>{p.municipality}</td>
                        <td className={td}>{p.activity}</td>
                        <td className={`${td} whitespace-nowrap`}>{dateShort(p.validUntil)}</td>
                        <td className={td}><Badge tone={tone} dot>{sl}</Badge></td>
                        <td className={`${td} text-right`}><Link href={`/registri/okolisne-dozvole/${p.id}#dokumenti`} className="inline-flex items-center gap-1 text-[14px] font-semibold text-[var(--br-700)]"><File06 size={16} />Dosje</Link></td>
                      </tr>
                    );
                  })}
                  {permits.length === 0 && <tr><td colSpan={7} className={`${td} py-10 text-center`}>Nema dozvola za zadani pojam.</td></tr>}
                </tbody>
              </table>
            </TableCard>
            <div className="mt-4 text-right"><Link href="/registri/okolisne-dozvole" className="inline-flex items-center gap-1.5 text-[16px] font-semibold text-[var(--br-700)]">Puni registar s filterima<ArrowRight size={20} /></Link></div>
          </div>
        </Container>
      </section>

      {/* CTA */}
      {openCall && (
        <section className="bg-white py-16 md:py-24">
          <Container>
            <div className={`flex flex-col gap-8 rounded-[24px] p-6 text-white md:p-10 lg:flex-row lg:items-center lg:justify-between ${GRAD}`}>
              <div className="max-w-[720px]"><Badge tone="success">Za udruženja i privredu</Badge><p className="mt-4 text-[24px] leading-8 md:text-[30px] md:leading-[38px] font-semibold">{openCall.title}</p>{openCall.excerpt && <p className="mt-3 text-[16px] text-[var(--br-100)]">{openCall.excerpt}</p>}{openCall.deadline && <p className="mt-4 text-[14px] font-semibold text-[var(--gr-300)]">Rok: {dateLong(openCall.deadline)}</p>}</div>
              <div className="flex shrink-0 flex-col gap-3"><Link href={`/vijesti/${openCall.slug}#prijava`} className="inline-flex h-12 items-center justify-center gap-1.5 rounded-[8px] border-2 border-white/10 bg-[var(--br-600)] px-5 text-[16px] font-semibold hover:bg-[var(--br-700)]"><Edit05 size={20} />Prijavi projekt online</Link><Link href={`/vijesti/${openCall.slug}#dokumenti`} className="inline-flex h-12 items-center justify-center gap-1.5 rounded-[8px] bg-white/10 px-5 text-[16px] font-semibold ring-1 ring-inset ring-white/25 hover:bg-white/15"><Download01 size={20} />Kriteriji i upute</Link></div>
            </div>
          </Container>
        </section>
      )}
    </>
  );
}
