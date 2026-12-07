import { Suspense } from 'react';
import Link from 'next/link';
import { apiSafe, type PostListItem } from '@/lib/api';
import { POST_TYPE, dateCard, dateFull, daysUntil } from '@/lib/format';
import { BlogTag, PageHero, type BlogTone } from '@/components/uui';
import { NewsCard, NewsRow, Photo, cx, dbtn } from '@/components/home/D';
import SortSelect from '@/components/site/SortSelect';
import { ArrowRight, ChevronLeft, ChevronRight } from '@untitledui/icons';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Vijesti i javni pozivi' };

type List = { items: PostListItem[]; total: number; page: number; pages: number };
const EMPTY: List = { items: [], total: 0, page: 1, pages: 1 };
const FIRST = 10, PER = 9; // prva stranica: istaknuta + 9 kartica, ostale po 9
// Figma 269:64650: Sve objave, Javni pozivi, Javni uvidi, Odluke, Saopćenja + resori.
// „Javni uvidi“ i „Odluke“ nemaju zasebnu vrstu objave u CMS-u, pa se filtriraju pretragom naslova/teksta (?f=).
const TABS = [['Sve objave', undefined, undefined], ['Javni pozivi', 'JAVNI_POZIV', undefined], ['Javni uvidi', undefined, 'uvidi'], ['Odluke', undefined, 'odluke'], ['Saopćenja', 'SAOPCENJE', undefined]] as const;
const FQ: Record<string, string> = { uvidi: 'javni uvid', odluke: 'odluka' };
const SORTS = ['najstarije', 'najcitanije'];
const CATS = ['Turizam', 'Trgovina', 'Zaštita okoliša'];

