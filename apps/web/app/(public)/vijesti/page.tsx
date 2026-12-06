import { Suspense } from 'react';
import Link from 'next/link';
import { apiSafe, type PostListItem } from '@/lib/api';
import { POST_TYPE, dateShort, daysUntil } from '@/lib/format';
import { BlogCard, BlogTag, Container, HB1, HB2, PageHero } from '@/components/uui';
import SortSelect from '@/components/site/SortSelect';
import { ArrowLeft, ArrowRight, Check, Mail01, Ticket01 } from '@untitledui/icons';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Vijesti i javni pozivi' };

type List = { items: PostListItem[]; total: number; page: number; pages: number };
const EMPTY: List = { items: [], total: 0, page: 1, pages: 1 };
const FIRST = 10, PER = 9; // prva stranica: istaknuta + 9 kartica, ostale po 9
const TABS = [['Sve objave', undefined], ['Vijesti', 'VIJEST'], ['Javni pozivi', 'JAVNI_POZIV'], ['Saopćenja', 'SAOPCENJE']] as const;
const SORTS = ['najstarije', 'najcitanije'];
const CATS = ['Turizam', 'Trgovina', 'Zaštita okoliša'];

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
  const chip = (on: boolean) => `inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[6px] px-3.5 text-[14px] leading-5 font-semibold transition-colors ${on ? 'bg-[var(--br-700)] text-white' : 'border border-[#d4d4d4] bg-white text-[#404040] hover:border-[var(--br-700)] hover:text-[var(--br-700)]'}`;
  const pg = (on: boolean) => `inline-flex h-9 items-center justify-center gap-1.5 rounded-[6px] px-3 text-[14px] leading-5 font-semibold ${on ? 'bg-[var(--br-700)] text-white' : 'border border-[#d4d4d4] bg-white text-[#404040] hover:bg-[#fafafa]'}`;
  const cx2 = (...c: string[]) => c.join(' ');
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

      {/* 04 · Filteri (Figma 269:64650): pilule vrste i resora, sortiranje desno */}
      <div className="border-b border-[#e5e5e5] bg-white">
        <Container className="flex flex-col gap-3 py-4 md:flex-row md:items-center">
          <nav aria-label="Vrsta objave" className="-mx-4 flex flex-1 gap-2 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
            {TABS.map(([l, k]) => {
              const on = (sp.type === k || (!sp.type && !k)) && !sp.category;
              return <Link key={l} href={link({ type: k, category: undefined, page: undefined })} aria-current={on ? 'page' : undefined} className={chip(on)}>{on && <Check size={16} />}{l}</Link>;
            })}
            {CATS.map((c) => { const on = sp.category === c; return <Link key={c} href={link({ category: on ? undefined : c, page: undefined })} aria-current={on ? 'page' : undefined} className={chip(on)}>{on && <Check size={16} />}{c}</Link>; })}
          </nav>
          <Suspense><SortSelect className="w-full md:w-[168px] md:shrink-0" /></Suspense>
        </Container>
      </div>

      {featured && (
        <section className="bg-[var(--br-25)] py-10 md:py-14">
          <Container><FeaturedRow p={featured} tags={tagsFor(featured)} /></Container>
        </section>
      )}

      <section className="bg-white pb-16 pt-10 md:pb-24 md:pt-14">
        <Container>
          <div className="flex flex-col gap-10">
            <div className="flex items-end justify-between gap-4">
              <h2 className="text-[30px] leading-[38px] font-semibold tracking-[-0.02em] text-[#171717] md:text-[36px] md:leading-[44px]">{isCalls ? 'Svi javni pozivi' : 'Sve objave'}</h2>
              {total > 0 && <p className="text-[14px] leading-5 text-[#737373]">Prikazano {offset + 1}–{offset + items.length} od {total}</p>}
            </div>
            {sp.q && <p className="-mt-6 text-[16px] text-[#525252]">Rezultati za „<b className="text-[#171717]">{sp.q}</b>”: {total}. <Link href={link({ q: undefined, page: undefined })} className="font-semibold text-[var(--br-700)]">Poništi pretragu</Link></p>}
            {rest.length > 0 && (
              <div className="grid gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
                {rest.map((p) => p && <BlogCard key={p.id} p={p} tags={tagsFor(p)} />)}
              </div>
            )}
            {items.length === 0 && <p className="text-[16px] text-[#525252]">Nema objava za odabrane filtere.</p>}
            {pages > 1 && (
              <nav aria-label="Stranice" className="flex items-center justify-center gap-2">
                {page > 1 && <Link href={link({ page: String(page - 1) })} className={pg(false)}><ArrowLeft size={16} />Prethodna</Link>}
                {nums.map((n, i) => (
                  <span key={n} className="flex items-center gap-2">
                    {i > 0 && n - nums[i - 1] > 1 && <span className={pg(false)}>…</span>}
                    <Link href={link({ page: n === 1 ? undefined : String(n) })} aria-current={n === page ? 'page' : undefined} className={cx2(pg(n === page), 'w-9 px-0')}>{n}</Link>
                  </span>
                ))}
                {page < pages && <Link href={link({ page: String(page + 1) })} className={pg(false)}>Sljedeća<ArrowRight size={16} /></Link>}
              </nav>
            )}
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

/** 05 · Istaknuto (Figma 269:64704): bijela kartica, fotografija lijevo, oznake, naslov 28, sažetak, meta i dugmad. */
function FeaturedRow({ p, tags }: { p: PostListItem; tags: React.ReactNode }) {
  const call = p.type === 'JAVNI_POZIV';
  return (
    <article className="grid gap-6 rounded-[24px] border border-[#e5e5e5] bg-white p-4 md:grid-cols-2 md:gap-10 md:p-4 md:pr-10">
      <Link href={`/vijesti/${p.slug}`} className="group block aspect-[16/10] overflow-hidden rounded-[16px] bg-[var(--br-50)]">
        {p.coverImage ? <img src={p.coverImage} alt="" className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" /> : <img src="/portal/izohipse.svg" alt="" className="size-full object-cover opacity-40" />}
      </Link>
      <div className="flex flex-col justify-center gap-5 px-2 pb-4 md:px-0 md:py-6">
        <div className="flex flex-wrap gap-2">{tags}</div>
        <Link href={`/vijesti/${p.slug}`} className="text-[24px] leading-8 font-semibold tracking-[-0.01em] text-[#171717] hover:text-[var(--br-700)] md:text-[30px] md:leading-[38px]">{p.title}</Link>
        {p.excerpt && <p className="line-clamp-4 text-[16px] leading-6 text-[#525252] md:text-[18px] md:leading-7">{p.excerpt}</p>}
        <p className="text-[14px] leading-5 text-[#737373]">{dateShort(p.publishedAt)}{p.category ? ` · ${p.category}` : ''}</p>
        <div className="flex flex-wrap gap-3">
          <Link href={`/vijesti/${p.slug}`} className="inline-flex h-10 items-center gap-2 rounded-[6px] bg-[var(--br-700)] px-4 text-[14px] font-semibold text-white hover:bg-[var(--br-600)]">Pročitaj objavu<ArrowRight size={16} /></Link>
          {call && <Link href={`/vijesti/${p.slug}#prijava`} className="inline-flex h-10 items-center gap-2 rounded-[6px] border border-[#d4d4d4] bg-white px-4 text-[14px] font-semibold text-[var(--br-700)] hover:bg-[var(--br-25)]">Prijavi projekt online</Link>}
        </div>
      </div>
    </article>
  );
}
