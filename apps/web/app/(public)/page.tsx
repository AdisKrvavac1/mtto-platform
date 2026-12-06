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
import { Btn, type Act, CYAN, EkoCard, GOLD, Mark, Photo, Scroll, Sec, StatusBanner, cx, dbtn } from '@/components/home/D';
import HeroSearchInput from '@/components/home/HeroSearchInput';
import { IcoRijeka, IcoUpozorenje, IcoZrak } from '@/components/home/Icons';
import { aqiClass } from '@/lib/risk';
import { ArrowUpRight, SearchLg } from '@untitledui/icons';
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
  const posts = news.items.filter((p) => !/^test/i.test(p.title));
  const featured = posts.find((p) => p.pinned) ?? posts.find((p) => p.type === 'JAVNI_POZIV') ?? posts[0];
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
  const fill = (t: string) => t.replace(/\{objekti\}/g, String(stats.facilities)).replace(/\{dozvole\}/g, String(stats.permits)).replace(/\{lokacije\}/g, String(stats.locations)).replace(/\{podrucja\}/g, String(points.filter((x) => x.layer === 'ZASTICENO').length));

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

  const H = 'text-[14px] leading-5 font-semibold';
  // dugmad sekcije iz Izgleda portala: drugo (sekundarno) pa glavno; prazan tekst = bez dugmeta
  const acts = (b: { secondaryLabel?: string; secondaryHref?: string; moreLabel?: string; moreHref?: string }, v2: Act['v'] = 'secondary', v1: Act['v'] = 'primary'): Act[] => [
    ...(b.secondaryLabel && b.secondaryHref ? [{ label: b.secondaryLabel, href: b.secondaryHref, v: v2 }] : []),
    ...(b.moreLabel && b.moreHref ? [{ label: b.moreLabel, href: b.moreHref, v: v1, arrow: true }] : []),
  ].filter((a) => linkAllowed(a.href, features));
  const R: Record<SectionId, (h: HomeBlock) => React.ReactNode> = {
    // 03 · Hero (Figma 241:64812 desktop / 251:65211 mobilni)
    hero: ({ hero: h }) => {
      const sl = h.slides.filter((x) => x.src);
      const tile = (x: { src: string; srcMobile?: string; alt?: string } | undefined, cls: string) => (
        <div className={cx('relative overflow-hidden bg-[var(--br-600)]', cls)}>
          {x?.src && <img src={x.src} alt={x.alt ?? ''} className="absolute inset-0 size-full object-cover" />}
          <span aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(2,13,26,0)_0%,rgba(2,13,26,0.65)_100%)]" />
          {x?.alt && <span className="absolute left-5 top-5 flex items-center gap-1.5 rounded-[6px] bg-[var(--br-900)] py-[5px] pl-2.5 pr-3 text-[12px] leading-[18px] font-semibold text-white lg:gap-2 lg:py-1.5 lg:pl-3 lg:pr-3.5"><span className="size-1.5 rounded-full" style={{ background: CYAN }} />{x.alt}</span>}
        </div>
      );
      const chips = (h.chips ?? []).filter((c) => c.label && c.href && linkAllowed(c.href, features));
      const search = h.showSearch !== false;
      return (
        <section key="hero" className="relative isolate overflow-hidden bg-[var(--br-700)]">
          <img src="/portal/izohipse.svg" alt="" aria-hidden className="pointer-events-none absolute -top-[140px] left-[120px] -z-10 hidden h-[1176px] w-[1440px] max-w-none lg:block" />
          <img src="/portal/izohipse.svg" alt="" aria-hidden className="pointer-events-none absolute left-0 top-0 -z-10 h-[900px] w-[390px] max-w-none object-cover lg:hidden" />
          <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-5 pb-12 pt-10 lg:gap-16 lg:px-20 lg:py-24">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div className="flex flex-col gap-6 lg:gap-7">
                {(h.badgeText || h.badge) && <p className="flex items-center gap-2 text-[12px] leading-[18px] font-semibold text-[var(--br-200)] lg:gap-2.5 lg:text-[14px] lg:leading-5 lg:tracking-[0.04em]"><span aria-hidden className="h-0.5 w-5 lg:w-7" style={{ background: GOLD }} /><span className="lg:hidden">{h.badgeTextShort || h.badgeText}</span><span className="hidden lg:inline">{h.badgeText || h.badge}</span></p>}
                <h1 className="text-[42px] leading-[1.02] font-semibold tracking-[-0.035em] text-white lg:w-[800px] lg:text-[84px] lg:leading-[0.98]">{h.title} {h.titleAccent && <span className="font-normal" style={{ color: CYAN }}>{h.titleAccent}</span>}</h1>
              </div>
              <div className="flex flex-col gap-6 lg:w-[380px] lg:gap-7 lg:pb-2.5">
                {h.text && <p className="text-[16px] leading-6 text-[var(--br-200)] lg:text-[18px] lg:leading-7"><span className="lg:hidden">{h.textShort || h.text}</span><span className="hidden lg:inline">{h.text}</span></p>}
                <div className="flex flex-col gap-2.5 lg:items-start lg:gap-3">
                  {h.primaryLabel && h.primaryHref && <Btn a={{ label: h.primaryLabel, href: h.primaryHref, v: 'gold', arrow: true }} size="lg" className="w-full lg:w-auto" />}
                  {h.secondaryLabel && h.secondaryHref && <Btn a={{ label: h.secondaryLabel, href: h.secondaryHref, v: 'outlineDark' }} size="lg" className="w-full lg:w-auto" />}
                </div>
              </div>
            </div>
            <div className="flex flex-col items-center">
              <div className={cx('flex w-full gap-4', search && '-mb-8 lg:-mb-[52px]')}>
                {tile(sl[0], 'h-[260px] flex-1 rounded-[20px] lg:h-[520px] lg:rounded-[24px]')}
                <div className="hidden w-[488px] shrink-0 flex-col gap-4 lg:flex">{tile(sl[1], 'h-[252px] rounded-[24px]')}{tile(sl[2], 'h-[252px] rounded-[24px]')}</div>
              </div>
              {search && <form action="/pretraga" role="search" className="relative flex w-[calc(100%-24px)] flex-col gap-2.5 rounded-[12px] bg-white p-3.5 shadow-[0_20px_24px_-4px_rgba(10,13,18,0.08),0_8px_8px_-4px_rgba(10,13,18,0.03)] lg:w-[1040px] lg:flex-row lg:items-center lg:gap-4 lg:py-3 lg:pl-6 lg:pr-3">
                <label className="flex h-12 items-center gap-2.5 rounded-[6px] bg-[var(--br-50)] px-3 lg:h-auto lg:flex-1 lg:gap-4 lg:bg-transparent lg:p-0">
                  <SearchLg size={22} className="size-[18px] shrink-0 text-[var(--br-700)] lg:size-[22px]" />
                  <span className="sr-only">Pretraga portala</span>
                  <HeroSearchInput placeholder={h.searchPlaceholder} placeholderShort={h.searchPlaceholderShort} />
                </label>
                <span className="flex flex-wrap gap-1.5 lg:gap-2">{chips.map(({ label: l, href: hr }) => <Link key={l} href={hr} className="rounded-[6px] bg-[var(--br-50)] px-2.5 py-[5px] text-[12px] leading-[18px] font-semibold text-[var(--br-700)] hover:bg-[var(--br-100)] lg:px-3 lg:py-1.5 lg:text-[14px] lg:leading-5 lg:font-medium">{l}</Link>)}</span>
                <button className={cx(dbtn.lg, dbtn.primary, 'hidden lg:inline-flex')}>{h.searchButton || 'Traži'}</button>
              </form>}
            </div>
          </div>
        </section>
      );
    },

    // 05 · Sektori (Figma 241:64882 / 251:65259)
    sectors: ({ sectors: s }) => (
      <Sec key="sectors" eyebrow={s.eyebrow} title={s.title} text={s.text} acts={s.moreLabel && s.moreHref ? [{ label: s.moreLabel, href: s.moreHref, v: 'secondary' }] : []}>
        <Scroll dots={s.items.length}>
          {s.items.map((x) => {
            const I = iconOf(x.icon);
            return (
              <Link key={x.title} href={x.href || '/'} className="group relative flex w-[272px] shrink-0 snap-start flex-col overflow-hidden rounded-[20px] border border-[#e5e5e5] bg-white transition-colors hover:border-[var(--br-200)] lg:w-auto">
                <span className="relative block h-[168px] overflow-hidden bg-[var(--br-50)]">{x.img && <img src={x.img} alt={x.alt ?? ''} className="absolute inset-0 size-full object-cover" />}<span aria-hidden className="absolute inset-0 bg-[var(--br-900)] opacity-0 transition-opacity group-hover:opacity-20" /></span>
                <span className="absolute left-6 top-[143px] flex size-[50px] items-center justify-center rounded-[14px] border border-[#e5e5e5] bg-white text-[var(--br-900)] transition-colors group-hover:border-[var(--mtto-institution-herzeg-gold)] group-hover:bg-[var(--mtto-institution-herzeg-gold)]"><I size={22} /></span>
                <span className="flex flex-1 flex-col gap-3 px-6 pb-6 pt-10">
                  <span className="text-[20px] leading-[30px] font-semibold text-[#171717] group-hover:text-[var(--br-600)]">{x.title}</span>
                  <span className="text-[14px] leading-5 text-[#525252]">{x.text}</span>
                  <span className="mt-auto inline-flex items-center gap-1.5 pt-2 text-[14px] leading-5 font-semibold text-[var(--br-700)]">{s.cta || 'Nadležnosti'}<ArrowUpRight size={16} /></span>
                </span>
              </Link>
            );
          })}
        </Scroll>
      </Sec>
    ),

    // 06 · Vijesti (Figma 241:64896 / 252:64729)
    news: ({ news: n }) => {
      const f = featured;
      const three = rest.slice(0, 3);
      const meta = (p: PostListItem) => p.deadline ? (new Date(p.deadline) >= new Date() ? `Otvoren · rok ${dateShort(p.deadline)}` : `Zatvoren · ${dateShort(p.deadline)}`) : dateShort(p.publishedAt);
      return (
        <Sec key="news" bg="bg-[var(--br-25)]" eyebrow={n.eyebrow} title={n.title} text={<span className="hidden lg:inline">{n.text}</span>} acts={acts(n)}>
          {f && (
            <Link href={`/vijesti/${f.slug}`} className="group flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-10">
              <Photo src={f.coverImage} className="h-[200px] rounded-[16px] border border-[var(--br-200)] lg:h-[360px] lg:w-[540px] lg:shrink-0" />
              <span className="flex flex-col gap-4">
                <span className="flex items-center gap-2.5"><span className="hidden lg:inline-flex"><Mark solid>{tagOf(f)}</Mark></span><span className="lg:hidden"><Mark>{tagOf(f)}</Mark></span><span className="text-[12px] leading-[18px] font-medium text-[#737373]">{meta(f)}{f.isDemo && ' · Demo'}</span></span>
                <span className="text-[18px] leading-7 font-semibold text-[#171717] group-hover:text-[var(--br-700)] lg:text-[24px] lg:leading-8">{f.title}</span>
                {f.excerpt && <span className="text-[14px] leading-5 text-[#525252] lg:text-[16px] lg:leading-6">{f.excerpt}</span>}
                <span className="hidden items-center gap-1.5 pt-2 text-[16px] leading-6 font-semibold text-[var(--br-700)] lg:inline-flex">{n.readLabel || 'Pročitaj objavu'}<ArrowUpRight size={18} /></span>
              </span>
            </Link>
          )}
          {three.length > 0 && (
            <>
              <div className="hidden h-px bg-[#e5e5e5] lg:block" />
              <div className="hidden grid-cols-3 gap-6 lg:grid">
                {three.map((p) => (
                  <Link key={p.id} href={`/vijesti/${p.slug}`} className="group flex flex-col gap-4">
                    <span className="relative block"><Photo src={p.coverImage} className="h-[200px] rounded-[16px] border border-[var(--br-200)]" />
                      <span aria-hidden className="absolute inset-0 rounded-[16px] bg-[var(--br-900)] opacity-0 transition-opacity group-hover:opacity-30" />
                      <span className="absolute left-4 top-4 hidden items-center gap-1.5 rounded-[6px] py-2 pl-3.5 pr-3 text-[14px] leading-5 font-semibold text-[var(--br-900)] group-hover:inline-flex" style={{ background: GOLD }}>Pročitaj<ArrowUpRight size={16} /></span></span>
                    <span className="flex items-center gap-2.5"><Mark>{tagOf(p)}</Mark><span className="text-[12px] leading-[18px] font-medium text-[#737373]">{dateShort(p.publishedAt)}{p.isDemo && ' · Demo'}</span></span>
                    <span className="text-[18px] leading-7 font-semibold text-[#171717] group-hover:text-[var(--br-600)]">{p.title}</span>
                    {p.excerpt && <span className="line-clamp-2 text-[14px] leading-5 text-[#525252]">{p.excerpt}</span>}
                  </Link>
                ))}
              </div>
              <ul className="flex flex-col lg:hidden">
                {three.map((p) => (
                  <li key={p.id} className="border-t border-[var(--br-100)]"><Link href={`/vijesti/${p.slug}`} className="flex items-start gap-3 py-4">
                    <span className="flex min-w-0 flex-1 flex-col gap-1"><span className="text-[12px] leading-[18px] font-semibold text-[var(--br-600)]">{tagOf(p)} · {dateShort(p.publishedAt)}</span><span className="text-[16px] leading-6 font-semibold text-[#171717]">{p.title}</span></span>
                    <ArrowUpRight size={18} className="mt-0.5 shrink-0 text-[var(--br-700)]" />
                  </Link></li>
                ))}
              </ul>
            </>
          )}
          {!f && <p className="text-[16px] text-[#525252]">{n.emptyText || 'Još nema objavljenih vijesti.'}</p>}
        </Sec>
      );
    },

    // 07 · Registri (Figma 241:64929 / 252:64779)
    registers: ({ registers: r }) => (
      <Sec key="registers" bg="bg-[var(--br-800)]" dark eyebrow={r.eyebrow} title={r.title} text={r.text} acts={acts(r, 'outlineDark', 'gold')}>
        <div className="grid gap-3 lg:grid-cols-3 lg:gap-6">
          {r.items.map((x) => {
            const I = iconOf(x.icon);
            return (
              <Link key={x.title} href={x.href || '/'} className="group flex flex-col gap-6 rounded-[20px] border border-[var(--br-600)] bg-[var(--br-700)] p-7 transition-colors hover:border-[var(--mtto-institution-herzeg-gold)] hover:bg-[var(--br-600)]">
                <span className="flex size-[46px] items-center justify-center rounded-[12px] bg-[var(--br-600)]" style={{ color: GOLD }}><I size={22} /></span>
                <span className="text-[20px] leading-[30px] font-semibold text-white">{x.title}</span>
                <span className="text-[14px] leading-5 text-[var(--br-200)]">{fill(x.text)}</span>
                <span className="mt-auto flex items-center justify-between border-t border-[var(--br-600)] pt-4 text-[14px] leading-5"><span className="font-medium text-[var(--br-300)]">{fill(x.cta)}</span><span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: GOLD }}>{r.linkLabel || 'Pretraži'}<ArrowUpRight size={16} /></span></span>
              </Link>
            );
          })}
        </div>
      </Sec>
    ),

    // 08 · Okoliš uživo (Figma 241:64943 / 252:64833) + 08b žuti banner
    eko: ({ eko: e }) => {
      const t = mostarAir?.time ? new Date(mostarAir.time).toLocaleTimeString('bs-BA', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Sarajevo' }) : null;
      const st = e.status ?? { show: true, title: '', text: '', placeholder: '', button: '' };
      const DOTS = [['Dobar ≤20', '#17b26a'], ['Prihvatljiv ≤40', '#75e0a7'], ['Umjeren ≤60', '#fdb022'], ['Loš ≤80', '#f97066'], ['Vrlo loš ≤100', '#d92d20'], ['Ekstremno >100', '#7a271a']];
      return (
        <div key="eko">
          <Sec bg="bg-[var(--br-100)]" eyebrow={e.eyebrow} title={e.title} text={e.text} acts={acts(e)}>
            <div className="flex flex-col gap-5 lg:gap-12">
              <Scroll cols="lg:grid-cols-3" gap="gap-3 lg:gap-6">
                <EkoCard href={e.airHref || '/zastita-okolisa/kvalitet-zraka'} icon={<IcoZrak size={20} className="text-[var(--mtto-institution-neretva-cyan)]" />} title={e.airTitle || 'Zrak · Mostar'} when={t ? `Danas, ${t}` : 'Danas'}
                  label="Prosjek 24 h" value={aqi ?? '–'} unit="EAQI" pill={aqiL.label} pillTone={aqiL.tone === 'success' ? 'ok' : aqiL.tone === 'warning' ? 'warn' : aqiL.tone === 'error' ? 'err' : 'gray'}
                  bars={mostarAirDays.slice(-24).map((d) => d.pm10Mean)} labels={mostarAirDays.length ? [dayLabel(mostarAirDays.slice(-24)[0].date), '', '', '', 'sada'] : ['00', '06', '12', '18', 'sada']} source={`Izvor: Copernicus CAMS · razred ${aqiL.label}`} />
                <EkoCard href={e.riverHref || '/eko-rizik'} icon={<IcoRijeka size={20} className="text-[var(--mtto-institution-neretva-cyan)]" />} title={(e.riverTitle || 'Neretva · {rijeka}').replace('{rijeka}', neretva?.name ?? 'Mostar')} when="Danas"
                  label="Protok, dnevna procjena" value={nToday != null ? Math.round(nToday) : '–'} unit="m³/s" pill={neretva?.status === 'VISOKO' ? 'Visok vodostaj' : neretva?.status === 'POVISENO' ? 'Povišen protok' : neretva ? 'Uobičajeno stanje' : 'Nema podataka'} pillTone={neretva?.status === 'VISOKO' ? 'err' : neretva?.status === 'POVISENO' ? 'warn' : neretva ? 'ok' : 'gray'}
                  bars={neretva ? neretva.discharge.slice(Math.max(0, neretva.todayIndex - 23), neretva.todayIndex + 1) : []} labels={neretva ? [dayLabel(neretva.days[Math.max(0, neretva.todayIndex - 23)]), '', '', '', 'danas'] : ['', '', '', '', 'danas']} source="Izvor: Copernicus GloFAS — modelska procjena, ne mjerna stanica" />
                <EkoCard href={e.warnHref || '/eko-rizik'} icon={<IcoUpozorenje size={20} className="text-[var(--mtto-institution-neretva-cyan)]" />} title={e.warnTitle || 'Meteo upozorenja · HNK'} when="Danas"
                  label="Aktivna upozorenja" value={warnToday.length} unit="aktivnih" pill={warnToday.length ? `${warnToday.length} upozorenja` : 'Bez upozorenja'} pillTone={warnToday.some((w) => w.level >= 3) ? 'err' : warnToday.length ? 'warn' : 'ok'}
                  bars={warnBars} labels={['−6 dana', '', 'danas', '', '+7 dana']} source="Izvor: Meteoalarm" />
              </Scroll>
              {e.showLegend !== false && <div className="flex flex-wrap items-center gap-2.5 lg:gap-5">
                <span className="text-[12px] leading-[18px] font-semibold text-[#525252] max-lg:hidden">EAQI razredi:</span>
                {DOTS.map(([l, c]) => <span key={l} className="hidden items-center gap-1.5 text-[12px] leading-[18px] font-medium text-[#525252] lg:flex"><span className="size-2 rounded-full" style={{ background: c }} />{l}</span>)}
                <span className="text-[12px] leading-[18px] font-medium text-[#525252] lg:hidden">EAQI: Dobar ≤20 · Prihvatljiv ≤40 · Umjeren ≤60 · Loš ≤80</span>
              </div>}
            </div>
          </Sec>
          {st.show !== false && linkAllowed('/e-usluge/status', features) && <StatusBanner title={st.title || undefined} text={st.text || undefined} textShort={st.textShort || undefined} placeholder={st.placeholder || undefined} button={st.button || undefined} icon={st.icon ? (() => { const SI = iconOf(st.icon); return <SI size={22} className="size-[22px] lg:size-6" />; })() : undefined} />}
        </div>
      );
    },

    // 09 · Destinacije / zaštićena područja (Figma 247:65032 / 252:65059)
    areas: ({ areas: a }) => a.items.length > 0 && (
      <Sec key="areas" bg="bg-[#f5f5f5]" eyebrow={a.eyebrow} title={a.title} text={<span className="hidden lg:inline">{a.text}</span>} acts={acts(a)}>
        <Scroll gap="gap-3 lg:gap-6">
          {a.items.slice(0, 4).map((x) => (
            <Link key={x.title} href={x.href || '/'} className="group flex w-[240px] shrink-0 snap-start flex-col gap-3.5 lg:w-auto">
              <span className="relative block"><Photo src={x.img} alt={x.alt} className="h-[300px] rounded-[16px] border border-[var(--br-200)]" />
                <span aria-hidden className="absolute inset-0 rounded-[16px] bg-[var(--br-900)] opacity-0 transition-opacity group-hover:opacity-30" />
                <span className="absolute left-4 top-4 hidden items-center gap-1.5 rounded-[6px] py-2 pl-3.5 pr-3 text-[14px] leading-5 font-semibold text-[var(--br-900)] group-hover:inline-flex" style={{ background: GOLD }}>{a.linkLabel || 'Istraži'}<ArrowUpRight size={16} /></span></span>
              {x.kicker && <span className="text-[12px] leading-[18px] font-semibold text-[var(--br-600)]">{x.kicker}</span>}
              <span className="text-[18px] leading-7 font-semibold text-[#171717] group-hover:text-[var(--br-700)]">{x.title}</span>
              {x.text && <span className="text-[14px] leading-5 text-[#525252]">{x.text}</span>}
            </Link>
          ))}
        </Scroll>
      </Sec>
    ),

    // 10 · Kontakt i karta (Figma 241:64994 / 252:65133)
    gis: ({ gis: g, news: n }) => {
      const rows = (g.rows ?? []).filter((x) => x.label || x.value);
      const btns = <>{g.secondaryLabel && g.secondaryHref && <Btn a={{ label: g.secondaryLabel, href: g.secondaryHref, v: 'secondary' }} className="max-lg:order-2 max-lg:h-[52px] max-lg:w-full max-lg:text-[16px]" />}{g.buttonLabel && g.href && <Btn a={{ label: g.buttonLabel, href: g.href, v: 'primary', arrow: true, external: /^https?:/.test(g.href) }} className="max-lg:order-1 max-lg:h-[52px] max-lg:w-full max-lg:text-[16px]" />}</>;
      const showMap = g.showMap !== false;
      return (
        <section key="gis" className="bg-[var(--br-200)]">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-7 px-5 py-14 lg:gap-12 lg:px-20 lg:py-[112px]">
            <div className="flex max-w-[620px] flex-col gap-2.5 lg:gap-3.5">
              <p className={cx(H, 'text-[var(--br-600)]')}>{g.eyebrow || 'Kontakt i lokacija'}</p>
              <h2 className="text-[30px] leading-[38px] font-semibold text-[#171717] lg:text-[36px] lg:leading-[44px]"><span className="lg:hidden">{g.cardTitle || n.infoTitle || 'Info-desk Ministarstva'}</span><span className="hidden lg:inline">{g.title}</span></h2>
              {g.text && <p className="hidden text-[18px] leading-7 text-[#525252] lg:block">{g.text}</p>}
            </div>
            <div className="flex flex-col gap-7 lg:flex-row lg:gap-6">
              {showMap && <div className="h-[220px] overflow-hidden rounded-[20px] bg-[var(--br-50)] lg:h-[440px] lg:flex-1 lg:rounded-[24px]"><MapSection points={points} compact bare fill title={false} height={440} /></div>}
              <div className={cx('flex flex-col gap-4 rounded-[20px] bg-white p-5 lg:shrink-0', showMap ? 'lg:w-[510px]' : 'lg:w-full', 'lg:gap-6 lg:rounded-[24px] lg:p-8')}>
                <h3 className="hidden text-[24px] leading-8 font-semibold text-[#171717] lg:block">{g.cardTitle || n.infoTitle || 'Info-desk Ministarstva'}</h3>
                {rows.map((x, i) => {
                  const I = iconOf(x.icon);
                  return (
                    <div key={i} className="flex items-center gap-3.5">
                      <span className="hidden size-[38px] shrink-0 items-center justify-center rounded-[10px] bg-[var(--br-50)] text-[var(--br-700)] lg:flex"><I size={18} /></span>
                      <span className="flex flex-col gap-0.5"><span className="text-[12px] leading-[18px] font-semibold text-[#737373]">{x.label}</span><span className="text-[16px] leading-6 font-semibold text-[#171717]">{x.href ? <a href={x.href} {...(/^https?:/.test(x.href) ? { target: '_blank', rel: 'noopener' } : {})} className="hover:text-[var(--br-700)]">{x.value}</a> : x.value}</span></span>
                    </div>
                  );
                })}
                {rows.length > 0 && (g.buttonLabel || g.secondaryLabel) && <div className="hidden h-px bg-[#e5e5e5] lg:block" />}
                <div className="flex flex-col gap-2.5 lg:flex-row lg:gap-3">{btns}</div>
              </div>
            </div>
          </div>
        </section>
      );
    },

    // 11 · CTA — Javni poziv (Figma 241:65066 / 252:65175)
    cta: ({ cta: c }) => {
      const fromCall = c.source !== 'custom';
      if (fromCall && !realCall) return null;
      const title = fromCall ? realCall!.title : c.title;
      const text = fromCall ? realCall!.excerpt : c.text;
      const img = c.img || (fromCall ? realCall!.coverImage : null);
      const primary = c.primaryHref || (fromCall ? `/vijesti/${realCall!.slug}#prijava` : '');
      const secondary = c.secondaryHref || (fromCall ? `/vijesti/${realCall!.slug}#dokumenti` : '');
      const dl = fromCall && realCall!.deadline ? realCall!.deadline : null;
      const until = dl ? (new Date(dl) >= new Date() ? `otvoren do ${dateShort(dl)}` : `zatvoren ${dateShort(dl)}`) : '';
      if (!title) return null;
      return (
        <section key="cta" className="bg-[var(--br-700)]">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-16 px-5 py-14 lg:flex-row lg:items-center lg:px-20 lg:py-[112px]">
            <div className="flex flex-col gap-5 lg:w-[607px] lg:shrink-0 lg:gap-6">
              <span className="inline-flex items-center gap-2 self-start rounded-[6px] bg-[var(--br-600)] px-2.5 py-1 text-[12px] leading-[18px] font-semibold text-white lg:px-3 lg:py-[5px]"><span className="size-2 rounded-full" style={{ background: GOLD }} />{c.badge || 'Javni poziv'}{until && ` · ${until}`}</span>
              <h2 className="text-[30px] leading-[38px] font-semibold text-white lg:text-[48px] lg:leading-[60px]">{title}</h2>
              {text && <p className="text-[16px] leading-6 text-[var(--br-200)] lg:text-[18px] lg:leading-7">{text}</p>}
              <div className="flex flex-col gap-2.5 lg:flex-row lg:gap-3 lg:pt-2">
                {c.primaryLabel && primary && <Btn a={{ label: c.primaryLabel, href: primary, v: 'gold', arrow: true }} size="lg" className="w-full lg:w-auto" />}
                {c.secondaryLabel && secondary && <Btn a={{ label: c.secondaryLabel, href: secondary, v: 'outlineDark' }} size="lg" className="w-full lg:w-auto" />}
              </div>
            </div>
            <Photo src={img} dark className="hidden h-[456px] flex-1 rounded-[24px] border border-[#5479a8] lg:flex" />
          </div>
        </section>
      );
    },

    destinations: () => null,
  };

  return <>{sectionsOf(home).filter((s) => s.enabled && sectionOn(s.id)).map((s) => R[s.id](home))}</>;
}
