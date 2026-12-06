import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Card, Container, FeaturedIcon, HB1, HB2, HB2L, Head, PageHero } from '@/components/uui';
import { Camera01, Map01 } from '@untitledui/icons';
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
        eyebrow={a?.place || fb?.place || 'Foto album'}
        title={title}
        actions={isArea ? <><Link href="/mapa" className={HB1}><Map01 size={20} />Prikaži na karti</Link><Link href="/zastita-okolisa#podrucja" className={HB2}>Zaštićena područja</Link></> : undefined}
      >
        {a?.description || fb?.description}
      </PageHero>

      <section className="bg-white py-16 md:py-20">
        <Container>
          <Head k="Galerija" t={photos.length ? `${photos.length} fotografija` : 'Naslovna fotografija'} s={photos.length ? 'Autor i licenca navedeni su uz svaku fotografiju. Za preuzimanje u punoj rezoluciji obratite se Ministarstvu.' : 'Ostale fotografije Ministarstvo dodaje kroz CMS.'} action={<ShareButtons url={`https://mtto-platform.onrender.com/foto-albumi/${slug}`} title={`Foto album: ${title}`} compact />} />
          {photos.length ? (
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {photos.map((p, i) => (
                <figure key={p.id}>
                  <a href={mediaUrl(p.id)} target="_blank" className="group block overflow-hidden rounded-[16px]"><img src={mediaUrl(p.id)} alt={p.alt} loading={i > 2 ? 'lazy' : undefined} className="aspect-[4/3] w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" /></a>
                  <figcaption className="mt-2 text-[14px] text-[#525252]">{p.caption && <span className="block text-[#171717]">{p.caption}</span>}<span className="text-[12px] text-[#737373]">{credit(p)}</span></figcaption>
                </figure>
              ))}
            </div>
          ) : fb ? (
            <figure className="mt-10"><img src={fb.img} alt={fb.alt} className="max-h-[560px] w-full rounded-[16px] object-cover" /><figcaption className="mt-2 text-[12px] text-[#737373]">Foto: MTTO HNK</figcaption></figure>
          ) : <p className="mt-10 text-[16px] text-[#525252]">Album još nema fotografija.</p>}
        </Container>
      </section>

      <section className="bg-[#fafafa] py-16 md:py-20">
        <Container className="grid gap-6 lg:grid-cols-[1fr_380px]">
          <div>
            <Head k="Albumi" t="Ostali albumi" action={<Link href="/foto-albumi" className={HB2L}>Svi albumi</Link>} />
            {others.length ? (
              <ul className="mt-8 grid gap-6 md:grid-cols-3">
                {others.map((o) => (
                  <li key={o.slug}><Link href={`/foto-albumi/${o.slug}`} className="group block"><Card className="uui-lift overflow-hidden"><div className="aspect-[16/10] overflow-hidden bg-white">{o.coverId && <img src={mediaUrl(o.coverId)} alt="" className="size-full object-cover" />}</div><div className="p-4"><h3 className="text-[16px] font-semibold text-[#171717]">{o.title}</h3><p className="text-[12px] text-[#737373]">{o.photoCount} fotografija</p></div></Card></Link></li>
                ))}
              </ul>
            ) : <p className="mt-8 text-[14px] text-[#525252]">Drugi albumi još nisu objavljeni.</p>}
          </div>
          <Card className="self-start p-6">
            <FeaturedIcon icon={Camera01} tone="brand" size="md" ripple={false} />
            <h3 className="mt-5 text-[18px] font-semibold text-[#171717]">Fotografije za medije</h3>
            <p className="mt-2 text-[14px] text-[#525252]">Za fotografije u punoj rezoluciji i izjave obratite se službi za odnose s javnošću.</p>
            <p className="mt-4 text-[14px] font-semibold text-[#171717]">036 552 922 · ministar@mtto.gov.ba</p>
          </Card>
        </Container>
      </section>
    </>
  );
}
