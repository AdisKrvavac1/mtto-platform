import { Suspense } from 'react';
import Link from 'next/link';
import { apiSafe, type PostListItem } from '@/lib/api';
import { POST_TYPE, dateShort, daysUntil } from '@/lib/format';
import { BlogCard, BlogTag, Container, HB1, HB2, PageHero } from '@/components/uui';
import SortSelect from '@/components/site/SortSelect';
import { ArrowLeft, ArrowRight, ArrowUpRight, Mail01, Ticket01 } from '@untitledui/icons';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Vijesti i javni pozivi' };

type List = { items: PostListItem[]; total: number; page: number; pages: number };
const EMPTY: List = { items: [], total: 0, page: 1, pages: 1 };
const FIRST = 10, PER = 9; // prva stranica: istaknuta + 9 kartica, ostale po 9
const TABS = [['Sve objave', undefined], ['Vijesti', 'VIJEST'], ['Javni pozivi', 'JAVNI_POZIV'], ['Saopćenja', 'SAOPCENJE']] as const;
const SORTS = ['najstarije', 'najcitanije'];

export default async function NewsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const sort = SORTS.includes(sp.sort ?? '') ? sp.sort : undefined;
  const page = Math.max(1, parseInt(sp.page ?? '1', 10) || 1);
  const featuredMode = !sp.q && !sort;
  const offset = featuredMode ? (page === 1 ? 0 : FIRST + (page - 2) * PER) : (page - 1) * PER;
  const limit = featuredMode && page === 1 ? FIRST : PER;

  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries({ type: sp.type, category: sp.category, q: sp.q, sort })) if (v) qs.set(k, v);
  qs.set('limit', String(limit)); qs.set('offset', String(offset));
  if (featuredMode) qs.set('pinned', '1'); // zakačene objave (CMS: Zakači na vrh do) idu prve
  const count = (type?: string) => apiSafe<List>(`/posts?limit=1${type ? `&type=${type}` : ''}`, EMPTY).then((d) => d.total);
  const [data, all, news, calls, notices] = await Promise.all([apiSafe<List>(`/posts?${qs}`, EMPTY), count(), count('VIJEST'), count('JAVNI_POZIV'), count('SAOPCENJE')]);

  const isCalls = sp.type === 'JAVNI_POZIV';
  const items = data.items.filter((p) => !/^test/i.test(p.title));
  const [featured, ...rest] = featuredMode && page === 1 && items.length ? items : [undefined, ...items];
  const total = data.total;
  const pages = featuredMode ? (total <= FIRST ? 1 : 1 + Math.ceil((total - FIRST) / PER)) : Math.max(1, Math.ceil(total / PER));
  const link = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ type: sp.type, category: sp.category, q: sp.q, sort, ...patch })) if (v) p.set(k, v);
    const q = p.toString();
    return `/vijesti${q ? `?${q}` : ''}`;
  };
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n <= 3 || n > pages - 3 || Math.abs(n - page) <= 1);
  const typeLabel = (t: string) => POST_TYPE[t] ?? 'Vijest';
  const tagsFor = (p: PostListItem) => (
    <>
      <BlogTag tone="brand">{typeLabel(p.type)}</BlogTag>
      {p.type === 'JAVNI_POZIV' && <CallTag p={p} />}
      {(p.attachmentCount ?? 0) > 0 && <BlogTag tone="indigo">{p.attachmentCount === 1 ? '1 prilog' : `${p.attachmentCount} priloga`}</BlogTag>}
      {p.isDemo && <BlogTag tone="pink">Demo</BlogTag>}
    </>
  );
  const tabCls = (on: boolean) => `flex h-9 shrink-0 items-start whitespace-nowrap border-b-2 px-1 pb-3 text-[16px] leading-6 font-semibold transition-colors ${on ? 'border-[var(--br-600)] text-[var(--br-700)]' : 'border-transparent text-[#737373] hover:text-[#404040]'}`;
  const pgBtn = 'inline-flex items-center gap-2 text-[14px] leading-5 font-semibold text-[#525252] hover:text-[#171717]';

  return (
    <>
      <PageHero
        crumbs={[{ label: 'Naslovna', href: '/' }, { label: isCalls ? 'Javni pozivi' : 'Vijesti' }]}
        eyebrow="Press centar Ministarstva"
        title={isCalls ? 'Javni pozivi i natječaji' : 'Vijesti, saopćenja i javni pozivi'}
        stats={[{ label: 'Objava ukupno', value: all }, { label: 'Vijesti', value: news }, { label: 'Javnih poziva', value: calls }, { label: 'Saopćenja', value: notices }]}
        actions={<><Link href="#e-bilten" className={HB2}><Mail01 size={20} />E-bilten</Link><Link href="/vijesti?type=JAVNI_POZIV" className={HB1}><Ticket01 size={20} />Javni pozivi</Link></>}
      >
        {isCalls ? 'Otvoreni i završeni pozivi za sufinansiranje, s tekstom poziva, obrascima i rokovima prijave.' : 'Aktuelnosti iz rada Ministarstva trgovine, turizma i zaštite okoliša Hercegovačko-neretvanskog kantona.'}
      </PageHero>

      <section className="bg-white pb-16 pt-10 md:py-24">
        <Container>
          <div className="flex flex-col gap-12 md:gap-16 lg:px-8">
            {featured && (
              <>
                <FeaturedRow p={featured} label={`${featured.category || typeLabel(featured.type)} • ${dateShort(featured.publishedAt)}`} tags={tagsFor(featured)} />
              </>
            )}

            <div className="flex flex-col gap-8 md:flex-row md:items-end">
              <nav aria-label="Vrsta objave" className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:flex-1 md:px-0">
                <div className="flex min-w-max gap-3 border-b border-[#e5e5e5] md:min-w-0">
                  {TABS.map(([l, k]) => {
                    const on = sp.type === k || (!sp.type && !k);
                    return <Link key={l} href={link({ type: k, page: undefined })} aria-current={on ? 'page' : undefined} className={`-mb-px ${tabCls(on)}`}>{l}</Link>;
                  })}
                </div>
              </nav>
              <Suspense><SortSelect className="w-full md:w-[168px] md:shrink-0" /></Suspense>
            </div>

            {sp.q && <p className="-mt-8 text-[16px] text-[#525252]">Rezultati za „<b className="text-[#171717]">{sp.q}</b>”: {total}. <Link href={link({ q: undefined, page: undefined })} className="font-semibold text-[var(--br-700)]">Poništi pretragu</Link></p>}

            {rest.length > 0 && (
              <div className="grid gap-8 md:grid-cols-2 md:gap-x-8 md:gap-y-12 lg:grid-cols-3">
                {rest.map((p) => p && <BlogCard key={p.id} p={p} label={p.category || typeLabel(p.type)} tags={tagsFor(p)} />)}
              </div>
            )}
            {items.length === 0 && <p className="text-[16px] text-[#525252]">Nema objava za odabrane filtere.</p>}

            {pages > 1 && (
              <nav aria-label="Stranice" className="flex items-center justify-between gap-2 border-t border-[#e5e5e5] pt-4 md:gap-5 md:pt-5">
                {page > 1 ? <Link href={link({ page: String(page - 1) })} className={pgBtn}><span className="flex size-9 items-center justify-center rounded-[8px] ring-1 ring-inset ring-[#d4d4d4] md:size-auto md:ring-0"><ArrowLeft size={20} /></span><span className="hidden md:inline">Prethodna</span></Link> : <span className={`${pgBtn} pointer-events-none opacity-40`} aria-hidden><span className="flex size-9 items-center justify-center rounded-[8px] ring-1 ring-inset ring-[#d4d4d4] md:size-auto md:ring-0"><ArrowLeft size={20} /></span><span className="hidden md:inline">Prethodna</span></span>}
                <ul className="hidden items-center gap-0.5 md:flex">
                  {nums.map((n, i) => (
                    <li key={n} className="flex items-center">
                      {i > 0 && n - nums[i - 1] > 1 && <span className="flex size-10 items-center justify-center text-[14px] text-[#737373]">…</span>}
                      <Link href={link({ page: n === 1 ? undefined : String(n) })} aria-current={n === page ? 'page' : undefined} className={`flex size-10 items-center justify-center rounded-[8px] text-[14px] leading-5 font-medium ${n === page ? 'bg-[#fafafa] text-[#262626]' : 'text-[#737373] hover:bg-[#fafafa]'}`}>{n}</Link>
                    </li>
                  ))}
                </ul>
                <span className="text-[14px] leading-5 font-medium text-[#404040] md:hidden">Stranica {page} od {pages}</span>
                {page < pages ? <Link href={link({ page: String(page + 1) })} className={pgBtn}><span className="hidden md:inline">Sljedeća</span><span className="flex size-9 items-center justify-center rounded-[8px] ring-1 ring-inset ring-[#d4d4d4] md:size-auto md:ring-0"><ArrowRight size={20} /></span></Link> : <span className={`${pgBtn} pointer-events-none opacity-40`} aria-hidden><span className="hidden md:inline">Sljedeća</span><span className="flex size-9 items-center justify-center rounded-[8px] ring-1 ring-inset ring-[#d4d4d4] md:size-auto md:ring-0"><ArrowRight size={20} /></span></span>}
              </nav>
            )}
          </div>
        </Container>
      </section>

      {/* NEWSLETTER (Untitled "Join our newsletter") */}
      <section id="e-bilten" className="scroll-mt-24 border-t border-[#e9eaeb] bg-white py-16 md:py-20">
        <Container className="flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-[640px]">
            <h2 className="text-[20px] leading-[30px] md:text-[24px] md:leading-8 font-semibold text-[#181d27]">E-bilten Ministarstva</h2>
            <p className="mt-2 text-[16px] leading-6 md:text-[18px] md:leading-7 text-[#535862]">Novi javni pozivi, rokovi i javni uvidi na vaš e-mail. Za izjave i akreditacije: 036 552 922, info@mtto.gov.ba.</p>
          </div>
          <div className="w-full lg:w-[480px]">
            <form action="/obavijesti" method="get" className="flex flex-col gap-3 sm:flex-row">
              <input type="email" name="email" required aria-label="E-mail za e-bilten" placeholder="Vaša e-mail adresa" className="h-11 min-w-0 flex-1 rounded-[8px] border-0 bg-white px-3.5 text-[16px] text-[#181d27] ring-1 ring-inset ring-[#d5d7da] shadow-[0_1px_2px_rgba(10,13,18,0.05)] placeholder:text-[#717680] focus:ring-2 focus:ring-[var(--br-300)]" />
              <button type="submit" className="inline-flex h-11 items-center justify-center rounded-[8px] bg-[var(--br-600)] px-[18px] text-[16px] font-semibold text-white shadow-[0_1px_2px_rgba(10,13,18,0.05),inset_0_-2px_0_rgba(10,13,18,0.05),inset_0_0_0_1px_rgba(10,13,18,0.18)] ring-2 ring-inset ring-white/10 hover:bg-[var(--br-700)]">Pretplati se</button>
            </form>
            <p className="mt-2 text-[14px] text-[#535862]">Na sljedećem koraku birate vrste obavijesti i potvrđujete pretplatu. Tu su i <Link href="/obavijesti" className="font-semibold text-[var(--br-700)] hover:underline">RSS feedovi</Link>.</p>
          </div>
        </Container>
      </section>
    </>
  );
}

