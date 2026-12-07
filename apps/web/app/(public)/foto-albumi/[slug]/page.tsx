import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHero } from '@/components/uui';
import { Note, Photo, PlaceCard, Sub } from '@/components/home/D';
import ShareButtons from '@/components/uui/ShareButtons';
import { FALLBACK, getAlbum, listAlbums, mediaUrl, type AlbumPhoto } from '@/lib/albums';

export const dynamic = 'force-dynamic';

type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P) {
  const { slug } = await params;
  const a = await getAlbum(slug);
  const t = a?.title ?? FALLBACK[slug]?.title;
  return { title: t ? `Foto album: ${t}` : 'Foto album' };
}

const credit = (p: AlbumPhoto) => [p.author && `Foto: ${p.author}`, p.license].filter(Boolean).join(', ');

export default async function Page({ params }: P) {
  const { slug } = await params;
  const [a, all] = await Promise.all([getAlbum(slug), listAlbums()]);
  const fb = FALLBACK[slug];
  if (!a && !fb) notFound();
  const title = a?.title ?? fb!.title;
  const photos = a?.photos ?? [];
  const others = all.filter((x) => x.slug !== slug).slice(0, 3);
  const isArea = slug === 'hutovo-blato' || a?.sector === 'Zaštita okoliša';

  return (
    <>
      <PageHero
        crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Foto albumi', href: '/foto-albumi' }, { label: title }]}
        eyebrow={`Foto album${a?.place || fb?.place ? ` · ${a?.place || fb?.place}` : ''}`}
        title={title}
        search={{ action: '/pretraga', placeholder: 'Pretraži albume' }}
        actions={isArea ? <Link href="/zastita-okolisa#podrucja">Zaštićena područja</Link> : <Link href="/foto-albumi">Svi albumi</Link>}
      >
        {a?.description || fb?.description}
      </PageHero>

      {/* 04 · Galerija (Figma 320:88192) */}
      <section className="bg-white">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-3 py-14 lg:gap-10 lg:px-20 lg:py-24">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex max-w-[840px] flex-col gap-3">
              <p className="text-[14px] leading-5 font-semibold text-[var(--br-600)]">Galerija</p>
              <h2 className="text-[30px] leading-[38px] font-semibold text-[#171717] lg:text-[36px] lg:leading-[44px]">{photos.length ? `${photos.length} fotografija` : 'Naslovna fotografija'}</h2>
              <p className="text-[16px] leading-6 text-[#525252] lg:text-[18px] lg:leading-7">{photos.length ? 'Autor i licenca navedeni su uz svaku fotografiju. Za preuzimanje u punoj rezoluciji obratite se Ministarstvu.' : 'Ostale fotografije Ministarstvo dodaje kroz CMS.'}</p>
            </div>
            <ShareButtons url={`https://mtto-platform.onrender.com/foto-albumi/${slug}`} title={`Foto album: ${title}`} mini />
          </div>
          {photos.length ? (
            <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
              {photos.map((p, i) => (
                <figure key={p.id} className="flex flex-col gap-2">
                  <a href={mediaUrl(p.id)} target="_blank" rel="noopener" aria-label={`${p.alt || `Fotografija ${i + 1}`} — puna veličina (novi prozor)`} className="group block overflow-hidden rounded-[20px]"><img src={mediaUrl(p.id)} alt={p.alt} loading={i > 2 ? 'lazy' : undefined} className="aspect-[4/3] w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" /></a>
                  <figcaption className="text-[14px] leading-5 text-[#525252]">{[p.caption, credit(p)].filter(Boolean).join(' · ')}</figcaption>
                </figure>
              ))}
            </div>
          ) : fb ? (
            <figure className="flex flex-col gap-2"><Photo src={fb.img} alt={fb.alt} className="h-[240px] rounded-[20px] lg:h-[360px]" /><figcaption className="text-[14px] leading-5 text-[#525252]">{fb.alt} · Foto: MTTO HNK</figcaption></figure>
          ) : <Note>Album još nema fotografija.</Note>}
        </div>
      </section>

      {/* 05 · Ostali albumi */}
      <Sub bg="bg-[var(--br-25)]" eyebrow="Albumi" title="Ostali albumi" acts={[{ label: 'Svi albumi', href: '/foto-albumi', v: 'secondary', arrow: true }]}>
        {others.length ? (
          <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
            {others.map((o) => <PlaceCard key={o.slug} href={`/foto-albumi/${o.slug}`} img={o.coverId ? mediaUrl(o.coverId) : null} kicker={`${o.photoCount} fotografija`} title={o.title} text="Foto album Ministarstva" />)}
          </div>
        ) : <Note>Drugi albumi još nisu objavljeni.</Note>}
      </Sub>

      {/* 06 · Fotografije za medije */}
      <Sub bg="bg-[#f5f5f5]" gap="gap-6" eyebrow="Odnosi s javnošću" title="Fotografije za medije" text="Za fotografije u punoj rezoluciji i izjave obratite se službi za odnose s javnošću." acts={[{ label: '036 552 922', href: 'tel:+38736552922', v: 'primary', arrow: true }, { label: 'ministar@mtto.gov.ba', href: 'mailto:ministar@mtto.gov.ba', v: 'secondary' }]} />
    </>
  );
}
