/* Naslovna po Figmi (12/2026: sektori u redu, registri iza vijesti, svijetli CTA; sadržaj i redoslijed sekcija uređuje se u CMS-u: Izgled portala) „MTTO dizajn sistem“ (Početna, desktop 1440 i mobilni 390, 2026-11). Elementi su Untitled UI iz Foundations. */
import Link from 'next/link';
import { apiSafe, type MapPoint, type PostListItem } from '@/lib/api';
import { EMPTY, type RiskSummary } from '@/lib/risk';
import { POST_TYPE, dateShort } from '@/lib/format';
import MapSection from '@/components/site/MapSection';
import { CategoryBadge, FileTypeIcon } from '@/components/uui';
import EkoLive, { type AirStation } from '@/components/home/EkoLive';
import AreasCarousel from '@/components/home/AreasCarousel';
import HeroSlider from '@/components/home/HeroSlider';
import { getBlock } from '@/lib/siteBlocks.server';
import { sectionsOf, type HomeBlock, type SectionId } from '@/lib/siteBlocks';
import { iconOf } from '@/lib/siteIcons';
import { Pill, type PillTone } from '@/components/home/ui';
import { CYAN, DHead, EkoCard, GOLD, StatusBanner, cx, dbtn, dwrap, Arrow } from '@/components/home/D';
import { aqiClass } from '@/lib/risk';
import { AlertTriangle, ArrowRight, ArrowUpRight, Clock, Mail01, MarkerPin02, Phone01, SearchLg, Waves, Wind01 } from '@untitledui/icons';
import { filterByFeatures, linkAllowed } from '@/lib/features';
import { getFeatures } from '@/lib/features.server';

export const dynamic = 'force-dynamic';

type Stats = { posts: number; calls: number; documents: number; permits: number; permitsRenewal: number; facilities: number; locations: number };
type AirOverview = { points: (AirStation & { lat: number; lng: number })[] };
type Call = { href: string; kind: string; tone: PillTone; title: string; text: string; deadline: string | null; file: { name: string; meta: string; ext: string } | null; demo: boolean };

const sarajevoToday = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Sarajevo' });

