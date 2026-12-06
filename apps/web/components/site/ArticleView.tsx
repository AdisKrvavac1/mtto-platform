import Link from 'next/link';
import { api, apiSafe, type Doc, type PostListItem } from '@/lib/api';
import { renderBody, wordCount } from '@/lib/markdown';
import { dateCard, dateLong, dateShort, dateTime, daysUntil, fileExt, fileSize, POST_TYPE, DOC_TYPE } from '@/lib/format';
import { BlogTag, Container } from '@/components/uui';
import { NewsCard, NewsRow } from '@/components/home/D';
import { ArrowRight, Building07, Calendar, ChevronRight, Clock, Download01, Eye, File06, Home02, InfoCircle, Mail01 } from '@untitledui/icons';
import ShareButtons from '@/components/uui/ShareButtons';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/lang.server';

export type ArticlePost = PostListItem & { lang?: string; translated?: boolean; available?: string[]; body: string; formUrl: string | null; updatedAt: string; documents: Doc[]; status?: string; previewExpiresAt?: string | null };

const SITE = 'https://mtto-platform.onrender.com';
const WRAP = 'mx-auto w-full max-w-[1280px] px-4 md:px-8';
const SECTOR: Record<string, string> = { Turizam: 'Sektor za turizam i ugostiteljstvo', 'Zaštita okoliša': 'Sektor za zaštitu prirode i okoliša', Trgovina: 'Sektor za trgovinu' };

