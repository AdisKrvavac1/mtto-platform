/* Naslovna po Figmi „MTTO dizajn sistem“ (Početna, desktop 1440 i mobilni 390, 2026-11). Elementi su Untitled UI iz Foundations. */
import Link from 'next/link';
import { apiSafe, type MapPoint, type PostListItem } from '@/lib/api';
import { EMPTY, type RiskSummary } from '@/lib/risk';
import { POST_TYPE, dateShort } from '@/lib/format';
import MapSection from '@/components/site/MapSection';
import { CategoryBadge, FileTypeIcon } from '@/components/uui';
import EkoLive, { type AirStation } from '@/components/home/EkoLive';
import AreasCarousel, { type Area } from '@/components/home/AreasCarousel';
import { FeatureCard, MoreLink, Pill, SectionHead, SKEU, btn, cx, wrap, type PillTone } from '@/components/home/ui';
import {
  ArrowRight, ArrowUpRight, BookOpen01, Building07, ChartBreakoutSquare, Download01, File06, Map02, MarkerPin02, MessageSmileCircle, Phone01, Users01, Waves, Zap, ZapFast,
} from '@untitledui/icons';

export const dynamic = 'force-dynamic';

type Stats = { posts: number; calls: number; documents: number; permits: number; permitsRenewal: number; facilities: number; locations: number };
type AirOverview = { points: (AirStation & { lat: number; lng: number })[] };
type Call = { href: string; kind: string; tone: PillTone; title: string; text: string; deadline: string | null; file: { name: string; meta: string; ext: string } | null; demo: boolean };

const DESTINATIONS = [
  { img: '/hero/neum-aerial.jpg', alt: 'Neumski zaljev iz zraka', title: 'Neumski zaljev', text: 'Jedini izlaz Bosne i Hercegovine na Jadransko more i kupališni turizam.', href: '/turizam-i-bastina' },
  { img: '/hero/neretva-m.jpg', alt: 'Kanjon rijeke Neretve', title: 'Kanjon Neretve', text: 'Smaragdni riječni koridor od Konjica do Čapljine, rafting i kajak.', href: '/zastita-okolisa' },
  { img: '/fig/tile-hutovo.jpg', alt: 'Park prirode Hutovo blato', title: 'Hutovo blato', text: 'Ramsarsko područje i park prirode, zimovalište ptica selica.', href: '/foto-albumi/hutovo-blato' },
];

const SECTORS = [
  { icon: BookOpen01, title: 'Sektor za trgovinu i tržišni nadzor', text: 'Provedba propisa o unutarnjoj trgovini, nadzor radnog vremena i neradne nedjelje, zaštita potrošača i praćenje cijena osnovnih namirnica.', href: '/trgovina' },
  { icon: Zap, title: 'Sektor za turizam i ugostiteljstvo', text: 'Razvoj i promocija turizma, kategorizacija ugostiteljskih objekata, stručni ispiti za turističke vodiče i razvoj cikloturizma.', href: '/turizam-i-bastina' },
  { icon: MessageSmileCircle, title: 'Sektor za zaštitu okoliša i prirode', text: 'Okolišne dozvole, planiranje upravljanja otpadom, praćenje stanja okoliša sliva Neretve i parkovi prirode Hutovo blato i Blidinje.', href: '/zastita-okolisa' },
  { icon: ChartBreakoutSquare, title: 'Sektor za pravne, opće i financijske poslove', text: 'Usklađenost s propisima Vlade HNK, javne nabavke, pisarnica, budžet i zahtjevi za slobodan pristup informacijama.', href: '/transparentnost' },
];