function CallTag({ p }: { p: PostListItem }) {
  if (!p.deadline) return <BlogTag tone="success">Otvoren</BlogTag>;
  const d = daysUntil(p.deadline) ?? -1;
  return d < 0 ? <BlogTag tone="gray">Zatvoren</BlogTag> : <BlogTag tone={d <= 7 ? 'warning' : 'success'}>{d === 0 ? 'Rok danas' : `Još ${d} dana`}</BlogTag>;
}

/** Figma „Featured blog post card“ (208:68538): slika lijevo, tekst desno; na mobitelu jedno ispod drugog. */
function FeaturedRow({ p, label, tags }: { p: PostListItem; label: string; tags: React.ReactNode }) {
  return (
    <Link href={`/vijesti/${p.slug}`} className="group grid gap-6 md:grid-cols-2 md:gap-8">
      <span className="block aspect-[560/320] overflow-hidden rounded-[12px] bg-[#f5f5f5]">
        {p.coverImage ? <img src={p.coverImage} alt="" className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" /> : <span className="flex size-full items-center justify-center bg-gradient-to-br from-[var(--br-50)] to-[var(--br-100)]"><img src="/mtto-logo.svg" alt="" className="h-16 opacity-60" /></span>}
      </span>
      <span className="flex flex-col gap-6 md:p-6">
        <span className="flex flex-col gap-2">
          <span className="text-[14px] leading-5 font-semibold text-[var(--br-700)]">{label}</span>
          <span className="flex flex-col gap-1">
            <span className="flex items-start gap-4">
              <span className="flex-1 text-[20px] leading-[30px] font-semibold text-[#171717] group-hover:text-[var(--br-800)] md:text-[24px] md:leading-8">{p.title}</span>
              <ArrowUpRight size={20} className="mt-1 shrink-0 text-[#a3a3a3] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--br-600)]" />
            </span>
            {p.excerpt && <span className="line-clamp-4 text-[16px] leading-6 text-[#525252]">{p.excerpt}</span>}
          </span>
        </span>
        <span className="flex flex-wrap gap-2">{tags}</span>
      </span>
    </Link>
  );
}