/** Članak na portalu (Figma „Novi layout za vijesti“ 208:68208).  Uz preview=true prikazuje traku „Pregled prije objave“ i ne dijeli link. */
export default async function ArticleView({ post, preview = false }: { post: ArticlePost; preview?: boolean }) {
  const lang = preview ? 'bs' : await getLang();
  const html = renderBody(post.body);
  const words = wordCount(post.body);
  const isCall = post.type === 'JAVNI_POZIV';
  const left = daysUntil(post.deadline);
  const open = isCall && (left === null || left >= 0);
  const downloads = post.documents.reduce((s, d) => s + d.downloads, 0);
  const related = (await apiSafe<{ items: PostListItem[] }>('/posts?type=JAVNI_POZIV&limit=4', { items: [] })).items.filter((p) => p.id !== post.id).slice(0, 3);
  const relatedNews = related.length ? related : (await apiSafe<{ items: PostListItem[] }>('/posts?limit=4', { items: [] })).items.filter((p) => p.id !== post.id).slice(0, 3);

  const sector = SECTOR[post.category] ?? 'Ministarstvo trgovine, turizma i zaštite okoliša HNK';
  const typeLabel = POST_TYPE[post.type];
  const url = `${SITE}/vijesti/${post.slug}`;
  const readMin = Math.max(1, Math.round(words / 200));


  const tag = 'text-[13px] leading-5 text-[#525252]';
  const keyRows: [string, React.ReactNode][] = [
    ...(isCall ? [['Status', <BlogTag key="s" tone={open ? 'success' : 'gray'}>{open ? 'Otvoren' : 'Zatvoren'}</BlogTag>] as [string, React.ReactNode]] : [['Vrsta', typeLabel] as [string, React.ReactNode]]),
    ...(isCall && post.deadline ? [['Rok prijave', `${dateTime(post.deadline)} h`] as [string, React.ReactNode]] : []),
    ['Objavljeno', post.publishedAt ? dateShort(post.publishedAt) : 'još nije objavljeno'],
    ...(post.publishedAt && dateShort(post.updatedAt) !== dateShort(post.publishedAt) ? [['Ažurirano', dateShort(post.updatedAt)] as [string, React.ReactNode]] : []),
    ['Nadležnost', sector],
    ['Kontakt', <a key="k" href="tel:+38736551823" className="hover:underline">036 551 823</a>],
  ];

  return (
    <>
      {preview && <PreviewBar status={post.status} expiresAt={post.previewExpiresAt} />}

      {/* Figma 272:65621 „Članak“: putanja, oznake, naslov, meta red s dijeljenjem, fotografija */}
      <section className="bg-white pt-8 md:pt-12">
        <div className={WRAP}>
          <nav aria-label="Putanja" className="flex min-w-0 items-center gap-2 text-[14px] leading-5 text-[#525252]">
            <Link href="/" aria-label="Naslovna" className="shrink-0 hover:text-[var(--br-700)]"><Home02 size={16} /></Link>
            <ChevronRight size={14} className="shrink-0 text-[#a3a3a3]" />
            <Link href="/vijesti" className="shrink-0 hover:text-[var(--br-700)]">Vijesti</Link>
            {isCall && <><ChevronRight size={14} className="shrink-0 text-[#a3a3a3]" /><Link href="/javni-pozivi" className="shrink-0 hover:text-[var(--br-700)]">Javni pozivi</Link></>}
            <ChevronRight size={14} className="shrink-0 text-[#a3a3a3]" />
            <span aria-current="page" className="truncate font-semibold text-[var(--br-700)]">{post.title}</span>
          </nav>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <BlogTag tone="navy">{typeLabel}</BlogTag>
            {isCall && <BlogTag tone={open ? 'gold' : 'gray'}>{open ? (post.deadline ? `Otvoren do ${dateShort(post.deadline)}` : 'Otvoren') : 'Zatvoren'}</BlogTag>}
            {post.category && <BlogTag tone="brand">{sector.replace(/^Sektor za /, '')}</BlogTag>}
            {post.isDemo && <BlogTag tone="warning">Demo</BlogTag>}
          </div>
          <h1 lang={post.translated ? post.lang : 'bs'} className={`mt-5 max-w-[1080px] text-[30px] leading-[38px] font-semibold tracking-[-0.02em] text-[#171717] ${post.title.length > 110 ? 'md:text-[44px] md:leading-[52px]' : 'md:text-[56px] md:leading-[64px]'}`}>{post.title}</h1>
          {lang === 'en' && !post.translated && <p className="mt-4 rounded-[8px] bg-[#eff8ff] px-3 py-2 text-[14px] text-[#175cd3] ring-1 ring-inset ring-[#b2ddff]" lang="en">{t('en', 'Ovaj tekst je dostupan samo na bosanskom jeziku.')}</p>}

          <div className="mt-6 flex items-start justify-between gap-4 border-t border-[#e5e5e5] pt-4 lg:mt-8 lg:items-center lg:pt-5">
            <ul className="flex flex-col gap-1 lg:flex-row lg:flex-wrap lg:gap-x-6 lg:gap-y-2">
              <li className={`flex items-center gap-2 ${tag}`}><Calendar size={16} className="text-[#737373]" />{post.publishedAt ? dateLong(post.publishedAt) : 'još nije objavljeno'}</li>
              <li className={`flex items-center gap-2 ${tag}`}><Clock size={16} className="text-[#737373]" />{readMin} min čitanja</li>
              <li className={`flex items-center gap-2 max-lg:hidden ${tag}`}><Building07 size={16} className="text-[#737373]" />{sector}</li>
            </ul>
            {!preview && <ShareButtons url={url} title={post.title} mini />}
          </div>

          {post.coverImage && (
            <figure className="mt-8 md:mt-10">
              <div className="aspect-[16/10] overflow-hidden rounded-[16px] border border-[var(--br-100)] bg-[var(--br-50)] md:aspect-[1280/540]"><img src={post.coverImage} alt="" className="size-full object-cover" /></div>
              <figcaption className="mt-2 text-[12px] text-[#737373]">Foto: MTTO HNK</figcaption>
            </figure>
          )}
        </div>
      </section>

      <section className="bg-white pb-16 pt-10 md:pb-24 md:pt-14">
        <div className={`${WRAP} grid gap-10 lg:grid-cols-[minmax(0,760px)_392px] lg:grid-rows-[auto_1fr] lg:justify-between lg:gap-x-12 lg:gap-y-6`}>
          <article className="order-2 min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">
            {post.excerpt && <p className="mb-6 text-[20px] leading-[30px] text-[#171717]">{post.excerpt}</p>}
            <div className="prose-uui" lang={post.translated ? post.lang : 'bs'} dangerouslySetInnerHTML={{ __html: html }} />

            {post.documents.length > 0 && (
              <div id="dokumenti" className="mt-12 scroll-mt-28">
                <div className="flex items-end justify-between gap-4"><h2 className="text-[24px] leading-8 font-semibold text-[#171717]">Dokumentacija</h2><span className="hidden text-[13px] text-[#737373] sm:block">{downloads.toLocaleString('bs-BA')} preuzimanja</span></div>
                <ul className="mt-5 flex flex-col gap-3">
                  {post.documents.map((d) => (
                    <li key={d.id}>
                      <a href={`/api/documents/${d.id}/file`} target="_blank" rel="noopener" className="group flex items-center gap-3 rounded-[10px] border border-[#e5e5e5] bg-white p-3 pr-4 hover:border-[var(--br-300)]">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-[8px] bg-[var(--br-50)] text-[var(--br-700)]"><File06 size={20} /></span>
                        <span className="min-w-0 flex-1"><span className="block truncate text-[14px] leading-5 font-semibold text-[#171717] group-hover:text-[var(--br-700)]">{d.title}{d.isDemo && <span className="ml-2 align-middle"><BlogTag tone="warning">Demo</BlogTag></span>}</span><span className="block text-[12px] leading-[18px] text-[#737373]">{fileExt(d.fileName).toUpperCase()} · {fileSize(d.size)}{d.number ? ` · ${d.number}` : ''} · {DOC_TYPE[d.docType] ?? d.docType}</span></span>
                        <Download01 size={20} className="shrink-0 text-[var(--br-700)]" aria-label={`Preuzmi ${fileExt(d.fileName)}`} />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {isCall && (
              <p className="mt-6 flex gap-3 rounded-[10px] border border-[var(--br-100)] bg-[var(--br-25)] p-4 text-[14px] leading-5 text-[var(--br-800)]">
                <InfoCircle size={20} className="shrink-0 text-[var(--br-700)]" />
                <span>Nepotpune i neblagovremene prijave neće se razmatrati. Rezultati se objavljuju na portalu u rubrici <Link href="/javni-pozivi" className="font-semibold underline underline-offset-2">Javni pozivi</Link>.</span>
              </p>
            )}

            <div className="mt-8 flex flex-wrap items-center gap-2">
              <span className="text-[13px] font-semibold text-[#525252]">Oznake:</span>
              {[post.category, typeLabel, 'HNK'].filter(Boolean).map((x) => <Link key={x} href={`/vijesti?q=${encodeURIComponent(x)}`} className="hover:opacity-80"><BlogTag tone="outline">{x}</BlogTag></Link>)}
            </div>
          </article>

          <div id="prijava" className="order-1 scroll-mt-28 self-start rounded-[20px] border border-[#e5e5e5] bg-[var(--br-25)] p-7 lg:col-start-2 lg:row-start-1 lg:p-6">
              <h2 className="text-[24px] leading-8 font-semibold text-[#171717] lg:text-[20px] lg:leading-[30px]">Ključne informacije</h2>
              <dl className="mt-4 divide-y divide-[#e5e5e5]">
                {keyRows.map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between gap-4 py-3"><dt className="text-[13px] text-[#525252]">{k}</dt><dd className="text-right text-[14px] font-semibold text-[#171717]">{v}</dd></div>
                ))}
              </dl>
              {isCall && open && left !== null && <p className="mt-2 text-[13px] text-[#525252]">Preostalo je {left} {left === 1 ? 'dan' : 'dana'}.</p>}
              <div className="mt-5 flex flex-col gap-2">
                {isCall && open && post.formUrl && <Link href={post.formUrl} className="inline-flex h-11 items-center justify-center gap-2 rounded-[6px] bg-[var(--br-700)] px-4 text-[14px] font-semibold text-white hover:bg-[var(--br-600)]">Prijavi projekt online<ArrowRight size={16} /></Link>}
                {post.documents.length > 0 && <a href="#dokumenti" className="inline-flex h-11 items-center justify-center rounded-[6px] border border-[#d4d4d4] bg-white px-4 text-[14px] font-semibold text-[var(--br-700)] hover:bg-[var(--br-25)]">Preuzmi dokumentaciju</a>}
                {!(isCall && open && post.formUrl) && <a href="mailto:info@mtto.gov.ba" className="inline-flex h-11 items-center justify-center gap-2 rounded-[6px] border border-[#d4d4d4] bg-white px-4 text-[14px] font-semibold text-[var(--br-700)] hover:bg-[var(--br-25)]"><Mail01 size={16} />info@mtto.gov.ba</a>}
              </div>
            </div>

            <div className="order-3 self-start rounded-[20px] bg-[var(--br-700)] p-7 text-white lg:col-start-2 lg:row-start-2 lg:p-6">
              <p className="flex items-center gap-2 text-[13px] font-semibold text-[var(--mtto-institution-herzeg-gold)]"><span aria-hidden className="h-px w-5 bg-current" />E-bilten</p>
              <p className="mt-3 text-[18px] leading-7 font-semibold">Novi javni pozivi i rokovi u vašem sandučiću</p>
              <p className="mt-2 text-[13px] leading-5 text-[var(--br-200)]">Jedan e-mail kad se objavi poziv ili istekne rok.</p>
              <form action="/obavijesti" method="get" className="mt-4 flex flex-col gap-3">
                <input type="email" name="email" required aria-label="E-mail za e-bilten" placeholder="Vaša e-mail adresa" className="h-11 rounded-[6px] border border-[var(--br-600)] bg-[var(--br-800)] px-3.5 text-[14px] text-white placeholder:text-[var(--br-300)] focus:border-[var(--mtto-institution-herzeg-gold)] focus:outline-none" />
                <button type="submit" className="inline-flex h-11 items-center justify-center gap-2 rounded-[6px] bg-[var(--mtto-institution-herzeg-gold)] px-4 text-[14px] font-semibold text-[var(--br-900)] hover:brightness-95">Prijavi se<ArrowRight size={16} /></button>
                <p className="text-[12px] text-[var(--br-200)]">Vrste obavijesti birate u sljedećem koraku. <Link href="/zastita-podataka" className="underline underline-offset-2 hover:text-white">Zaštita podataka</Link></p>
              </form>
            </div>
        </div>
      </section>

      {relatedNews.length > 0 && (
        <section className="bg-[var(--br-25)]">
          <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-4 px-5 py-10 lg:gap-12 lg:px-20 lg:py-20">
            <div className="flex items-end justify-between gap-4 border-b border-[#e5e5e5] pb-4 lg:border-0 lg:pb-0">
              <h2 className="text-[24px] leading-8 font-semibold text-[#171717] lg:text-[36px] lg:leading-[44px]">Povezane objave</h2>
              <Link href={related.length ? '/javni-pozivi' : '/vijesti'} className="hidden h-9 items-center rounded-[6px] border border-[#d4d4d4] bg-white px-3.5 text-[14px] font-semibold text-[var(--br-700)] hover:bg-white/60 lg:inline-flex">{related.length ? 'Svi javni pozivi' : 'Sve objave'}</Link>
            </div>
            <div className="hidden grid-cols-3 gap-x-8 gap-y-12 lg:grid">
              {relatedNews.map((p) => <NewsCard key={p.id} href={`/vijesti/${p.slug}`} img={p.coverImage} tag={<BlogTag tone={p.type === 'JAVNI_POZIV' ? 'navy' : 'brand'}>{POST_TYPE[p.type]}</BlogTag>} date={dateCard(p.publishedAt)} title={p.title} text={p.excerpt} />)}
            </div>
            <div className="flex flex-col lg:hidden [&>a:first-child]:border-t-0">
              {relatedNews.map((p) => <NewsRow key={p.id} href={`/vijesti/${p.slug}`} img={p.coverImage} tag={<BlogTag tone={p.type === 'JAVNI_POZIV' ? 'navy' : 'brand'}>{POST_TYPE[p.type]}</BlogTag>} date={dateCard(p.publishedAt)} title={p.title} />)}
            </div>
          </div>
        </section>
      )}
    </>
  );
}

const STATUS_LABEL: Record<string, string> = { NACRT: 'nacrt', NA_ODOBRENJU: 'čeka odobrenje', VRACENO: 'vraćeno na doradu', ZAKAZANO: 'zakazano', OBJAVLJENO: 'objavljeno', POVUCENO: 'povučeno' };
function PreviewBar({ status, expiresAt }: { status?: string; expiresAt?: string | null }) {
  return (
    <div role="status" className="sticky top-0 z-50 border-b border-[#fedf89] bg-[#fffaeb]">
      <Container>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 py-3 text-[14px] leading-5 text-[#7a2e0e]">
          <Eye size={16} className="text-[#dc6803]" />
          <strong className="font-semibold">Pregled prije objave</strong>
          <span>· Ova stranica nije javna{status ? ` (status: ${STATUS_LABEL[status] ?? status})` : ''}.</span>
          {expiresAt && <span>Link važi do {dateTime(expiresAt)}.</span>}
        </p>
      </Container>
    </div>
  );
}