const AREAS: Area[] = [
  { title: 'Blidinje i Čvrsnica', text: 'Planinski plato i nekropola stećaka.', img: '/fig/pa-blidinje.jpg', alt: 'Park prirode Blidinje', href: '/zastita-okolisa' },
  { title: 'Hutovo blato', text: 'Submediteranska močvara i stanište ptica.', img: '/fig/tile-hutovo.jpg', alt: 'Park prirode Hutovo blato', href: '/foto-albumi/hutovo-blato' },
  { title: 'Vrelo Bune, Blagaj', text: 'Krško vrelo i tekija pod liticom.', img: '/hero/blagaj-m.jpg', alt: 'Vrelo Bune i tekija u Blagaju', href: '/turizam-i-bastina' },
  { title: 'Kanjon Neretve', text: 'Riječni koridor od Konjica do Čapljine.', img: '/hero/neretva-m.jpg', alt: 'Kanjon Neretve', href: '/zastita-okolisa' },
  { title: 'Počitelj', text: 'Kulturno-historijska cjelina na lijevoj obali Neretve.', img: '/hero/pocitelj-2.jpg', alt: 'Počitelj na Neretvi', href: '/turizam-i-bastina' },
  { title: 'Neumsko primorje', text: 'Obala i more pod posebnom zaštitom prostornog plana.', img: '/hero/neum-m.jpg', alt: 'Neumsko primorje', href: '/turizam-i-bastina' },
];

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
  const [news, callsRes, stats, points, risk, air] = await Promise.all([
    apiSafe<{ items: PostListItem[] }>('/posts?limit=12', { items: [] }),
    apiSafe<{ items: PostListItem[] }>('/posts?type=JAVNI_POZIV&limit=3', { items: [] }),
    apiSafe<Stats>('/stats', { posts: 0, calls: 0, documents: 0, permits: 0, permitsRenewal: 0, facilities: 0, locations: 0 }),
    apiSafe<MapPoint[]>('/map', []),
    apiSafe<RiskSummary>('/risk/summary', EMPTY),
    apiSafe<AirOverview>('/air', { points: [] }),
  ]);
  const posts = news.items.filter((p) => p.type !== 'JAVNI_POZIV' && !/^test/i.test(p.title));
  const featured = posts.find((p) => p.coverImage) ?? posts[0];
  const rest = posts.filter((p) => p !== featured).slice(0, 4);
  const realCall = callsRes.items[0];
  const calls: Call[] = [
    ...callsRes.items.slice(0, 1).map((c) => ({
      href: `/vijesti/${c.slug}`, kind: 'Otvoreni poziv', tone: 'green' as const, title: c.title, text: c.excerpt ?? '', deadline: c.deadline ? dateShort(c.deadline) : null, demo: false,
      file: c.attachmentCount ? { name: 'Dokumentacija poziva', meta: `${c.attachmentCount} ${c.attachmentCount === 1 ? 'dokument' : c.attachmentCount < 5 ? 'dokumenta' : 'dokumenata'}`, ext: 'PDF' } : null,
    })),
    { href: '/javni-pozivi', kind: 'Otvoreni poziv', tone: 'green', title: 'Izrada stručne podloge za zaštitu područja Plato Rujišta – Bijela', text: 'Studija izvodljivosti valorizacije endemskog bora munike i krškog staništa.', deadline: '15. 12. 2026.', demo: true, file: { name: 'Projektni zadatak.pdf', meta: '2,4 MB', ext: 'PDF' } },
    { href: '/zastita-okolisa', kind: 'Javna rasprava', tone: 'purple', title: 'Proglašenje zaštićenog staništa Vrtaljica, Konjic', text: 'Uvid u nacrt rješenja i elaborat o zaštiti rijetke flore i dolomitnih tala.', deadline: '10. 12. 2026.', demo: true, file: { name: 'Nacrt rješenja.pdf', meta: '1,8 MB', ext: 'PDF' } },
  ].slice(0, 3) as Call[];

  const today = risk.today || sarajevoToday();
  const stations = ['mostar', 'capljina', 'konjic', 'neum'].map((k) => air.points.find((p) => p.key === k)).filter((p): p is AirOverview['points'][number] => !!p).map((p) => ({ key: p.key, name: p.name, days: p.days }));
  const rivers = ['konjic', 'mostar', 'buna'].map((k) => risk.rivers.items.find((r) => r.key === k)).filter((r): r is NonNullable<typeof r> => !!r);

  return (
    <>
      {/* HERO: fotografija + tamni gradijent */}
      <section className="relative isolate overflow-hidden">
        <picture><source media="(max-width: 767px)" srcSet="/hero/blagaj-tekija-m.jpg" /><img src="/hero/blagaj-tekija.jpg" alt="" fetchPriority="high" className="absolute inset-0 -z-10 size-full object-cover" /></picture>
        <span aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(0,0,0,0)_0%,rgba(23,23,23,0.68)_60.577%)]" />
        <div className={cx(wrap, 'pb-20 pt-16 md:pb-28 md:pt-36')}>
          <div className="flex flex-col gap-6 md:min-h-[448px] md:justify-center">
            <Link href="/zastita-okolisa" className="inline-flex max-w-full items-center gap-2 self-start rounded-full bg-[#f9fafb] py-1 pl-1 pr-2.5 ring-1 ring-inset ring-[#eaecf0] transition-colors hover:bg-white">
              <span className="rounded-full bg-[#eff8ff] px-2.5 py-0.5 text-[14px] leading-5 font-medium text-[#175cd3] ring-1 ring-inset ring-[#b2ddff]">Održivi razvoj</span>
              <span className="flex items-center gap-1 truncate text-[12px] leading-[18px] font-medium text-[#344054]">Prirodna baština HNK<ArrowRight size={16} className="shrink-0 text-[#667085]" /></span>
            </Link>
            <h1 className="max-w-[1004px] text-[30px] leading-[38px] font-semibold tracking-[-0.02em] text-white md:text-[60px] md:leading-[72px]">Prirodna baština, održivi turizam i transparentna uprava: <span className="text-[var(--mtto-green-300)]">od Makljena do Jadranskog mora</span></h1>
            <p className="max-w-[540px] text-[14px] leading-5 font-semibold text-white md:text-[18px] md:leading-7">Ravnoteža turističkog rasta, očuvanja kraških krajolika i smaragdnog kanjona Neretve, uz europske standarde zaštite prirode u srcu Hercegovine.</p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/zastita-okolisa" className={cx(btn.md, 'md:h-11 md:gap-1.5 md:px-4 md:text-[16px] md:leading-6', 'bg-[var(--br-600)] text-white ring-1 ring-inset ring-[var(--br-500)] shadow-[0_1px_2px_rgba(16,24,40,0.05)] hover:bg-[var(--br-700)]')}><Map02 size={20} /><span className="px-0.5">Istraži zaštićena područja</span></Link>
              <Link href="/eko-rizik" className={cx(btn.md, 'md:h-11 md:gap-1.5 md:px-4 md:text-[16px] md:leading-6', 'bg-white text-[var(--br-700)] ring-1 ring-inset ring-[var(--br-200)] shadow-[0_1px_2px_rgba(16,24,40,0.05)] hover:bg-[var(--br-25)]')}><Waves size={20} /><span className="px-0.5">Eko-monitoring uživo</span></Link>
            </div>
          </div>
        </div>
      </section>

      {/* DESTINACIJE: kartica preko donjeg ruba hero sekcije */}
      <div className="bg-white pb-10">
        <div className={wrap}>
          <div className="relative z-10 -mt-[62px] grid rounded-[16px] bg-white p-3 shadow-[0_20px_24px_-4px_rgba(10,13,18,0.08),0_8px_8px_-4px_rgba(10,13,18,0.03),inset_0_0_0_1px_#e5e5e5] lg:grid-cols-3">
            {DESTINATIONS.map((d) => (
              <Link key={d.title} href={d.href} className="group flex items-center gap-3 rounded-[8px] p-3 transition-colors hover:bg-[#fafafa]">
                <span className="block h-[116px] w-[161px] shrink-0 overflow-hidden rounded-[6px] md:h-24 md:w-[162px]"><img src={d.img} alt={d.alt} className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.05]" /></span>
                <span className="flex min-w-0 flex-col gap-3">
                  <span className="flex flex-col gap-1">
                    <span className="text-[14px] leading-5 font-semibold text-[#171717]">{d.title}</span>
                    <span className="line-clamp-2 text-[14px] leading-5 text-[#525252]">{d.text}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-[14px] leading-5 font-semibold text-[var(--br-700)]">Saznaj više<ArrowUpRight size={20} className="text-[var(--br-600)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* SEKTORI */}
      <section className="bg-white py-10">
        <div className={cx(wrap, 'flex flex-col gap-10 lg:flex-row lg:gap-16')}>
          <div className="flex flex-col gap-4 md:gap-5 lg:w-[360px] lg:shrink-0">
            <div className="flex flex-col gap-5">
              <span className="flex size-10 items-center justify-center rounded-full bg-[var(--br-50)] text-[var(--br-600)] md:size-14"><ZapFast size={20} className="md:size-7" /></span>
              <h2 className="text-[30px] leading-[38px] font-semibold tracking-[-0.02em] text-[#171717] md:text-[36px] md:leading-[44px]">Četiri temeljna sektora ministarstva</h2>
            </div>
            <p className="text-[16px] leading-6 text-[#525252] md:text-[18px] md:leading-7">Svaki resor djeluje kroz specijalizirane odjele s jasno definiranim zakonskim nadležnostima.</p>
          </div>
          <div className="grid flex-1 gap-8 md:grid-cols-2">
            {SECTORS.map((s) => <FeatureCard key={s.title} icon={s.icon} title={s.title} text={s.text} href={s.href} cta="Saznaj više" />)}
          </div>
        </div>
      </section>

      {/* AKTUALNOSTI + KONKURSI */}
      <section className="bg-[#fafafa] py-10 md:py-16">
        <div className={cx(wrap, 'flex flex-col gap-10 md:gap-16')}>
          <SectionHead eyebrow="Informativni bilten" title="Aktualnosti i vijesti resora" text="Najnovije vijesti, saopćenja i javni pozivi Ministarstva." action={<MoreLink href="/vijesti">Sve objave</MoreLink>} />
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
            <div className="flex min-w-0 flex-col gap-8">
              {featured && <PostCard p={featured} big />}
              {rest.length > 0 && <div className="grid gap-8 sm:grid-cols-2">{rest.map((p) => <PostCard key={p.id} p={p} />)}</div>}
              {posts.length === 0 && <p className="text-[16px] text-[#525252]">Još nema objavljenih vijesti.</p>}
            </div>
            <aside className="flex flex-col gap-8 lg:sticky lg:top-[96px] lg:self-start">
              <div className="overflow-hidden rounded-[16px] bg-white ring-1 ring-inset ring-black/10">
                <div className="flex items-center justify-between gap-3 border-b border-black/10 bg-[#e2e8f0] p-6">
                  <h3 className="text-[20px] leading-[30px] font-semibold text-[#171717]">Konkursi i javni uvidi</h3>
                  <span className="inline-flex items-center gap-1.5 rounded-[6px] bg-white px-2 py-0.5 text-[14px] leading-5 font-medium text-[#404040] shadow-[0_1px_2px_rgba(0,0,0,0.05)] ring-1 ring-inset ring-[#d4d4d4]"><span className="size-1.5 rounded-full bg-[#22c55e]" />Aktivno</span>
                </div>
                <ul>{calls.map((c) => <CallItem key={c.title} c={c} />)}</ul>
                <div className="bg-[#f5f5f5] p-6"><Link href="/javni-pozivi" className={cx(btn.md, btn.secondary, 'w-full')}><span className="px-0.5">Arhiva natječaja i odluka</span></Link></div>
              </div>
              <div className="flex flex-col gap-3 rounded-[12px] bg-[#fafafa] p-4 shadow-[0_12px_16px_-4px_rgba(0,0,0,0.08),0_4px_6px_-2px_rgba(0,0,0,0.03),0_2px_2px_-1px_rgba(0,0,0,0.04)] ring-1 ring-black/10">
                <div className="flex gap-3">
                  <span className={cx('flex size-10 shrink-0 items-center justify-center rounded-[8px] bg-white text-[#404040] ring-1 ring-inset ring-[#d4d4d4]', SKEU)}><Phone01 size={20} /></span>
                  <div className="flex flex-col gap-0.5"><p className="text-[14px] leading-5 font-semibold text-[#404040]">Info-desk Ministarstva</p><p className="text-[16px] leading-6 text-[#525252]">Rad sa strankama radnim danom 08:30–12:00, Braće Fejića bb, Mostar.</p></div>
                </div>
                <a href="tel:+38736551823" className={cx(btn.md, btn.primary, 'w-full')}><span className="px-0.5">+387 36 551 823</span></a>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <EkoLive stations={stations} rivers={rivers} today={today} />

      {/* ZAŠTIĆENA PODRUČJA */}
      <section className="flex flex-col gap-16 overflow-hidden bg-white py-10 md:py-24">
        <div className={wrap}><SectionHead width="max-w-[663px]" eyebrow="Resor zaštite okoliša i prirode" title="Zaštićena područja i prirodni rezervati" text="Čuvarske službe, valorizacija kraških fenomena i planovi upravljanja zaštićenim krajolicima." action={<MoreLink href="/zastita-okolisa">Zaštita okoliša</MoreLink>} /></div>
        <AreasCarousel items={AREAS} />
      </section>

      {/* GIS REGISTAR */}
      <section className="bg-white pb-10 md:pb-24">
        <div className="bg-[#fafafa] pb-10 pt-10 md:pb-40 md:pt-24">
          <div className={wrap}><SectionHead eyebrow="WGS-84" eyebrowClass="text-[var(--br-700)]" title="GIS registar zaštićenih područja" text="Dozvole, ugostiteljski objekti, zaštićena područja i projekti na jednoj karti." /></div>
        </div>
        <div className={cx(wrap, 'flex flex-col gap-10 md:-mt-24 lg:flex-row')}>
          <div className="min-h-[453px] min-w-0 flex-1 overflow-hidden rounded-[16px] ring-1 ring-inset ring-black/10 md:min-h-[490px]"><MapSection points={points} compact title={false} height={490} /></div>
          <Link href="/mapa" className="group flex flex-col overflow-hidden rounded-[16px] bg-white ring-1 ring-inset ring-black/10 lg:w-[411px] lg:shrink-0">
            <span className="relative block h-[239px] overflow-hidden border-b border-black/10 md:h-[274px]">
              <img src="/fig/pa-blidinje.jpg" alt="Park prirode Blidinje" className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
              <span className="absolute bottom-4 left-4 right-4 flex flex-wrap gap-2 md:bottom-6 md:left-6">{['Posušje', 'Tomislavgrad', 'Jablanica'].map((m) => <Pill key={m} tone="sky" size="sm">{m}</Pill>)}</span>
            </span>
            <span className="flex flex-1 flex-col gap-5 px-4 py-6 md:p-6">
              <span className="flex flex-col gap-2">
                <span className="text-[14px] leading-5 font-semibold text-[var(--br-700)]">Park prirode</span>
                <span className="flex flex-col gap-1">
                  <span className="flex items-start justify-between gap-4"><span className="text-[18px] leading-7 font-semibold text-[#171717]">Blidinje i Masna Luka</span><ArrowUpRight size={20} className="mt-1 shrink-0 text-[#a3a3a3]" /></span>
                  <span className="text-[16px] leading-6 text-[#525252]">Planinski plato između Čvrsnice i Vran planine, stanište munike i nekropole stećaka.</span>
                </span>
              </span>
              <span className={cx(btn.md, btn.secondary, 'mt-auto w-full')}><MarkerPin02 size={20} className="text-[#a3a3a3]" /><span className="px-0.5">Otvori punu GIS kartu</span></span>
            </span>
          </Link>
        </div>
      </section>

      {/* REGISTRI */}
      <section className="bg-[#e5e5e5] py-10 md:py-24">
        <div className={cx(wrap, 'flex flex-col gap-10 md:gap-16')}>
          <SectionHead width="max-w-[663px]" eyebrow="Administrativne baze podataka" title="Službeni registri i e-evidencije" text="Javni registri s pretragom, izvozom u CSV i otvorenim podacima." action={<MoreLink href="/e-usluge">Centar e-usluga</MoreLink>} />
          <div className="grid gap-8 md:grid-cols-3">
            <FeatureCard icon={Building07} title="Registar ugostiteljskih objekata" text={`${stats.facilities} kategoriziranih objekata u 9 općina i gradova, s pretragom i izvozom u CSV.`} href="/registri/ugostiteljski-objekti" cta="Pretraži registar" />
            <FeatureCard icon={File06} title="Registar okolišnih dozvola" text={`${stats.permits} dozvola za postrojenja, energetske objekte i deponije, s rokovima važenja.`} href="/registri/okolisne-dozvole" cta="Uvid u dozvole" />
            <FeatureCard icon={Users01} title="Ispiti za turističke vodiče" text="Stručni ispit za turističke vodiče, rokovi prijave i registar licenciranih vodiča." href="/turisticki-vodici" cta="Prijavi ispit" />
          </div>
        </div>
      </section>

      {/* JAVNI POZIV (CTA) */}
      {realCall && (
        <section className="flex flex-col bg-[#0f172a] lg:flex-row">
          <div className="aspect-square w-full overflow-hidden lg:order-2 lg:aspect-auto lg:w-1/2"><img src={realCall.coverImage || '/hero/pocitelj.jpg'} alt="" className="size-full object-cover" /></div>
          <div className="flex w-full px-4 py-8 md:px-20 md:py-24 lg:w-1/2 lg:justify-end">
            <div className="flex w-full max-w-[560px] flex-col gap-10">
              <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-4">
                  <span className="self-start"><Pill tone="sky" size="lg">Za udruženja i privredu</Pill></span>
                  <h2 className="text-[30px] leading-[38px] font-semibold tracking-[-0.02em] text-[var(--br-50)] md:text-[36px] md:leading-[44px]">{realCall.title}</h2>
                </div>
                {realCall.excerpt && <p className="text-[16px] leading-6 text-white md:text-[18px] md:leading-7">{realCall.excerpt}</p>}
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link href={`/vijesti/${realCall.slug}#prijava`} className={cx(btn.xl, btn.primary)}><span className="px-0.5">Prijavi projekt online</span></Link>
                <Link href={`/vijesti/${realCall.slug}#dokumenti`} className={cx(btn.xl, 'text-[var(--mtto-blue-400)] ring-1 ring-inset ring-[var(--br-500)] hover:bg-white/5', SKEU)}><Download01 size={20} /><span className="px-0.5">Kriteriji i upute</span></Link>
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