/** Untitled „Blog post card“ (slika 3:2, tekst ispod). */
function PostCard({ p, big }: { p: PostListItem; big?: boolean }) {
  return (
    <Link href={`/vijesti/${p.slug}`} className="group flex flex-col overflow-hidden rounded-[16px] bg-white ring-1 ring-inset ring-black/10">
      <span className="block aspect-[3/2] overflow-hidden border-b border-black/10 bg-[#f5f5f5]">
        {p.coverImage ? <img src={p.coverImage} alt="" className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" /> : <span className="flex size-full items-center justify-center bg-gradient-to-br from-[var(--br-50)] to-[var(--br-100)]"><img src="/mtto-logo.svg" alt="" className="h-14 opacity-60" /></span>}
      </span>
      <span className="flex flex-1 flex-col gap-6 p-6">
        <span className="flex flex-col gap-2">
          <span className="text-[14px] leading-5 font-semibold text-[var(--br-700)]">{POST_TYPE[p.type] ?? 'Vijest'} • {dateShort(p.publishedAt)}</span>
          <span className="flex flex-col gap-1">
            <span className="flex items-start justify-between gap-4">
              <span className={cx('text-[18px] leading-7 font-semibold text-[#171717]', !big && 'line-clamp-2')}>{p.title}</span>
              <ArrowUpRight size={20} className="mt-1 shrink-0 text-[#a3a3a3] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--br-600)]" />
            </span>
            {p.excerpt && <span className={cx('text-[16px] leading-6 text-[#525252]', big ? 'line-clamp-2' : 'line-clamp-3')}>{p.excerpt}</span>}
          </span>
        </span>
        <span className="mt-auto flex flex-wrap gap-2">
          {p.category && <CategoryBadge name={p.category} size="md" />}
          {p.isDemo && <Pill tone="yellow">Demo</Pill>}
        </span>
      </span>
    </Link>
  );
}

function CallItem({ c }: { c: Call }) {
  return (
    <li className="border-b border-[#e5e5e5]">
      <Link href={c.href} className="group flex flex-col gap-5 p-6 transition-colors hover:bg-[#fafafa]">
        <span className="flex flex-col gap-2">
          <span className="flex flex-wrap gap-2"><Pill tone={c.tone} dot>{c.kind}</Pill>{c.deadline && <Pill tone="yellow" dot>Rok {c.deadline}</Pill>}{c.demo && <Pill tone="gray">Demo</Pill>}</span>
          <span className="flex flex-col gap-1">
            <span className="flex items-start justify-between gap-4"><span className="text-[16px] leading-6 font-semibold text-[#171717] group-hover:text-[var(--br-700)]">{c.title}</span><ArrowUpRight size={20} className="mt-1 shrink-0 text-[#a3a3a3]" /></span>
            {c.text && <span className="line-clamp-3 text-[16px] leading-6 text-[#525252]">{c.text}</span>}
          </span>
        </span>
        {c.file && (
          <span className="flex items-center gap-3">
            <FileTypeIcon ext={c.file.ext} />
            <span className="min-w-0"><span className="block truncate text-[14px] leading-5 font-medium text-[#404040]">{c.file.name}</span><span className="block text-[14px] leading-5 text-[#525252]">{c.file.meta}</span></span>
          </span>
        )}
      </Link>
    </li>
  );
}

export default async function Home() {
  const [homeRaw, news, callsRes, stats, points, risk, air, features] = await Promise.all([
    getBlock('home'),
    apiSafe<{ items: PostListItem[] }>('/posts?limit=12&pinned=1', { items: [] }),
    apiSafe<{ items: PostListItem[] }>('/posts?type=JAVNI_POZIV&limit=3', { items: [] }),
    apiSafe<Stats>('/stats', { posts: 0, calls: 0, documents: 0, permits: 0, permitsRenewal: 0, facilities: 0, locations: 0 }),
    apiSafe<MapPoint[]>('/map', []),
    apiSafe<RiskSummary>('/risk/summary', EMPTY),
    apiSafe<AirOverview>('/air', { points: [] }),
    getFeatures(),
  ]);
  // katalog modula (ADR 0037): bez kartica, linkova i sekcija isključenih modula institucije
  const home = filterByFeatures(homeRaw, features);
  const SECTION_FEATURE: Partial<Record<SectionId, string>> = { eko: 'okolis', areas: 'okolis', gis: 'registri', registers: 'registri' };
  const sectionOn = (id: SectionId) => !features || !SECTION_FEATURE[id] || features.includes(SECTION_FEATURE[id]!);
  const posts = news.items.filter((p) => p.type !== 'JAVNI_POZIV' && !/^test/i.test(p.title));
  const featured = posts.find((p) => p.coverImage) ?? posts[0];
  const rest = posts.filter((p) => p !== featured).slice(0, 4);
  const realCall = callsRes.items[0];
  const calls: Call[] = [
    ...callsRes.items.slice(0, 1).map((c) => ({
      href: `/vijesti/${c.slug}`, kind: 'Otvoreni poziv', tone: 'green' as const, title: c.title, text: c.excerpt ?? '', deadline: c.deadline ? dateShort(c.deadline) : null, demo: false,
      file: c.attachmentCount ? { name: 'Dokumentacija poziva', meta: `${c.attachmentCount} ${c.attachmentCount === 1 ? 'dokument' : c.attachmentCount < 5 ? 'dokumenta' : 'dokumenata'}`, ext: 'PDF' } : null,
    })),
    ...(home.news.showDemoCalls ? [
      { href: '/javni-pozivi', kind: 'Otvoreni poziv', tone: 'green', title: 'Izrada stručne podloge za zaštitu područja Plato Rujišta – Bijela', text: 'Studija izvodljivosti valorizacije endemskog bora munike i krškog staništa.', deadline: '15. 12. 2026.', demo: true, file: { name: 'Projektni zadatak.pdf', meta: '2,4 MB', ext: 'PDF' } },
      { href: '/zastita-okolisa', kind: 'Javna rasprava', tone: 'purple', title: 'Proglašenje zaštićenog staništa Vrtaljica, Konjic', text: 'Uvid u nacrt rješenja i elaborat o zaštiti rijetke flore i dolomitnih tala.', deadline: '10. 12. 2026.', demo: true, file: { name: 'Nacrt rješenja.pdf', meta: '1,8 MB', ext: 'PDF' } },
    ] as Call[] : []),
  ].filter((c) => linkAllowed(c.href, features)).slice(0, 3);

  const today = risk.today || sarajevoToday();
  const stations = ['mostar', 'capljina', 'konjic', 'neum'].map((k) => air.points.find((p) => p.key === k)).filter((p): p is AirOverview['points'][number] => !!p).map((p) => ({ key: p.key, name: p.name, days: p.days }));
  const rivers = ['konjic', 'mostar', 'buna'].map((k) => risk.rivers.items.find((r) => r.key === k)).filter((r): r is NonNullable<typeof r> => !!r);
  const fill = (t: string) => t.replace(/\{objekti\}/g, String(stats.facilities)).replace(/\{dozvole\}/g, String(stats.permits)).replace(/\{lokacije\}/g, String(stats.locations));

  const mostarAir = risk.air?.items.find((x) => x.key === 'mostar') ?? null;
  const aqi = mostarAir?.aqi ?? null;
  const aqiL = aqiClass(aqi);
  const mostarAirDays = air.points.find((p) => p.key === 'mostar')?.days ?? [];
  const neretva = risk.rivers.items.find((r) => r.key === 'mostar') ?? risk.rivers.items[0];
  const nToday = neretva ? neretva.discharge[neretva.todayIndex] : null;
  const warnToday = risk.warnings.items.filter((w) => w.onset.slice(0, 10) <= today && w.expires.slice(0, 10) >= today);
  const warnBars = Array.from({ length: 14 }, (_, i) => { const d = new Date(Date.parse(today) + (i - 6) * 864e5).toISOString().slice(0, 10); return risk.warnings.items.filter((w) => w.onset.slice(0, 10) <= d && w.expires.slice(0, 10) >= d).length; });
  const dayLabel = (d: string) => { const [, m, x] = d.split('-'); return `${Number(x)}.${Number(m)}.`; };
  const tagOf = (p: PostListItem) => (p.type === 'JAVNI_POZIV' ? 'Javni poziv' : POST_TYPE[p.type] ?? 'Vijest');
  const photo = (src: string | null | undefined, alt: string, cls = '') => src ? <img src={src} alt={alt} className={cx('size-full object-cover', cls)} /> : <span className="flex size-full items-center justify-center bg-[var(--br-50)] text-[12px] text-[var(--br-400)]"><img src="/portal/izohipse.svg" alt="" className="size-full object-cover opacity-40" /></span>;

  const R: Record<SectionId, (h: HomeBlock) => React.ReactNode> = {
    // 03 · Hero (Figma 241:64812): navy 700, tekstura izohipsi, triptih fotografija i pretraga preko njih
    hero: ({ hero: h }) => {
      const slides = h.slides.filter((x) => x.src).slice(0, 3);
      const card = (x: { src: string; alt?: string } | undefined, cls: string) => (
        <div className={cx('relative overflow-hidden rounded-[24px] bg-[var(--br-600)]', cls)}>
          {x?.src && <img src={x.src} alt={x.alt ?? ''} className="absolute inset-0 size-full object-cover" />}
          <span aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(2,13,26,0)_0%,rgba(2,13,26,0.65)_100%)]" />
          {x?.alt && <span className="absolute left-5 top-5 flex items-center gap-2 rounded-[6px] bg-[var(--br-900)] py-1.5 pl-3 pr-3.5 text-[12px] leading-[18px] font-semibold text-white"><span className="size-1.5 rounded-full" style={{ background: CYAN }} />{x.alt}</span>}
        </div>
      );
      return (
        <section key="hero" className="relative isolate overflow-hidden bg-[var(--br-700)]">
          <img src="/portal/izohipse.svg" alt="" aria-hidden className="pointer-events-none absolute -top-[140px] left-[120px] -z-10 h-[1176px] w-[1440px] max-w-none" />
          <div className={cx(dwrap, 'flex flex-col gap-12 py-14 md:gap-16 md:py-24')}>
            <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
              <div className="flex flex-col gap-7">
                {(h.badgeText || h.badge) && <Link href={h.badgeHref || '/'} className="flex items-center gap-2.5 text-[14px] leading-5 font-semibold tracking-[0.04em] text-[var(--br-200)] hover:text-white"><span className="h-0.5 w-7" style={{ background: GOLD }} />{h.badgeText || h.badge}</Link>}
                <h1 className="max-w-[800px] text-[44px] leading-[0.98] font-semibold tracking-[-0.035em] text-white md:text-[64px] xl:text-[84px]">{h.title}{h.titleAccent && <> <span className="font-normal" style={{ color: CYAN }}>{h.titleAccent}</span></>}</h1>
              </div>
              <div className="flex flex-col gap-7 pb-2.5 lg:w-[380px] lg:shrink-0">
                {h.text && <p className="text-[18px] leading-7 text-[var(--br-200)]">{h.text}</p>}
                <div className="flex flex-col items-start gap-3">
                  {h.primaryLabel && <Link href={h.primaryHref || '/'} className={cx(dbtn.lg, dbtn.gold)}>{h.primaryLabel}<ArrowRight size={20} /></Link>}
                  {h.secondaryLabel && <Link href={h.secondaryHref || '/'} className={cx(dbtn.lg, 'border border-[var(--br-300)] bg-[var(--br-700)] text-white hover:bg-[var(--br-600)]')}>{h.secondaryLabel}</Link>}
                </div>
              </div>
            </div>
            <div className="flex flex-col items-center">
              <div className="grid w-full gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,488px)] md:-mb-[52px]">
                {card(slides[0], 'h-[300px] md:h-[520px]')}
                <div className="hidden flex-col gap-4 md:flex">{card(slides[1], 'h-[252px]')}{card(slides[2], 'h-[252px]')}</div>
              </div>
              <form action="/pretraga" role="search" className="relative z-10 mt-4 flex w-full max-w-[1040px] flex-wrap items-center gap-3 rounded-[12px] bg-white py-3 pl-6 pr-3 shadow-[0_20px_24px_-4px_rgba(10,13,18,0.08),0_8px_8px_-4px_rgba(10,13,18,0.03)] md:mt-0 md:flex-nowrap md:gap-4">
                <SearchLg size={22} className="shrink-0 text-[#737373]" aria-hidden />
                <label className="sr-only" htmlFor="hero-q">Pretraga portala</label>
                <input id="hero-q" name="q" placeholder="Pretražite usluge, obrasce, registre i dokumente…" className="min-w-0 flex-1 border-0 bg-transparent py-2 text-[16px] leading-7 text-[#171717] placeholder:text-[#737373] focus:outline-none focus:ring-0 md:text-[18px]" />
                <span className="hidden gap-2 lg:flex">{[['e-Usluge', '/e-usluge'], ['Javni pozivi', '/javni-pozivi'], ['Okolišne dozvole', '/registri/okolisne-dozvole']].filter(([, x]) => linkAllowed(x, features)).map(([l, x]) => <Link key={x} href={x} className="rounded-[6px] bg-[var(--br-50)] px-3 py-1.5 text-[14px] leading-5 font-medium text-[var(--br-700)] hover:bg-[var(--br-100)]">{l}</Link>)}</span>
                <button className={cx(dbtn.lg, dbtn.primary, 'max-md:h-11 max-md:w-full')}>Traži</button>
              </form>
            </div>
          </div>
        </section>
      );
    },

    // stara traka destinacija: u novom dizajnu pretraga preko hero fotografija zauzima to mjesto
    destinations: () => null,

    // 05 · Sektori (Figma 241:64882)
    sectors: ({ sectors: s }) => (
      <section key="sectors" className="bg-white py-14 md:py-24">
        <div className={cx(dwrap, 'flex flex-col gap-10 md:gap-12')}>
          <DHead eyebrow={s.eyebrow || 'Resori ministarstva'} title={s.title} text={s.text} actions={<Link href="/o-nama" className={cx(dbtn.md, dbtn.secondary)}>Organizacija ministarstva</Link>} />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {s.items.map((x) => {
              const I = iconOf(x.icon);
              return (
                <Link key={x.title} href={x.href || '/'} className="group flex flex-col overflow-hidden rounded-[16px] border border-[#e5e5e5] bg-white transition-shadow hover:shadow-[0_12px_16px_-4px_rgba(10,13,18,0.08)]">
                  <span className="relative block h-[164px] overflow-hidden bg-[var(--br-50)] transition-colors group-hover:bg-[var(--br-100)]"><img src="/portal/izohipse.svg" alt="" aria-hidden className="absolute inset-0 size-full object-cover opacity-30" /></span>
                  <span className="relative flex flex-1 flex-col gap-2 px-5 pb-5 pt-9">
                    <span className="absolute -top-6 left-5 flex size-11 items-center justify-center rounded-[10px] border border-[#e5e5e5] bg-white text-[var(--br-700)] transition-colors group-hover:border-transparent group-hover:bg-[var(--mtto-institution-herzeg-gold)]"><I size={20} /></span>
                    <span className="text-[18px] leading-7 font-semibold text-[#171717] group-hover:text-[var(--br-700)]">{x.title}</span>
                    <span className="line-clamp-3 text-[14px] leading-5 text-[#525252]">{x.text}</span>
                    <span className="mt-auto inline-flex items-center gap-1 pt-3 text-[14px] leading-5 font-semibold text-[var(--br-700)]">{s.cta || 'Nadležnosti'}<ArrowUpRight size={16} /></span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    ),

    // 06 · Vijesti (Figma 241:64896)
    news: ({ news: n }) => {
      const three = rest.slice(0, 3);
      return (
        <section key="news" className="bg-[var(--br-25)] py-14 md:py-24">
          <div className={cx(dwrap, 'flex flex-col gap-10 md:gap-12')}>
            <DHead eyebrow={n.eyebrow} title={n.title} text={n.text} actions={<><Link href="/obavijesti" className={cx(dbtn.md, dbtn.secondary)}>Pretplata na e-bilten</Link><Link href={n.moreHref || '/vijesti'} className={cx(dbtn.md, dbtn.primary)}>{n.moreLabel || 'Sve vijesti'}<Arrow /></Link></>} />
            {featured && (
              <Link href={`/vijesti/${featured.slug}`} className="group grid items-center gap-8 md:grid-cols-2 md:gap-10">
                <span className="block aspect-[16/10] overflow-hidden rounded-[16px] border border-[var(--br-100)] bg-[var(--br-50)]">{photo(featured.coverImage, '', 'transition-transform duration-700 group-hover:scale-[1.03]')}</span>
                <span className="flex flex-col gap-4">
                  <span className="flex items-center gap-2 text-[12px] leading-[18px]"><span className="rounded-[4px] bg-[var(--br-700)] px-2 py-0.5 font-semibold text-white">{tagOf(featured)}</span><span className="text-[#737373]">{dateShort(featured.publishedAt)}</span></span>
                  <span className="text-[22px] leading-8 font-semibold text-[#171717] group-hover:text-[var(--br-700)] md:text-[24px]">{featured.title}</span>
                  {featured.excerpt && <span className="line-clamp-3 text-[16px] leading-6 text-[#525252]">{featured.excerpt}</span>}
                  <span className="inline-flex items-center gap-1 text-[14px] leading-5 font-semibold text-[var(--br-700)]">Pročitaj objavu<ArrowUpRight size={16} /></span>
                </span>
              </Link>
            )}
            {three.length > 0 && (
              <div className="grid gap-8 border-t border-[var(--br-100)] pt-10 md:grid-cols-3">
                {three.map((p) => (
                  <Link key={p.id} href={`/vijesti/${p.slug}`} className="group flex flex-col gap-3">
                    <span className="relative block aspect-[16/8] overflow-hidden rounded-[12px] border border-[var(--br-100)] bg-[var(--br-50)]">{photo(p.coverImage, '', 'transition-transform duration-700 group-hover:scale-[1.03]')}
                      <span className="absolute bottom-3 left-3 hidden items-center gap-1 rounded-[6px] px-2.5 py-1 text-[12px] font-semibold text-[var(--br-900)] group-hover:inline-flex" style={{ background: GOLD }}>Pročitaj<ArrowUpRight size={14} /></span></span>
                    <span className="flex items-center gap-2 text-[11px] leading-4"><span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-[0.08em] text-[var(--br-700)]"><span className="size-1.5 bg-[var(--br-700)]" />{tagOf(p)}</span><span className="text-[#737373]">{dateShort(p.publishedAt)}</span>{p.isDemo && <span className="text-[#b54708]">Demo</span>}</span>
                    <span className="line-clamp-2 text-[16px] leading-6 font-semibold text-[#171717] group-hover:text-[var(--br-700)]">{p.title}</span>
                    {p.excerpt && <span className="line-clamp-2 text-[14px] leading-5 text-[#525252]">{p.excerpt}</span>}
                  </Link>
                ))}
              </div>
            )}
            {posts.length === 0 && <p className="text-[16px] text-[#525252]">Još nema objavljenih vijesti.</p>}
          </div>
        </section>
      );
    },

    // 08 · Okoliš uživo (Figma 241:64943) + žuti banner Status predmeta
    eko: ({ eko: e }) => (
      <div key="eko">
        <section className="bg-[var(--br-100)] py-14 md:py-24">
          <div className={cx(dwrap, 'flex flex-col gap-10')}>
            <DHead eyebrow={e.eyebrow} title={e.title} text={e.text} actions={<><Link href="/zastita-okolisa/kvalitet-zraka" className={cx(dbtn.md, dbtn.secondary)}>Metodologija i izvori</Link><Link href="/eko-rizik" className={cx(dbtn.md, dbtn.primary)}>Otvori kartu okoliša<Arrow /></Link></>} />
            <div className="grid gap-4 md:grid-cols-3">
              <EkoCard href="/zastita-okolisa/kvalitet-zraka" icon={<Wind01 size={18} />} title="Zrak · Mostar" when={mostarAir?.time ? `Danas, ${new Date(mostarAir.time).toLocaleTimeString('bs-BA', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Sarajevo' })}` : 'Danas'}
                label="Europski indeks kvalitete zraka" value={aqi ?? '–'} unit="EAQI" pill={aqiL.label} pillTone={aqiL.tone === 'success' ? 'ok' : aqiL.tone === 'warning' ? 'warn' : aqiL.tone === 'error' ? 'err' : 'gray'}
                bars={mostarAirDays.slice(-14).map((d) => d.pm10Mean)} labels={mostarAirDays.length ? [dayLabel(mostarAirDays.slice(-14)[0].date), 'PM10 po danima', 'danas'] : ['', '', '']} source="Izvor: Copernicus CAMS · procjena modela, ne mjerna stanica" />
              <EkoCard href="/eko-rizik" icon={<Waves size={18} />} title={`Neretva · ${neretva?.name ?? 'Mostar'}`} when="Danas"
                label="Protok, dnevna procjena" value={nToday != null ? Math.round(nToday) : '–'} unit="m³/s" pill={neretva?.status === 'VISOKO' ? 'Visok vodostaj' : neretva?.status === 'POVISENO' ? 'Povišen protok' : neretva ? 'Uobičajeno stanje' : 'Nema podataka'} pillTone={neretva?.status === 'VISOKO' ? 'err' : neretva?.status === 'POVISENO' ? 'warn' : neretva ? 'ok' : 'gray'}
                bars={neretva ? neretva.discharge.slice(Math.max(0, neretva.todayIndex - 13), neretva.todayIndex + 1) : []} labels={neretva ? [dayLabel(neretva.days[Math.max(0, neretva.todayIndex - 13)]), 'po danima', 'danas'] : ['', '', '']} source="Izvor: Copernicus GloFAS — modelska procjena, ne mjerna stanica" />
              <EkoCard href="/eko-rizik" icon={<AlertTriangle size={18} />} title="Meteo upozorenja · HNK" when="Danas"
                label="Aktivna upozorenja" value={warnToday.length} unit="aktivnih" pill={warnToday.length ? `${warnToday.length} upozorenja` : 'Bez upozorenja'} pillTone={warnToday.some((w) => w.level >= 3) ? 'err' : warnToday.length ? 'warn' : 'ok'}
                bars={warnBars} labels={['−6 dana', 'po danima', '+7 dana']} source="Izvor: Meteoalarm" />
            </div>
          </div>
        </section>
        <StatusBanner />
      </div>
    ),

    // 09 · Zaštićena područja (Figma 247:65032)
    areas: ({ areas: a }) => a.items.length > 0 && (
      <section key="areas" className="bg-[#f5f5f5] py-14 md:py-24">
        <div className={cx(dwrap, 'flex flex-col gap-10 md:gap-12')}>
          <DHead eyebrow={a.eyebrow} title={a.title} text={a.text} actions={<><Link href="/mapa" className={cx(dbtn.md, dbtn.secondary)}>Karta područja</Link><Link href={a.moreHref || '/zastita-okolisa'} className={cx(dbtn.md, dbtn.primary)}>{a.moreLabel || 'Sva područja'}<Arrow /></Link></>} />
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {a.items.slice(0, 4).map((x) => (
              <Link key={x.title} href={x.href || '/'} className="group flex flex-col gap-3">
                <span className="relative block aspect-square overflow-hidden rounded-[16px] bg-[var(--br-50)]">{photo(x.img, x.alt, 'transition-transform duration-700 group-hover:scale-[1.03]')}
                  <span className="absolute bottom-4 left-4 hidden items-center gap-1 rounded-[6px] px-2.5 py-1 text-[12px] font-semibold text-[var(--br-900)] group-hover:inline-flex" style={{ background: GOLD }}>Istraži<ArrowUpRight size={14} /></span></span>
                <span className="text-[16px] leading-6 font-semibold text-[#171717] group-hover:text-[var(--br-700)]">{x.title}</span>
                {x.text && <span className="text-[14px] leading-5 text-[#525252]">{x.text}</span>}
              </Link>
            ))}
          </div>
        </div>
      </section>
    ),

    // 10 · Kontakt i karta (Figma 241:64994)
    gis: ({ gis: g, news: n }) => (
      <section key="gis" className="bg-[var(--br-200)] py-14 md:py-24">
        <div className={cx(dwrap, 'flex flex-col gap-10')}>
          <DHead eyebrow="Kontakt i lokacija" eyebrowColor="var(--br-700)" title={g.title || 'GIS registar i kontakt ministarstva'} text={g.text} />
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_496px]">
            <div className="min-h-[420px] overflow-hidden rounded-[16px] bg-white"><MapSection points={points} compact title={false} height={440} /></div>
            <div className="flex flex-col gap-6 rounded-[16px] bg-white p-8">
              <h3 className="text-[20px] leading-[30px] font-semibold text-[#171717]">{n.infoTitle || 'Info-desk Ministarstva'}</h3>
              <ul className="flex flex-col gap-5">
                {([[MarkerPin02, 'Adresa', 'Braće Fejića bb, Mostar'], [Clock, 'Rad sa strankama', 'Radnim danom 08:30–12:00'], [Phone01, 'Telefon', n.phone || '036 551 823'], [Mail01, 'E-mail', 'info@mtto.gov.ba']] as const).map(([I, k, v]) => (
                  <li key={k} className="flex items-center gap-3"><span className="flex size-9 shrink-0 items-center justify-center rounded-[8px] bg-[var(--br-50)] text-[var(--br-700)]"><I size={18} /></span><span><span className="block text-[12px] leading-[18px] text-[#737373]">{k}</span><span className="block text-[16px] leading-6 font-semibold text-[#171717]">{k === 'Telefon' ? <a href={`tel:${v.replace(/[^+\d]/g, '')}`}>{v}</a> : k === 'E-mail' ? <a href={`mailto:${v}`}>{v}</a> : v}</span></span></li>
                ))}
              </ul>
              <div className="mt-auto flex flex-wrap gap-3"><Link href="/kontakt#upit" className={cx(dbtn.md, dbtn.secondary)}>Kontakt obrazac</Link><Link href={g.href || '/mapa'} className={cx(dbtn.md, dbtn.primary)}>{g.buttonLabel || 'Upute do nas'}<Arrow /></Link></div>
            </div>
          </div>
        </div>
      </section>
    ),

    // 07 · Registri (Figma 241:64929)
    registers: ({ registers: r }) => (
      <section key="registers" className="relative isolate overflow-hidden bg-[var(--br-900)] py-14 md:py-24">
        <div className={cx(dwrap, 'flex flex-col gap-10 md:gap-12')}>
          <DHead dark eyebrow={r.eyebrow} title={r.title} text={r.text} actions={<><Link href="/otvoreni-podaci" className={cx(dbtn.md, dbtn.darkOutline)}>Otvoreni podaci</Link><Link href={r.moreHref || '/registri'} className={cx(dbtn.md, dbtn.gold)}>{r.moreLabel || 'Svi registri'}<Arrow /></Link></>} />
          <div className="grid gap-4 md:grid-cols-3">
            {r.items.map((x) => {
              const I = iconOf(x.icon);
              return (
                <Link key={x.title} href={x.href || '/'} className="group flex flex-col gap-4 rounded-[16px] border border-[var(--br-700)] bg-[var(--br-800)] p-6 transition-colors hover:border-[var(--mtto-institution-herzeg-gold)] hover:bg-[var(--br-700)]">
                  <span className="flex size-10 items-center justify-center rounded-[8px] bg-[var(--br-700)]" style={{ color: GOLD }}><I size={20} /></span>
                  <span className="text-[18px] leading-7 font-semibold text-white">{x.title}</span>
                  <span className="text-[14px] leading-5 text-[var(--br-200)]">{fill(x.text)}</span>
                  <span className="mt-auto flex items-center justify-between border-t border-[var(--br-700)] pt-4 text-[14px] leading-5"><span className="text-[var(--br-300)]">{x.cta}</span><span className="inline-flex items-center gap-1 font-semibold" style={{ color: GOLD }}>Pretraži<ArrowUpRight size={16} /></span></span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    ),

    // 11 · CTA — Javni poziv (Figma 241:65066)
    cta: ({ cta: c }) => {
      const fromCall = c.source !== 'custom';
      if (fromCall && !realCall) return null;
      const title = fromCall ? realCall!.title : c.title;
      const text = fromCall ? realCall!.excerpt : c.text;
      const img = c.img || (fromCall ? realCall!.coverImage : null) || '/hero/pocitelj-2.jpg';
      const primary = c.primaryHref || (fromCall ? `/vijesti/${realCall!.slug}#prijava` : '');
      const secondary = c.secondaryHref || (fromCall ? `/vijesti/${realCall!.slug}#dokumenti` : '');
      const until = fromCall && realCall!.deadline ? `otvoren do ${dateShort(realCall!.deadline)}` : '';
      if (!title) return null;
      return (
        <section key="cta" className="bg-[var(--br-700)] py-14 md:py-24">
          <div className={cx(dwrap, 'grid items-center gap-10 lg:grid-cols-2 lg:gap-16')}>
            <div className="flex flex-col gap-6">
              <span className="inline-flex items-center gap-2 self-start rounded-[6px] bg-[var(--br-600)] px-2.5 py-1 text-[12px] leading-[18px] font-semibold text-white"><span className="size-1.5 rounded-full" style={{ background: GOLD }} />{c.badge || 'Javni poziv'}{until && ` · ${until}`}</span>
              <h2 className="text-[30px] leading-[38px] font-semibold tracking-[-0.02em] text-white md:text-[40px] md:leading-[50px]">{title}</h2>
              {text && <p className="text-[16px] leading-6 text-[var(--br-200)]">{text}</p>}
              <div className="flex flex-wrap gap-3">
                {c.primaryLabel && primary && <Link href={primary} className={cx(dbtn.lg, dbtn.gold)}>{c.primaryLabel}<ArrowRight size={20} /></Link>}
                {c.secondaryLabel && secondary && <Link href={secondary} className={cx(dbtn.lg, dbtn.darkOutline)}>{c.secondaryLabel}</Link>}
              </div>
            </div>
            <div className="aspect-[3/2] overflow-hidden rounded-[24px] bg-[var(--br-600)]"><img src={img} alt="" className="size-full object-cover" /></div>
          </div>
        </section>
      );
    },
  };

  return <>{sectionsOf(home).filter((s) => s.enabled && sectionOn(s.id)).map((s) => R[s.id](home))}</>;
}
