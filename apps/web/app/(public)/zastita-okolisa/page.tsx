import Link from 'next/link';
import { apiSafe, type Permit, type PostListItem, type MapPoint } from '@/lib/api';
import { EMPTY, type RiskSummary } from '@/lib/risk';
import { dateLong, dateShort, daysUntil } from '@/lib/format';
import EkoStrip from '@/components/home/EkoStrip';
import { BottomActs, GoldCta, NewsCard, Note, PlaceCard, ServiceCard, Stats, Sub } from '@/components/home/D';
import { KINDS } from '@/lib/reportKinds';
import { BlogTag, PageHero } from '@/components/uui';
import { AlertTriangle, ChevronRight, Database01, MessageChatSquare, Ticket01 } from '@untitledui/icons';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Zaštita okoliša' };

type Stats = { permits: number; permitsRenewal: number; documents: number; locations: number; facilities: number };
type List = { items: PostListItem[] };
const PERMIT_ST: Record<string, [string, 'success' | 'warning' | 'pink' | 'gray']> = { VAZECA: ['Važeća', 'success'], U_OBNOVI: ['U obnovi', 'warning'], ISTEKLA: ['Istekla', 'pink'] };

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

  const layer = (l: MapPoint['layer']) => points.filter((x) => x.layer === l).length;
  const AREAS = [['Park prirode', 'Blidinje i Čvrsnica', '/fig/pa-blidinje.jpg', 'Planinski plato i nekropola stećaka.', '/mapa'], ['Ramsar lokalitet', 'Hutovo blato', '/fig/tile-hutovo.jpg', 'Submediteranska močvara i stanište ptica.', '/foto-albumi/hutovo-blato'], ['Kulturni krajolik', 'Vrelo Bune, Blagaj', '/hero/blagaj-m.jpg', 'Krško vrelo i tekija pod liticom.', '/turizam-i-bastina'], ['Hidrološki spomenik', 'Kanjon Neretve', '/hero/neretva-m.jpg', 'Riječni koridor od Konjica do Čapljine.', '/mapa']];
  const shown = permits.filter((p) => !/^test/i.test(p.operator)).slice(0, 5);
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Resori' }, { label: 'Zaštita okoliša' }]}
        eyebrow="Sektor za zaštitu okoliša"
        title="Zaštita okoliša i krša"
        search={{ action: '/pretraga', placeholder: 'Pretraži dozvole i uvide' }}
        actions={<Link href="/eko-rizik">Eko-rizik uživo</Link>}
      >
        Okolišne dozvole, upravljanje otpadom, javni uvidi i praćenje rizika od požara, poplava i klizišta u slivu Neretve.
      </PageHero>

      {/* 04 · Brzi pristup (Figma 321:89038) */}
      <Sub>
        <h2 className="sr-only">Brzi pristup</h2>
        <div className="grid gap-4 lg:grid-cols-4 lg:gap-6">
          <ServiceCard icon={<Ticket01 size={22} />} tag="Natječaji" title="Javni pozivi" text="Eko-fond i sufinanciranje projekata zaštite okoliša." meta={openCall ? 'Otvoren poziv' : 'Otvoreni pozivi'} cta="Javni pozivi" href="/javni-pozivi" />
          <ServiceCard icon={<MessageChatSquare size={22} />} tag="Online" title="Javne konsultacije" text="Primjedbe na nacrte propisa i okolišne dozvole." meta="Aarhuška konvencija" cta="Konsultacije" href="/javne-konsultacije" />
          <ServiceCard icon={<Database01 size={22} />} tag="Registar" title="Registar dozvola" text={`${stats.permits} izdanih dozvola s rokovima važenja i lokacijama.`} meta={`${stats.permits} dozvola`} cta="Uvid u dozvole" href="/registri/okolisne-dozvole" />
          <ServiceCard icon={<AlertTriangle size={22} />} tag="I anonimno" title="Eko-inspekcija" text="Građanski alarm i prijave incidenata, 24/7." meta="24/7" cta="Prijavi incident" href="/eko-rizik/prijava" />
        </div>
      </Sub>

      {/* 05 · Eko-monitoring uživo */}
      <EkoStrip risk={risk} title="Automatski eko-monitoring uživo" rivers={4} intro="Kvalitet zraka (Copernicus CAMS), meteo upozorenja (Meteoalarm) i protok rijeka (GloFAS) za područje kantona." acts={[{ label: 'Karta rizika', href: '/eko-rizik', v: 'gold', arrow: true }, { label: 'Kvalitet zraka po općinama', href: '/eko-rizik', v: 'outlineDark' }]} />

      {/* 06 · Građanski eko-alarm */}
      <Sub id="eko-alarm" bg="bg-[var(--br-50)]" gap="gap-6" eyebrow="Građanski eko-alarm · Prijava 24/7" title="Uočili ste divlju deponiju, požar, zagađenje vode ili klizište?" text="Odaberite vrstu incidenta i prijavite ga direktno Ministarstvu, s lokacijom i fotografijom.">
        <div className="flex flex-wrap gap-2">
          {KINDS.map(([k, l]) => <Link key={k} href={`/eko-rizik/prijava?vrsta=${k}`} className="inline-flex h-10 items-center rounded-[6px] border border-[#d4d4d4] bg-white py-[9px] pl-3.5 pr-3 text-[14px] leading-5 font-semibold text-[#404040] hover:border-[var(--br-700)] hover:text-[var(--br-700)]">{l}</Link>)}
        </div>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
          <BottomActs acts={[{ label: 'Prijavi incident', href: '/eko-rizik/prijava', v: 'primary', arrow: true }, { label: 'Sve prijave', href: '/eko-rizik#prijave', v: 'secondary' }]} />
          <span className="max-w-full self-start lg:self-center [&>span]:whitespace-normal"><BlogTag tone="red">Hitno: 123 vatrogasci · 121 civilna zaštita · 124 hitna</BlogTag></span>
        </div>
      </Sub>

      {/* 07 · Zaštićena područja */}
      <Sub id="podrucja" bg="bg-[var(--br-25)]" eyebrow="Resor zaštite okoliša i prirode" title="Zaštićena područja i prirodni rezervati" text="Čuvarske službe, valorizacija kraških fenomena i planovi upravljanja zaštićenim krajolicima.">
        <div className="grid gap-4 lg:grid-cols-4 lg:gap-6">
          {AREAS.map(([k, t, img, d, href]) => <PlaceCard key={t} href={href} img={img} kicker={k} title={t} text={d} />)}
        </div>
      </Sub>

      {/* 08 · GIS registar */}
      <Sub gap="gap-6" mobileFull eyebrow="GIS registar zaštićenih područja · WGS-84" title="Dozvole, objekti, područja i projekti na jednoj karti" text={`OpenStreetMap · ${points.length} lokacija. Preuzimanje KML sloja – Faza 2.`} acts={[{ label: 'Otvori punu GIS kartu', href: '/mapa', v: 'primary', arrow: true }]}>
        <Stats items={([['TURIZAM', 'Turizam'], ['ZASTICENO', 'Zaštićena područja'], ['DOZVOLA', 'Okolišne dozvole'], ['PROJEKT', 'Projekti Ministarstva']] as const).map(([l, n]) => [layer(l), n] as [number, string])} />
      </Sub>

      {/* 09 · Javni uvidi */}
      <Sub id="uvidi" bg="bg-[var(--br-25)]" eyebrow="Aarhuška konvencija" title="Javni uvidi, rasprave i učešće javnosti" text="Pravo javnosti na pristup informacijama, sudjelovanje u odlučivanju i pravnu zaštitu u okolišnim pitanjima." acts={[{ label: 'Dostavi primjedbu', href: '/kontakt#upit', v: 'primary', arrow: true }, { label: 'Javne konsultacije', href: '/javne-konsultacije', v: 'secondary' }]}>
        {envPosts.items.length > 0 ? (
          <div className="grid gap-6 lg:grid-cols-3">
            {envPosts.items.map((p) => { const left = daysUntil(p.deadline); const open = p.deadline && (left === null || left >= 0); return <NewsCard key={p.id} href={`/vijesti/${p.slug}`} img={p.coverImage} tag={<BlogTag tone={open ? 'success' : 'brand'}>{p.type === 'JAVNI_POZIV' ? 'Javni poziv' : open ? 'Otvoreno za primjedbe' : 'Objava'}</BlogTag>} date={`${dateShort(p.publishedAt)}${p.isDemo ? ' · Demo' : ''}`} title={p.title} text={p.excerpt} />; })}
          </div>
        ) : <Note>Trenutno nema otvorenih javnih uvida.</Note>}
      </Sub>

      {/* 10 · Registri (tamno) */}
      <Sub bg="bg-[var(--br-900)]" dark gap="gap-6" eyebrow="Javne baze podataka" title="Službeni registri i e-usluge zaštite okoliša" text="Pretražite registrirane subjekte, izdane dozvole i preuzmite podatke za istraživanje." acts={[{ label: 'Puni registar s filterima', href: '/registri/okolisne-dozvole', v: 'gold', arrow: true }, { label: 'Izvoz CSV', href: '/registri/okolisne-dozvole/izvoz?format=csv', v: 'outlineDark' }]}>
        <div className="overflow-hidden rounded-[20px] bg-white px-4 lg:px-0">
          <div className="hidden grid-cols-[596px_minmax(0,1fr)_120px_120px_20px] gap-6 border-b border-[#d4d4d4] bg-[var(--br-25)] px-6 py-3 text-[11px] leading-[14px] font-semibold uppercase tracking-[0.06em] text-[#6b6b6b] lg:grid"><span>Pravni subjekt / operater</span><span>Općina · Djelatnost</span><span>Važi do</span><span>Status</span><span /></div>
          <ul>
            {shown.map((p) => { const [sl, tone] = PERMIT_ST[p.status] ?? PERMIT_ST.VAZECA; return (
              <li key={p.id} className="border-b border-[#d4d4d4] last:border-0"><Link href={`/registri/okolisne-dozvole/${p.id}`} className="group flex flex-col gap-1.5 py-4 lg:grid lg:grid-cols-[596px_minmax(0,1fr)_120px_120px_20px] lg:items-center lg:gap-6 lg:px-6 lg:py-[18px] lg:hover:bg-[var(--br-25)]">
                <span className="lg:hidden"><BlogTag tone={tone}>{sl}</BlogTag></span>
                <span className="flex flex-col gap-0.5"><b className="text-[16px] leading-6 font-semibold text-[#171717]">{p.operator}</b><span className="text-[14px] leading-5 text-[#525252]">{p.registerNumber}</span></span>
                <span className="flex gap-3 text-[14px] leading-5 text-[#404040] lg:contents"><span>{p.municipality} · {p.activity}</span><span>{dateShort(p.validUntil)}</span></span>
                <span className="hidden lg:block"><BlogTag tone={tone}>{sl}</BlogTag></span>
                <ChevronRight size={20} className="hidden text-[#a3a3a3] group-hover:text-[var(--br-700)] lg:block" />
              </Link></li>
            ); })}
            {shown.length === 0 && <li className="px-6 py-10 text-center text-[15px] text-[#525252]">Nema dozvola za zadani pojam.</li>}
          </ul>
        </div>
      </Sub>

      {/* 11 · Za udruženja i privredu (D / CTA) */}
      {openCall && <GoldCta eyebrow="Za udruženja i privredu" title={openCall.title} text={`${openCall.deadline ? `Rok: ${dateLong(openCall.deadline)} ` : ''}Prijava i dokumentacija za javne pozive Ministarstva.`} acts={[{ label: 'Prijavi projekt online', href: `/vijesti/${openCall.slug}#prijava`, v: 'primary', arrow: true }, { label: 'Kriteriji i upute', href: `/vijesti/${openCall.slug}#dokumenti`, v: 'secondary' }]} />}
    </>
  );
}
