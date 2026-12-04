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
import { FeatureCard, MoreLink, Pill, SectionHead, SKEU, btn, cx, wrap, type PillTone } from '@/components/home/ui';
import { ArrowRight, ArrowUpRight, Download01, MarkerPin02, Phone01 } from '@untitledui/icons';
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

  const R: Record<SectionId, (h: HomeBlock) => React.ReactNode> = {
    hero: ({ hero: h }) => {
      const P = iconOf(h.primaryIcon, 'map'), S = iconOf(h.secondaryIcon, 'waves');
      const heroBtn = 'h-10 gap-1 px-[14px] text-[14px] leading-5 md:h-11 md:gap-1.5 md:px-4 md:text-[16px] md:leading-6';
      return (
        <section key="hero" className="relative isolate min-h-[751px] overflow-hidden md:min-h-[767px]">
          <HeroSlider slides={h.slides.filter((x) => x.src)} interval={Math.max(3, Number(h.interval) || 5) * 1000} />
          <span aria-hidden className="absolute inset-0 -z-10" style={{ backgroundColor: /^#[0-9a-f]{6}$/i.test(h.overlayColor ?? '') ? h.overlayColor : '#171717', opacity: Math.min(90, Math.max(0, Number(h.overlayOpacity ?? 60))) / 100 }} />
          <div className={cx(wrap, 'pb-20 pt-16 md:pb-28 md:pt-36')}>
            <div className="flex min-h-[518px] flex-col justify-center gap-6 md:min-h-[448px]">
              {(h.badge || h.badgeText) && (
                <Link href={h.badgeHref || '/'} className="inline-flex max-w-full items-center gap-2 self-start rounded-full bg-[#f9fafb] py-1 pl-1 pr-2.5 ring-1 ring-inset ring-[#eaecf0] transition-colors hover:bg-white">
                  {h.badge && <span className="rounded-full bg-white px-2 py-0.5 text-[12px] leading-[18px] font-medium text-[#175cd3] ring-1 ring-inset ring-[#b2ddff] md:bg-[#eff8ff] md:px-2.5 md:text-[14px] md:leading-5">{h.badge}</span>}
                  <span className="flex items-center gap-1 truncate text-[12px] leading-[18px] font-medium text-[#344054]">{h.badgeText}<ArrowRight size={16} className="shrink-0 text-[#667085]" /></span>
                </Link>
              )}
              <h1 className="max-w-[1004px] text-[36px] leading-[44px] font-semibold tracking-[-0.02em] text-white md:text-[60px] md:leading-[72px]">{h.title}{h.titleAccent && <> <span className="text-[var(--mtto-green-300)]">{h.titleAccent}</span></>}</h1>
              {h.text && <p className="max-w-[334px] text-[14px] leading-5 font-semibold text-white md:max-w-[540px] md:text-[18px] md:leading-7">{h.text}</p>}
              <div className="flex flex-col gap-3 sm:flex-row">
                {h.primaryLabel && <Link href={h.primaryHref || '/'} className={cx(btn.md, heroBtn, 'bg-[var(--br-600)] text-white ring-1 ring-inset ring-[var(--br-500)] shadow-[0_1px_2px_rgba(16,24,40,0.05)] hover:bg-[var(--br-700)]')}><P size={20} /><span className="px-0.5">{h.primaryLabel}</span></Link>}
                {h.secondaryLabel && <Link href={h.secondaryHref || '/'} className={cx(btn.md, heroBtn, 'bg-white text-[var(--br-700)] ring-1 ring-inset ring-[var(--br-200)] shadow-[0_1px_2px_rgba(16,24,40,0.05)] hover:bg-[var(--br-25)]')}><S size={20} /><span className="px-0.5">{h.secondaryLabel}</span></Link>}
              </div>
            </div>
          </div>
        </section>
      );
    },

    destinations: ({ destinations: d }) => d.items.length > 0 && (
      <div key="destinations" className="bg-white py-6 md:py-10">
        <div className={wrap}>
          <div className="grid gap-1 rounded-[16px] bg-white p-2 shadow-[0_20px_24px_-4px_rgba(10,13,18,0.08),0_8px_8px_-4px_rgba(10,13,18,0.03),inset_0_0_0_1px_#e5e5e5] md:p-3 lg:grid-cols-3">
            {d.items.map((x) => (
              <Link key={x.title + x.href} href={x.href || '/'} className="group flex items-stretch gap-3 rounded-[8px] p-3 transition-colors hover:bg-[#fafafa]">
                <span className="block aspect-[176/104] w-[120px] shrink-0 overflow-hidden rounded-[6px] bg-[#f5f5f5] md:w-[144px]">{x.img && <img src={x.img} alt={x.alt} className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.05]" />}</span>
                <span className="flex min-w-0 flex-1 flex-col gap-3">
                  <span className="flex flex-col gap-1 text-[14px] leading-5">
                    <span className="truncate font-semibold text-[#171717]">{x.title}</span>
                    <span className="line-clamp-2 text-[#525252] md:line-clamp-1">{x.text}</span>
                  </span>
                  <span className="mt-auto inline-flex items-center gap-1 text-[14px] leading-5 font-semibold text-[var(--br-700)]">{d.cta}<ArrowUpRight size={20} className="text-[var(--br-600)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    ),

    sectors: ({ sectors: s }) => (
      <section key="sectors" className="bg-white py-12 md:py-24">
        <div className={cx(wrap, 'flex flex-col gap-10 md:gap-16')}>
          <div className="flex max-w-[768px] flex-col gap-3">
            {s.eyebrow && <p className="text-[14px] leading-5 font-semibold text-[var(--br-600)] md:text-[16px] md:leading-6">{s.eyebrow}</p>}
            <h2 className="text-[30px] leading-[38px] font-semibold tracking-[-0.02em] text-[#171717] md:text-[36px] md:leading-[44px]">{s.title}</h2>
            {s.text && <p className="mt-2 text-[18px] leading-7 text-[#525252] md:text-[20px] md:leading-[30px]">{s.text}</p>}
          </div>
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {s.items.map((x) => {
              const I = iconOf(x.icon);
              return (
                <Link key={x.title} href={x.href || '/'} className="group flex flex-col gap-8 bg-[#fafafa] p-6 sm:min-h-[280px] sm:gap-12 transition-colors hover:bg-[#f5f5f5] xl:min-h-[328px]">
                  <span className={cx('flex size-12 shrink-0 items-center justify-center rounded-[10px] bg-[#0f172a] text-white', SKEU)}><I size={24} /></span>
                  <span className="flex flex-1 flex-col gap-5">
                    <span className="flex flex-col gap-2">
                      <span className="text-[18px] leading-7 font-semibold text-[#171717]">{x.title}</span>
                      <span className="text-[16px] leading-6 text-[#525252]">{x.text}</span>
                    </span>
                    <span className="mt-auto inline-flex items-center gap-1.5 text-[16px] leading-6 font-semibold text-[var(--br-700)] group-hover:text-[var(--br-800)]">{s.cta}<ArrowRight size={20} className="transition-transform group-hover:translate-x-1" /></span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    ),

    news: ({ news: n }) => (
      <section key="news" className="bg-[#fafafa] py-10 md:py-16">
        <div className={cx(wrap, 'flex flex-col gap-10 md:gap-16')}>
          <SectionHead eyebrow={n.eyebrow} title={n.title} text={n.text} action={n.moreLabel ? <MoreLink href={n.moreHref || '/vijesti'}>{n.moreLabel}</MoreLink> : undefined} />
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
            <div className="flex min-w-0 flex-col gap-8">
              {featured && <PostCard p={featured} big />}
              {rest.length > 0 && <div className="grid gap-8 sm:grid-cols-2">{rest.map((p) => <PostCard key={p.id} p={p} />)}</div>}
              {posts.length === 0 && <p className="text-[16px] text-[#525252]">Još nema objavljenih vijesti.</p>}
            </div>
            <aside className="flex flex-col gap-8 lg:sticky lg:top-[96px] lg:self-start">
              {calls.length > 0 && (
                <div className="overflow-hidden rounded-[16px] bg-white ring-1 ring-inset ring-black/10">
                  <div className="flex items-center justify-between gap-3 border-b border-black/10 bg-[#e2e8f0] p-6">
                    <h3 className="text-[20px] leading-[30px] font-semibold text-[#171717]">{n.callsTitle}</h3>
                    <span className="inline-flex items-center gap-1.5 rounded-[6px] bg-white px-2 py-0.5 text-[14px] leading-5 font-medium text-[#404040] shadow-[0_1px_2px_rgba(0,0,0,0.05)] ring-1 ring-inset ring-[#d4d4d4]"><span className="size-1.5 rounded-full bg-[#22c55e]" />Aktivno</span>
                  </div>
                  <ul>{calls.map((c) => <CallItem key={c.title} c={c} />)}</ul>
                  {n.archiveLabel && <div className="bg-[#f5f5f5] p-6"><Link href={n.archiveHref || '/javni-pozivi'} className={cx(btn.md, btn.secondary, 'w-full')}><span className="px-0.5">{n.archiveLabel}</span></Link></div>}
                </div>
              )}
              {n.infoTitle && (
                <div className="flex flex-col gap-3 rounded-[12px] bg-[#fafafa] p-4 shadow-[0_12px_16px_-4px_rgba(0,0,0,0.08),0_4px_6px_-2px_rgba(0,0,0,0.03),0_2px_2px_-1px_rgba(0,0,0,0.04)] ring-1 ring-black/10">
                  <div className="flex gap-3">
                    <span className={cx('flex size-10 shrink-0 items-center justify-center rounded-[8px] bg-white text-[#404040] ring-1 ring-inset ring-[#d4d4d4]', SKEU)}><Phone01 size={20} /></span>
                    <div className="flex flex-col gap-0.5"><p className="text-[14px] leading-5 font-semibold text-[#404040]">{n.infoTitle}</p><p className="text-[16px] leading-6 text-[#525252]">{n.infoText}</p></div>
                  </div>
                  {n.phone && <a href={`tel:${n.phone.replace(/[^+\d]/g, '')}`} className={cx(btn.md, btn.primary, 'w-full')}><span className="px-0.5">{n.phone}</span></a>}
                </div>
              )}
            </aside>
          </div>
        </div>
      </section>
    ),

    eko: ({ eko: e }) => <EkoLive key="eko" stations={stations} rivers={rivers} today={today} eyebrow={e.eyebrow} title={e.title} text={e.text} />,

    areas: ({ areas: a }) => a.items.length > 0 && (
      <section key="areas" className="flex flex-col gap-16 overflow-hidden bg-white py-10 md:py-24">
        <div className={wrap}><SectionHead width="max-w-[663px]" eyebrow={a.eyebrow} title={a.title} text={a.text} action={a.moreLabel ? <MoreLink href={a.moreHref || '/zastita-okolisa'}>{a.moreLabel}</MoreLink> : undefined} /></div>
        <AreasCarousel items={a.items} />
      </section>
    ),

    gis: ({ gis: g }) => (
      <section key="gis" className="bg-white pb-10 md:pb-24">
        <div className="bg-[#fafafa] pb-10 pt-10 md:pb-40 md:pt-24">
          <div className={wrap}><SectionHead eyebrow={g.eyebrow} eyebrowClass="text-[var(--br-700)]" title={g.title} text={g.text} /></div>
        </div>
        <div className={cx(wrap, 'flex flex-col gap-10 md:-mt-24 lg:flex-row')}>
          <div className="min-h-[453px] min-w-0 flex-1 overflow-hidden rounded-[16px] ring-1 ring-inset ring-black/10 md:min-h-[490px]"><MapSection points={points} compact title={false} height={490} /></div>
          <Link href={g.href || '/mapa'} className="group flex flex-col overflow-hidden rounded-[16px] bg-white ring-1 ring-inset ring-black/10 lg:w-[411px] lg:shrink-0">
            <span className="relative block h-[239px] overflow-hidden border-b border-black/10 bg-[#f5f5f5] md:h-[274px]">
              {g.img && <img src={g.img} alt={g.alt} className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />}
              <span className="absolute bottom-4 left-4 right-4 flex flex-wrap gap-2 md:bottom-6 md:left-6">{g.tags.split(',').map((m) => m.trim()).filter(Boolean).map((m) => <Pill key={m} tone="sky" size="sm">{m}</Pill>)}</span>
            </span>
            <span className="flex flex-1 flex-col gap-5 px-4 py-6 md:p-6">
              <span className="flex flex-col gap-2">
                {g.kicker && <span className="text-[14px] leading-5 font-semibold text-[var(--br-700)]">{g.kicker}</span>}
                <span className="flex flex-col gap-1">
                  <span className="flex items-start justify-between gap-4"><span className="text-[18px] leading-7 font-semibold text-[#171717]">{g.cardTitle}</span><ArrowUpRight size={20} className="mt-1 shrink-0 text-[#a3a3a3]" /></span>
                  <span className="text-[16px] leading-6 text-[#525252]">{g.cardText}</span>
                </span>
              </span>
              <span className={cx(btn.md, btn.secondary, 'mt-auto w-full')}><MarkerPin02 size={20} className="text-[#a3a3a3]" /><span className="px-0.5">{g.buttonLabel}</span></span>
            </span>
          </Link>
        </div>
      </section>
    ),

    registers: ({ registers: r }) => (
      <section key="registers" className="bg-[#e5e5e5] py-10 md:py-24">
        <div className={cx(wrap, 'flex flex-col gap-10 md:gap-16')}>
          <SectionHead width="max-w-[663px]" eyebrow={r.eyebrow} title={r.title} text={r.text} action={r.moreLabel ? <MoreLink href={r.moreHref || '/e-usluge'}>{r.moreLabel}</MoreLink> : undefined} />
          <div className="grid gap-8 md:grid-cols-3">
            {r.items.map((x) => <FeatureCard key={x.title} icon={iconOf(x.icon)} title={x.title} text={fill(x.text)} href={x.href || '/'} cta={x.cta} />)}
          </div>
        </div>
      </section>
    ),

    cta: ({ cta: c }) => {
      const fromCall = c.source !== 'custom';
      if (fromCall && !realCall) return null;
      const title = fromCall ? realCall!.title : c.title;
      const text = fromCall ? realCall!.excerpt : c.text;
      const img = c.img || (fromCall ? realCall!.coverImage : null) || '/hero/pocitelj-2.jpg';
      const primary = c.primaryHref || (fromCall ? `/vijesti/${realCall!.slug}#prijava` : '');
      const secondary = c.secondaryHref || (fromCall ? `/vijesti/${realCall!.slug}#dokumenti` : '');
      if (!title) return null;
      return (
        <section key="cta" className="bg-[#e7e5e4] py-12 md:py-24">
          <div className={cx(wrap, 'flex flex-col gap-10 lg:flex-row lg:items-center lg:gap-16')}>
            <div className="flex w-full flex-col gap-10 lg:w-[499px] lg:shrink-0">
              <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-4">
                  {c.badge && <span className="self-start rounded-full px-3 py-1 text-[14px] leading-5 font-medium text-[#0f172a] ring-1 ring-inset ring-[#0f172a]">{c.badge}</span>}
                  <h2 className="text-[24px] leading-8 font-semibold text-[#0f172a]">{title}</h2>
                </div>
                {text && <p className="text-[16px] leading-6 text-[#262626]">{text}</p>}
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                {c.primaryLabel && primary && <Link href={primary} className={cx(btn.xl, 'bg-[#0f172a] text-white ring-2 ring-inset ring-white/10 hover:bg-[#1e293b]', SKEU)}><span className="px-0.5">{c.primaryLabel}</span></Link>}
                {c.secondaryLabel && secondary && <Link href={secondary} className={cx(btn.xl, 'text-[#0f172a] ring-1 ring-inset ring-[#0f172a] shadow-[0_1px_1px_rgba(0,0,0,0.05)] hover:bg-white/40')}><Download01 size={20} /><span className="px-0.5">{c.secondaryLabel}</span></Link>}
              </div>
            </div>
            <div className="aspect-[3/2] w-full min-w-0 flex-1 overflow-hidden rounded-[16px] bg-[#d6d3d1]"><img src={img} alt="" className="size-full object-cover" /></div>
          </div>
        </section>
      );
    },
  };

  return <>{sectionsOf(home).filter((s) => s.enabled && sectionOn(s.id)).map((s) => R[s.id](home))}</>;
}
