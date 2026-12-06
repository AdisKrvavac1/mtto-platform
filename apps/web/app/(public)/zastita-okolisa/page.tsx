import Link from 'next/link';
import { apiSafe, type Permit, type PostListItem, type MapPoint } from '@/lib/api';
import { EMPTY, type RiskSummary } from '@/lib/risk';
import { dateLong, dateShort, daysUntil } from '@/lib/format';
import EkoStrip from '@/components/home/EkoStrip';
import { Arrow, DHead, InfoNote, LinkCard, cx, dbtn, dwrap } from '@/components/home/D';
import { KINDS } from '@/lib/reportKinds';
import { BlogCard, BlogTag, PageHero } from '@/components/uui';
import { AlertTriangle, ChevronRight, Clock, Database01, MessageChatSquare, Ticket01 } from '@untitledui/icons';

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

      {/* BRZE VEZE (Figma 321:89038) */}
      <section className="bg-white py-12 md:py-16">
        <div className={cx(dwrap, 'grid gap-5 sm:grid-cols-2 lg:grid-cols-4')}>
          <LinkCard icon={<Ticket01 size={20} />} tag="Natječaji" title="Javni pozivi" text="Eko-fond i sufinanciranje projekata zaštite okoliša." meta={<><Clock size={16} />{openCall ? 'Otvoren poziv' : 'Otvoreni pozivi'}</>} cta="Javni pozivi" href="/javni-pozivi" />
          <LinkCard icon={<MessageChatSquare size={20} />} tag="Online" title="Javne konsultacije" text="Primjedbe na nacrte propisa i okolišne dozvole." meta="Aarhuška konvencija" cta="Konsultacije" href="/javne-konsultacije" />
          <LinkCard icon={<Database01 size={20} />} tag="Registar" title="Registar dozvola" text={`${stats.permits} izdanih dozvola s rokovima važenja i lokacijama.`} meta={<><Clock size={16} />{stats.permits} dozvola</>} cta="Uvid u dozvole" href="/registri/okolisne-dozvole" />
          <LinkCard icon={<AlertTriangle size={20} />} tag="I anonimno" title="Eko-inspekcija" text="Građanski alarm i prijave incidenata, 24/7." meta={<><Clock size={16} />24/7</>} cta="Prijavi incident" href="/eko-rizik/prijava" />
        </div>
      </section>

      <EkoStrip risk={risk} title="Automatski eko-monitoring uživo" rivers={4} intro="Kvalitet zraka (Copernicus CAMS), meteo upozorenja (Meteoalarm) i protok rijeka (GloFAS) za područje kantona." actions={<><Link href="/eko-rizik" className={cx(dbtn.sm, dbtn.gold)}>Karta rizika<Arrow /></Link><Link href="/eko-rizik" className={cx(dbtn.sm, dbtn.darkOutline)}>Kvalitet zraka po općinama</Link></>} />

      {/* EKO-ALARM */}
      <section id="eko-alarm" className="scroll-mt-24 bg-[var(--br-50)] py-16 md:py-20">
        <div className={dwrap}>
          <DHead eyebrow="Građanski eko-alarm · Prijava 24/7" title="Uočili ste divlju deponiju, požar, zagađenje vode ili klizište?" text="Odaberite vrstu incidenta i prijavite ga direktno Ministarstvu, s lokacijom i fotografijom." />
          <div className="mt-8 flex flex-wrap gap-2">
            {KINDS.map(([k, l]) => <Link key={k} href={`/eko-rizik/prijava?vrsta=${k}`} className="inline-flex h-9 items-center rounded-[6px] border border-[#d4d4d4] bg-white px-3.5 text-[14px] font-semibold text-[#404040] hover:border-[var(--br-700)] hover:text-[var(--br-700)]">{l}</Link>)}
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3"><Link href="/eko-rizik/prijava" className={cx(dbtn.sm, dbtn.primary)}>Prijavi incident<Arrow /></Link><Link href="/eko-rizik#prijave" className={cx(dbtn.sm, dbtn.secondary)}>Sve prijave</Link><span className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#fef3f2] px-2 py-0.5 text-[11px] leading-4 font-semibold uppercase tracking-[0.06em] text-[#b42318] ring-1 ring-inset ring-[#fecdca]"><span aria-hidden className="size-1.5 bg-current" />Hitno: 123 vatrogasci · 121 civilna zaštita · 124 hitna</span></div>
        </div>
      </section>

      {/* ZAŠTIĆENA PODRUČJA */}
      <section id="podrucja" className="scroll-mt-24 bg-[var(--br-25)] py-16 md:py-20">
        <div className={dwrap}>
          <DHead eyebrow="Resor zaštite okoliša i prirode" title="Zaštićena područja i prirodni rezervati" text="Čuvarske službe, valorizacija kraških fenomena i planovi upravljanja zaštićenim krajolicima." />
          <div className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {AREAS.map(([k, t, img, d, href]) => (
              <Link key={t} href={href} className="group flex flex-col gap-2">
                <span className="block aspect-square overflow-hidden rounded-[12px] border border-[var(--br-100)] bg-[var(--br-50)]"><img src={img} alt="" className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" /></span>
                <span className="mt-2 text-[12px] font-semibold text-[var(--br-600)]">{k}</span>
                <span className="text-[18px] leading-7 font-semibold text-[#171717] group-hover:text-[var(--br-700)]">{t}</span>
                <span className="text-[14px] text-[#525252]">{d}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* GIS */}
      <section className="bg-white py-16 md:py-20">
        <div className={dwrap}>
          <DHead eyebrow="GIS registar zaštićenih područja · WGS-84" title="Dozvole, objekti, područja i projekti na jednoj karti" text={`OpenStreetMap · ${points.length} lokacija. Preuzimanje KML sloja – Faza 2.`} actions={<Link href="/mapa" className={cx(dbtn.md, dbtn.primary)}>Otvori punu GIS kartu<Arrow /></Link>} />
          <dl className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {([['TURIZAM', 'Turizam'], ['ZASTICENO', 'Zaštićena područja'], ['DOZVOLA', 'Okolišne dozvole'], ['PROJEKT', 'Projekti Ministarstva']] as const).map(([l, n]) => <div key={l} className="flex flex-col-reverse rounded-[12px] border border-[#e5e5e5] bg-white px-5 py-4"><dt className="text-[13px] text-[#525252]">{n}</dt><dd className="text-[30px] leading-[38px] font-semibold text-[#171717]">{layer(l)}</dd></div>)}
          </dl>
        </div>
      </section>

      {/* JAVNI UVIDI */}
      <section id="uvidi" className="scroll-mt-24 bg-[var(--br-25)] py-16 md:py-20">
        <div className={dwrap}>
          <DHead eyebrow="Aarhuška konvencija" title="Javni uvidi, rasprave i učešće javnosti" text="Pravo javnosti na pristup informacijama, sudjelovanje u odlučivanju i pravnu zaštitu u okolišnim pitanjima." actions={<><Link href="/kontakt#upit" className={cx(dbtn.sm, dbtn.primary)}>Dostavi primjedbu<Arrow /></Link><Link href="/javne-konsultacije" className={cx(dbtn.sm, dbtn.secondary)}>Javne konsultacije</Link></>} />
          {envPosts.items.length > 0 ? (
            <div className="mt-10 grid gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
              {envPosts.items.map((p) => { const left = daysUntil(p.deadline); const open = p.deadline && (left === null || left >= 0); return <BlogCard key={p.id} p={p} tags={<><BlogTag tone={open ? 'success' : 'brand'}>{p.type === 'JAVNI_POZIV' ? 'Javni poziv' : open ? 'Otvoreno za primjedbe' : 'Objava'}</BlogTag>{p.isDemo && <BlogTag tone="warning">Demo</BlogTag>}</>} />; })}
            </div>
          ) : <InfoNote className="mt-8">Trenutno nema otvorenih javnih uvida.</InfoNote>}
        </div>
      </section>

      {/* REGISTAR DOZVOLA (tamno) */}
      <section className="bg-[var(--br-900)] py-16 md:py-20">
        <div className={dwrap}>
          <DHead dark eyebrow="Javne baze podataka" title="Službeni registri i e-usluge zaštite okoliša" text="Pretražite registrirane subjekte, izdane dozvole i preuzmite podatke za istraživanje." actions={<><Link href="/registri/okolisne-dozvole" className={cx(dbtn.sm, dbtn.gold)}>Puni registar s filterima<Arrow /></Link><a href="/registri/okolisne-dozvole/izvoz?format=csv" className={cx(dbtn.sm, dbtn.darkOutline)}>Izvoz CSV</a></>} />
          <div className="mt-8 overflow-hidden rounded-[16px] bg-white">
            <div className="hidden grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_120px_120px_24px] gap-4 border-b border-[#e5e5e5] bg-[var(--br-25)] px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#737373] md:grid"><span>Pravni subjekt / operater</span><span>Općina · Djelatnost</span><span>Važi do</span><span>Status</span><span /></div>
            <ul className="divide-y divide-[#e5e5e5]">
              {shown.map((p) => { const [sl, tone] = PERMIT_ST[p.status] ?? PERMIT_ST.VAZECA; return (
                <li key={p.id}><Link href={`/registri/okolisne-dozvole/${p.id}`} className="group grid gap-1 px-6 py-4 hover:bg-[var(--br-25)] md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_120px_120px_24px] md:items-center md:gap-4">
                  <span><b className="block text-[15px] font-semibold text-[#171717]">{p.operator}</b><span className="text-[13px] text-[#737373]">{p.registerNumber}</span></span>
                  <span className="text-[14px] text-[#525252]">{p.municipality} · {p.activity}</span>
                  <span className="text-[14px] text-[#404040]">{dateShort(p.validUntil)}</span>
                  <span><BlogTag tone={tone}>{sl}</BlogTag></span>
                  <ChevronRight size={18} className="hidden text-[#a3a3a3] group-hover:text-[var(--br-700)] md:block" />
                </Link></li>
              ); })}
              {shown.length === 0 && <li className="px-6 py-10 text-center text-[15px] text-[#525252]">Nema dozvola za zadani pojam.</li>}
            </ul>
          </div>
        </div>
      </section>

      {/* CTA POZIV */}
      {openCall && (
        <section className="bg-[var(--mtto-institution-herzeg-gold)] py-14 md:py-16">
          <div className={cx(dwrap, 'flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between')}>
            <div className="max-w-[640px]"><p className="text-[13px] font-semibold text-[var(--br-800)]">Za udruženja i privredu</p><h2 className="mt-2 text-[26px] leading-[34px] font-semibold tracking-[-0.02em] text-[var(--br-900)] md:text-[32px] md:leading-10">{openCall.title}</h2><p className="mt-3 text-[16px] text-[var(--br-900)]">{openCall.deadline ? `Rok: ${dateLong(openCall.deadline)}. ` : ''}Prijava i dokumentacija za javne pozive Ministarstva.</p></div>
            <div className="flex flex-wrap gap-3"><Link href={`/vijesti/${openCall.slug}#prijava`} className={cx(dbtn.md, dbtn.primary)}>Prijavi projekt online<Arrow /></Link><Link href={`/vijesti/${openCall.slug}#dokumenti`} className={cx(dbtn.md, 'bg-white text-[var(--br-700)] hover:bg-[var(--br-25)]')}>Kriteriji i upute</Link></div>
          </div>
        </section>
      )}
    </>
  );
}
