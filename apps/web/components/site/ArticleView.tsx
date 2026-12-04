import Link from 'next/link';
import { api, apiSafe, type Doc, type PostListItem } from '@/lib/api';
import { renderBody, wordCount } from '@/lib/markdown';
import { dateLong, dateShort, dateTime, daysUntil, fileExt, fileSize, POST_TYPE, DOC_TYPE } from '@/lib/format';
import { Badge, Button, CATEGORY_TONE, Card, CategoryBadge, Container, FeaturedIcon, FileTypeIcon, GRAD, Head, PostCard, Section, Tag } from '@/components/uui';
import { Bell01, Download01, Edit05, Eye, Mail01, Phone, Send01 } from '@untitledui/icons';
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

  const calls = (await apiSafe<{ items: PostListItem[] }>('/posts?type=JAVNI_POZIV&limit=4', { items: [] })).items.filter((p) => p.id !== post.id).slice(0, 3);
  const meta: [string, string][] = [
    ['Objavio', sector],
    ['Objavljeno', post.publishedAt ? dateLong(post.publishedAt) : 'još nije objavljeno'],
    ...(post.publishedAt && dateShort(post.updatedAt) !== dateShort(post.publishedAt) ? [['Ažurirano', dateLong(post.updatedAt)] as [string, string]] : []),
  ];

  return (
    <>
      {preview && <PreviewBar status={post.status} expiresAt={post.previewExpiresAt} />}
    <>
      {/* Figma „Blog post page header“ (208:69029): naslov i uvod, velika fotografija, autor/datum i dijeljenje */}
      <section className="bg-white pt-8 md:pt-16">
        <div className={WRAP}>
          <nav aria-label="Putanja" className="flex flex-wrap items-center gap-2 text-[14px] font-medium text-[#525252]">
            <Link href="/" className="hover:text-[#262626]">Naslovna</Link><span className="text-[#d4d4d4]">/</span>
            <Link href={isCall ? '/javni-pozivi' : '/vijesti'} className="hover:text-[#262626]">{isCall ? 'Javni pozivi' : 'Vijesti'}</Link>
          </nav>
          <div className="mt-8 flex flex-col gap-4 md:mt-10 md:gap-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full bg-[var(--br-50)] py-1 pl-1 pr-3 ring-1 ring-inset ring-[var(--br-200)]">
                <span className="rounded-full bg-white px-2 py-0.5 text-[12px] leading-[18px] font-medium text-[var(--br-700)] ring-1 ring-inset ring-[var(--br-200)]">{post.category || typeLabel}</span>
                <span className="text-[12px] leading-[18px] font-medium text-[var(--br-700)]">{readMin} min čitanja</span>
              </span>
              {post.category && <CategoryBadge name={typeLabel} size="md" />}
              {isCall && <Badge tone={open ? 'success' : 'gray'} size="md" dot>{open ? (left !== null ? `Otvoren · još ${left} dana` : 'Otvoren') : 'Zatvoren'}</Badge>}
              {post.isDemo && <Badge tone="warning" size="md">Demo</Badge>}
            </div>
            <h1 lang={post.translated ? post.lang : 'bs'} className={`text-[30px] leading-[38px] font-semibold tracking-[-0.02em] text-[#171717] ${post.title.length > 110 ? 'md:text-[40px] md:leading-[50px]' : 'md:text-[48px] md:leading-[60px]'}`}>{post.title}</h1>
            {lang === 'en' && !post.translated && <p className="rounded-[8px] bg-[#eff8ff] px-3 py-2 text-[14px] text-[#175cd3] ring-1 ring-inset ring-[#b2ddff]" lang="en">{t('en', 'Ovaj tekst je dostupan samo na bosanskom jeziku.')}</p>}
            {post.excerpt && <p className="max-w-[768px] text-[18px] leading-7 text-[#525252] md:text-[20px] md:leading-[30px]">{post.excerpt}</p>}
          </div>

          {post.coverImage && (
            <figure className="mt-10 md:mt-16">
              <div className="aspect-[16/10] overflow-hidden rounded-[12px] bg-[#f5f5f5] md:aspect-[1216/640]"><img src={post.coverImage} alt="" className="size-full object-cover" /></div>
              <figcaption className="mt-2 text-[12px] text-[#737373]">Foto: MTTO HNK</figcaption>
            </figure>
          )}

          <div className={`flex flex-col gap-6 border-b border-[#e5e5e5] pb-8 md:flex-row md:items-start md:justify-between ${post.coverImage ? 'mt-6 md:mt-8' : 'mt-10 border-t pt-8'}`}>
            <dl className="flex flex-wrap gap-x-12 gap-y-4">
              {meta.map(([k, v]) => (
                <div key={k} className="flex flex-col gap-1 md:gap-3"><dt className="text-[14px] leading-5 font-semibold text-[var(--br-700)]">{k}</dt><dd className="text-[16px] leading-6 font-medium text-[#171717] md:text-[18px] md:leading-7">{v}</dd></div>
              ))}
            </dl>
            {!preview && <ShareButtons url={url} title={post.title} compact />}
          </div>
        </div>
      </section>

      <section className="bg-white pb-16 pt-10 md:pb-24 md:pt-16">
        <div className={`${WRAP} grid gap-12 lg:grid-cols-[minmax(0,720px)_360px] lg:justify-between`}>
          <article className="min-w-0">
            {isCall && post.deadline && (
              <div id="prijava" className="mb-8 flex gap-4 rounded-[12px] bg-[#fffaeb] p-4 ring-1 ring-inset ring-[#fedf89] scroll-mt-28 md:p-5">
                <FeaturedIcon icon={Bell01} size="md" tone={open ? 'warning' : 'error'} />
                <div className="flex min-w-0 flex-col gap-1">
                  <p className="text-[14px] leading-5 font-semibold text-[#171717]">Ključni rokovi: prijave do {dateTime(post.deadline)} h</p>
                  <p className="text-[14px] leading-5 text-[#525252]">{open ? (left !== null ? `Preostalo je ${left} dana. ` : '') : 'Rok je istekao. '}Nepotpune i nepravovremene prijave se ne razmatraju; uslovi su u tekstu poziva i prilozima.</p>
                  {open && post.formUrl && <div className="mt-3"><Button href={post.formUrl} icon={Edit05}>Podnesi prijavu online</Button></div>}
                </div>
              </div>
            )}

            <div className="prose-uui" lang={post.translated ? post.lang : 'bs'} dangerouslySetInnerHTML={{ __html: html }} />

            {post.documents.length > 0 && (
              <div id="dokumenti" className="mt-12 scroll-mt-28">
                <div className="flex items-end justify-between gap-4"><h2 className="text-[24px] leading-8 font-semibold text-[#171717]">Preuzimanje službene dokumentacije</h2><span className="hidden text-[14px] text-[#737373] sm:block">{downloads.toLocaleString('bs-BA')} preuzimanja</span></div>
                <ul className="mt-6 flex flex-col gap-3">
                  {post.documents.map((d) => (
                    <li key={d.id} className="flex flex-col gap-3 rounded-[12px] bg-white p-4 ring-1 ring-inset ring-[#e5e5e5] sm:flex-row sm:items-center">
                      <span className="flex min-w-0 flex-1 items-center gap-3">
                        <FileTypeIcon ext={fileExt(d.fileName)} />
                        <span className="min-w-0"><span className="block truncate text-[16px] font-semibold text-[#171717]">{d.title}{d.isDemo && <Badge tone="warning" className="ml-2">Demo</Badge>}</span><span className="text-[14px] text-[#525252]">{DOC_TYPE[d.docType] ?? d.docType} · {fileSize(d.size)}{d.number ? ` · ${d.number}` : ''}</span></span>
                      </span>
                      <Button href={`/api/documents/${d.id}/file`} variant="secondary" size="sm" icon={Download01} external>Preuzmi {fileExt(d.fileName)}</Button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-12 flex flex-col gap-4 rounded-[12px] bg-[#fafafa] p-5 ring-1 ring-inset ring-[#e5e5e5] md:flex-row md:items-center md:justify-between">
              <div className="flex items-center gap-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-[8px] bg-white text-[#404040] ring-1 ring-inset ring-[#d4d4d4]"><Phone size={20} /></span><div><p className="text-[16px] font-semibold text-[#171717]">Trebate dodatna pojašnjenja?</p><p className="text-[14px] text-[#525252]">{sector} · radnim danima 08:00–16:00</p></div></div>
              <div className="grid shrink-0 gap-2 sm:grid-cols-2 md:ml-auto"><Button href="tel:+38736551823" variant="secondary" size="sm" icon={Phone} className="w-full justify-center sm:w-[184px]">036 551 823</Button><Button href="mailto:info@mtto.gov.ba" size="sm" icon={Mail01} className="w-full justify-center sm:w-[184px]">info@mtto.gov.ba</Button></div>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-[#e5e5e5] pt-6 text-[14px]">
              <span className="font-semibold text-[#525252]">Oznake:</span>
              {[post.category, typeLabel, 'HNK', 'MTTO'].filter(Boolean).map((t) => <Tag key={t} href={`/vijesti?q=${encodeURIComponent(t)}`} dot={CATEGORY_TONE[t]?.dot}>{t}</Tag>)}
            </div>
          </article>

          <aside className="flex flex-col gap-6 lg:sticky lg:top-32 lg:self-start">
            <div className="flex flex-col gap-5 rounded-[16px] bg-[#fafafa] p-6 ring-1 ring-inset ring-[#e5e5e5]">
              <span className="flex size-12 items-center justify-center rounded-[10px] bg-white text-[#404040] shadow-[0_1px_2px_rgba(0,0,0,0.05)] ring-1 ring-inset ring-[#d4d4d4]"><Send01 size={24} /></span>
              <div className="flex flex-col gap-2">
                <p className="text-[18px] leading-7 font-semibold text-[#171717]">E-bilten Ministarstva</p>
                <p className="text-[16px] leading-6 text-[#525252]">Novi javni pozivi, rokovi i javni uvidi na vaš e-mail.</p>
              </div>
              <form action="/obavijesti" method="get" className="flex flex-col gap-3">
                <input type="email" name="email" required aria-label="E-mail za e-bilten" placeholder="Vaša e-mail adresa" className="h-11 rounded-[8px] border-0 bg-white px-3.5 text-[16px] text-[#171717] shadow-[0_1px_2px_rgba(0,0,0,0.05)] ring-1 ring-inset ring-[#d4d4d4] placeholder:text-[#737373] focus:ring-2 focus:ring-[var(--br-300)]" />
                <p className="text-[14px] text-[#525252]">Vrste obavijesti birate u sljedećem koraku. <Link href="/zastita-podataka" className="underline underline-offset-2 hover:text-[#171717]">Zaštita podataka</Link></p>
                <button type="submit" className="inline-flex h-11 items-center justify-center rounded-[8px] bg-[var(--br-600)] px-4 text-[16px] font-semibold text-white shadow-[0_1px_2px_rgba(0,0,0,0.05),inset_0_-2px_0_rgba(0,0,0,0.05),inset_0_0_0_1px_rgba(0,0,0,0.18)] ring-2 ring-inset ring-white/10 hover:bg-[var(--br-700)]">Pretplati se</button>
              </form>
            </div>
            {calls.length > 0 && (
              <Card className="p-5">
                <div className="flex items-center justify-between"><h2 className="text-[16px] font-semibold text-[#171717]">Povezani natječaji</h2><Link href="/javni-pozivi" className="text-[14px] font-semibold text-[var(--br-700)]">Svi pozivi</Link></div>
                <ul className="mt-4 flex flex-col gap-3">
                  {calls.map((c) => { const d = daysUntil(c.deadline); const o = d === null || d >= 0; return (
                    <li key={c.id}><Link href={`/vijesti/${c.slug}`} className="group block rounded-[10px] bg-[#fafafa] p-3 ring-1 ring-inset ring-[#e5e5e5] hover:ring-[var(--br-300)]">
                      <span className="flex items-center justify-between gap-2"><Badge tone={o ? 'success' : 'gray'} dot>{o ? (d !== null ? `Do ${dateShort(c.deadline!)}` : 'Otvoren') : 'Zatvoren'}</Badge>{c.isDemo && <Badge tone="warning">Demo</Badge>}</span>
                      <span className="mt-2 block text-[14px] font-semibold leading-5 text-[#171717] line-clamp-2 group-hover:text-[var(--br-700)]">{c.title}</span>
                    </Link></li>
                  ); })}
                </ul>
              </Card>
            )}
          </aside>
        </div>
      </section>

      {relatedNews.length > 0 && (
        <Section tone="gray">
          <Head k={related.length ? 'Javni pozivi' : 'Vijesti'} t={related.length ? 'Povezani pozivi' : 'Najnovije objave'} action={<Button href="/vijesti" variant="secondary">Sve objave</Button>} />
          <div className="mt-10 grid gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
            {relatedNews.map((p) => <PostCard key={p.id} href={`/vijesti/${p.slug}`} image={p.coverImage} category={p.category || POST_TYPE[p.type]} title={p.title} excerpt={p.excerpt} meta={dateLong(p.publishedAt)} />)}
          </div>
        </Section>
      )}
    </>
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