export default async function NewsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const sort = SORTS.includes(sp.sort ?? '') ? sp.sort : undefined;
  const page = Math.max(1, parseInt(sp.page ?? '1', 10) || 1);
  const f = sp.f && FQ[sp.f] ? sp.f : undefined;
  const q = sp.q || (f ? FQ[f] : undefined);
  const featuredMode = !q && !sort;
  const offset = featuredMode ? (page === 1 ? 0 : FIRST + (page - 2) * PER) : (page - 1) * PER;
  const limit = featuredMode && page === 1 ? FIRST : PER;

  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries({ type: sp.type, category: sp.category, q, sort })) if (v) qs.set(k, v);
  qs.set('limit', String(limit)); qs.set('offset', String(offset));
  if (featuredMode) qs.set('pinned', '1'); // zakačene objave (CMS: Zakači na vrh do) idu prve
  const data = await apiSafe<List>(`/posts?${qs}`, EMPTY);

  const isCalls = sp.type === 'JAVNI_POZIV';
  const items = data.items.filter((p) => !/^test/i.test(p.title));
  const [featured, ...rest] = featuredMode && page === 1 && items.length ? items : [undefined, ...items];
  const total = data.total;
  const pages = featuredMode ? (total <= FIRST ? 1 : 1 + Math.ceil((total - FIRST) / PER)) : Math.max(1, Math.ceil(total / PER));
  const link = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ type: sp.type, category: sp.category, q: sp.q, f, sort, ...patch })) if (v) p.set(k, v);
    const q = p.toString();
    return `/vijesti${q ? `?${q}` : ''}`;
  };
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n <= 3 || n > pages - 3 || Math.abs(n - page) <= 1);
  const typeLabel = (t: string) => POST_TYPE[t] ?? 'Vijest';
  const CAT_SHORT: Record<string, string> = { 'Zaštita okoliša': 'Okoliš' };
  /** Oznaka kartice: vrsta za pozive i saopćenja, inače resor. */
  const kind = (p: PostListItem) => p.type !== 'VIJEST' ? typeLabel(p.type) : /javni uvid/i.test(p.title) ? 'Javni uvid' : (p.category ? CAT_SHORT[p.category] ?? p.category : 'Vijest');
  const toneFor = (k: string): BlogTone => ({ 'Javni poziv': 'navy', Okoliš: 'success', Trgovina: 'cyan', Saopćenje: 'neutral' } as Record<string, BlogTone>)[k] ?? 'brand';
  const date = (p: PostListItem) => `${dateCard(p.publishedAt)}${p.isDemo ? ' · Demo' : ''}`;
  const chip = (on: boolean) => cx('inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-[6px] border py-[9px] pl-3.5 pr-3 text-[14px] leading-5 font-semibold transition-colors', on ? 'border-[var(--br-700)] bg-[var(--br-700)] text-white' : 'border-[#d4d4d4] bg-white text-[#404040] hover:border-[var(--br-700)]');
  const pg = (on: boolean) => cx('inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-[6px] border px-3.5 text-[14px] leading-5 font-semibold', on ? 'border-[var(--br-700)] bg-[var(--br-700)] text-white' : 'border-[#d4d4d4] bg-white text-[#404040] hover:bg-[#fafafa]');
  const tick = <svg viewBox="0 0 14 14" className="size-3.5 shrink-0" fill="none" stroke="var(--mtto-institution-herzeg-gold)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m2.5 7.5 3 3 6-6.5" /></svg>;
  const noCat = !sp.category;

  return (
    <>
      <PageHero
        crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Informativni bilten', short: 'Bilten' }, { label: isCalls ? 'Javni pozivi' : 'Vijesti' }]}
        eyebrow="Informativni bilten"
        title={isCalls ? 'Javni pozivi i natječaji' : 'Vijesti, saopćenja i javni pozivi'}
        search={{ action: '/vijesti', placeholder: 'Pretraži vijesti i dokumente' }}
        actions={<Link href="#e-bilten">Pretplata na e-bilten</Link>}
      >
        {isCalls ? 'Otvoreni i završeni pozivi za sufinansiranje, s tekstom poziva, obrascima i rokovima prijave.' : 'Sve objave Ministarstva na jednom mjestu: odluke, javni pozivi, javni uvidi i saopćenja.'}
      </PageHero>

      {/* 04 · Filteri (Figma 269:64650): pilule, sortiranje desno; mobilni horizontalni scroll */}
      <div className="border-b border-[#e5e5e5] bg-white">
        <div className="mx-auto flex w-full max-w-[1440px] items-center gap-4 py-4 pl-3 lg:px-20 lg:py-5">
          <nav aria-label="Filter objava" className="flex flex-1 gap-2 overflow-x-auto pr-5 [scrollbar-width:none] lg:flex-wrap lg:pr-0">
            {TABS.map(([l, k, ff]) => {
              const on = noCat && sp.type === k && f === ff;
              return <Link key={l} href={link({ type: k, f: ff, q: undefined, category: undefined, page: undefined })} aria-current={on ? 'page' : undefined} className={chip(on)}>{on && tick}{l}</Link>;
            })}
            {CATS.map((c) => { const on = sp.category === c; return <Link key={c} href={link({ category: on ? undefined : c, type: undefined, f: undefined, page: undefined })} aria-current={on ? 'page' : undefined} className={chip(on)}>{on && tick}{c}</Link>; })}
          </nav>
          <Suspense><SortSelect className="hidden w-[160px] shrink-0 lg:block" /></Suspense>
        </div>
      </div>

      {featured && (
        <section className="bg-[var(--br-25)]">
          <div className="mx-auto w-full max-w-[1440px] px-3 py-8 lg:px-20 lg:py-14">
            <FeaturedRow p={featured} tags={<FeaturedTags p={featured} />} kind={featured.category ? CAT_SHORT[featured.category] ?? featured.category : kind(featured)} date={date(featured)} />
          </div>
        </section>
      )}

      {/* 06 · Sve objave (Figma 269:64746): desktop mreža kartica, mobilni redovi */}
      <section className="bg-white">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col px-3 pb-10 pt-8 lg:gap-12 lg:px-20 lg:pb-24 lg:pt-16">
          <div className="flex items-center justify-between gap-4 pb-4 lg:items-end lg:pb-0">
            <h2 className="text-[24px] leading-8 font-semibold text-[#171717] lg:text-[30px] lg:leading-[38px]">{isCalls ? 'Svi javni pozivi' : 'Sve objave'}</h2>
            {total > 0 && <p className="text-[12px] leading-[18px] font-medium text-[#6b6b6b] lg:text-[14px] lg:leading-5"><span className="max-lg:hidden">Prikazano </span>{offset + 1}–{offset + items.length} od {total}</p>}
          </div>
          {sp.q && <p className="pb-4 text-[16px] text-[#525252] lg:-mt-6 lg:pb-0">Rezultati za „<b className="text-[#171717]">{sp.q}</b>”: {total}. <Link href={link({ q: undefined, page: undefined })} className="font-semibold text-[var(--br-700)]">Poništi pretragu</Link></p>}
          {rest.length > 0 && (
            <>
              <div className="hidden grid-cols-3 gap-x-8 gap-y-12 lg:grid">
                {rest.map((p) => p && <NewsCard key={p.id} href={`/vijesti/${p.slug}`} img={p.coverImage} tag={<BlogTag tone="brand">{kind(p)}</BlogTag>} date={date(p)} title={p.title} text={p.excerpt} />)}
              </div>
              <div className="flex flex-col lg:hidden [&>a:first-child]:border-t-0 [&>a]:border-b [&>a]:border-t-0 [&>a]:border-[#e5e5e5]">
                {rest.map((p) => p && <NewsRow key={p.id} href={`/vijesti/${p.slug}`} img={p.coverImage} tag={<BlogTag tone={toneFor(kind(p))}>{kind(p)}</BlogTag>} date={date(p)} title={p.title} />)}
              </div>
            </>
          )}
          {items.length === 0 && <p className="text-[16px] text-[#525252]">Nema objava za odabrane filtere.</p>}
          {pages > 1 && (
            <>
              <nav aria-label="Stranice" className="hidden items-center justify-center gap-1.5 lg:flex">
                {page > 1 ? <Link href={link({ page: page === 2 ? undefined : String(page - 1) })} className={cx(pg(false), 'px-2.5')}><ChevronLeft size={16} />Prethodna</Link> : <span className={cx(pg(false), 'px-2.5 opacity-50')}><ChevronLeft size={16} />Prethodna</span>}
                {nums.map((n, i) => (
                  <span key={n} className="flex items-center gap-1.5">
                    {i > 0 && n - nums[i - 1] > 1 && <span className={pg(false)}>…</span>}
                    <Link href={link({ page: n === 1 ? undefined : String(n) })} aria-current={n === page ? 'page' : undefined} className={pg(n === page)}>{n}</Link>
                  </span>
                ))}
                {page < pages ? <Link href={link({ page: String(page + 1) })} className={cx(pg(false), 'px-2.5')}>Sljedeća<ChevronRight size={16} /></Link> : <span className={cx(pg(false), 'px-2.5 opacity-50')}>Sljedeća<ChevronRight size={16} /></span>}
              </nav>
              <nav aria-label="Stranice" className="flex items-center justify-between pt-6 lg:hidden">
                {page > 1 ? <Link href={link({ page: page === 2 ? undefined : String(page - 1) })} className={cx(pg(false), 'h-[42px] px-3')}><ChevronLeft size={16} />Prethodna</Link> : <span className={cx(pg(false), 'h-[42px] px-3 opacity-50')}><ChevronLeft size={16} />Prethodna</span>}
                <span className="text-[14px] leading-5 font-medium text-[#525252]">Stranica {page} od {pages}</span>
                {page < pages ? <Link href={link({ page: String(page + 1) })} className={cx(pg(false), 'h-[42px] px-3')}>Sljedeća<ChevronRight size={16} /></Link> : <span className={cx(pg(false), 'h-[42px] px-3 opacity-50')}>Sljedeća<ChevronRight size={16} /></span>}
              </nav>
            </>
          )}
        </div>
      </section>
    </>
  );
}

/** Oznake istaknute objave: vrsta (navy), rok (zlatna), prilozi. */
function FeaturedTags({ p }: { p: PostListItem }) {
  const left = p.type === 'JAVNI_POZIV' && p.deadline ? daysUntil(p.deadline) : null;
  return (
    <>
      <BlogTag tone="navy">{POST_TYPE[p.type] ?? 'Vijest'}</BlogTag>
      {p.type === 'JAVNI_POZIV' && (p.deadline ? (left !== null && left >= 0 ? <BlogTag tone="gold">Rok: {dateCard(p.deadline)}</BlogTag> : <BlogTag tone="neutral">Zatvoren</BlogTag>) : <BlogTag tone="success">Otvoren</BlogTag>)}
      {p.isDemo && <BlogTag tone="pink">Demo</BlogTag>}
    </>
  );
}

/** 05 · Istaknuto (Figma 269:64704 / mobilni 281:67160). */
function FeaturedRow({ p, tags, kind, date }: { p: PostListItem; tags: React.ReactNode; kind: string; date: string }) {
  const call = p.type === 'JAVNI_POZIV';
  const href = `/vijesti/${p.slug}`;
  return (
    <>
      <article className="hidden items-center gap-12 rounded-[24px] border border-[#e5e5e5] bg-white py-4 pl-4 pr-12 lg:flex">
        <Link href={href} tabIndex={-1} aria-hidden="true" className="group block w-[620px] shrink-0"><Photo src={p.coverImage} alt="" className="h-[400px] rounded-[16px] !border-0" /></Link>
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <div className="flex flex-wrap gap-2">{tags}<BlogTag tone="brand">{kind}</BlogTag></div>
          <Link href={href} className="text-[30px] leading-[38px] font-semibold text-[#171717] hover:text-[var(--br-600)]">{p.title}</Link>
          {p.excerpt && <p className="line-clamp-3 text-[18px] leading-7 text-[#525252]">{p.excerpt}</p>}
          <p className="text-[14px] leading-5 font-medium text-[#6b6b6b]">{dateFull(p.publishedAt)}{p.category ? ` · ${p.category}` : ''}</p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href={href} className={cx(dbtn.md, dbtn.primary)}>Pročitaj objavu<ArrowRight size={16} /></Link>
            {call && <Link href={`${href}#prijava`} className={cx(dbtn.md, dbtn.secondary)}>Prijavi projekt online</Link>}
          </div>
        </div>
      </article>
      <div className="flex flex-col gap-3.5 lg:hidden">
        <div className="flex flex-wrap gap-1.5">{tags}</div>
        <NewsCard href={href} img={p.coverImage} tag={<BlogTag tone="brand">{kind}</BlogTag>} date={date} title={p.title} text={p.excerpt} />
        <Link href={href} className={cx(dbtn.lg, dbtn.primary, 'w-full')}>Pročitaj objavu<ArrowRight size={20} /></Link>
      </div>
    </>
  );
}
