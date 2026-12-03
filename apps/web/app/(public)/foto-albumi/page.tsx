import Link from 'next/link';
import { Card, Container, PageHero } from '@/components/uui';
import { Image01 } from '@untitledui/icons';
import { FALLBACK, listAlbums, mediaUrl } from '@/lib/albums';

export const metadata = { title: 'Foto albumi' };
export const dynamic = 'force-dynamic';

export default async function Page() {
  const albums = await listAlbums();
  const extra = Object.entries(FALLBACK).filter(([slug]) => !albums.some((a) => a.slug === slug));
  return (
    <>
      <PageHero crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Turizam i baština', href: '/turizam-i-bastina' }, { label: 'Foto albumi' }]} eyebrow="Multimedija" title="Foto albumi">
        Fotografije destinacija, zaštićenih područja i događaja Ministarstva. Uz svaku fotografiju naveden je autor i licenca.
      </PageHero>
      <section className="bg-white py-16 md:py-20">
        <Container>
          {albums.length + extra.length === 0 ? <p className="text-[16px] text-[#525252]">Albumi još nisu objavljeni.</p> : (
            <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {albums.map((a) => (
                <li key={a.slug}><Link href={`/foto-albumi/${a.slug}`} className="group block h-full"><Card className="uui-lift h-full overflow-hidden">
                  <div className="flex aspect-[16/10] items-center justify-center overflow-hidden bg-[#fafafa]">{a.coverId ? <img src={mediaUrl(a.coverId)} alt="" className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.05]" /> : <Image01 size={28} className="text-[#a3a3a3]" />}</div>
                  <div className="p-5"><h2 className="text-[18px] font-semibold text-[#171717] group-hover:text-[var(--br-700)]">{a.title}</h2><p className="mt-1 text-[14px] text-[#525252]">{[a.place, `${a.photoCount} fotografija`].filter(Boolean).join(', ')}</p></div>
                </Card></Link></li>
              ))}
              {extra.map(([slug, f]) => (
                <li key={slug}><Link href={`/foto-albumi/${slug}`} className="group block h-full"><Card className="uui-lift h-full overflow-hidden">
                  <div className="aspect-[16/10] overflow-hidden"><img src={f.img} alt="" className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.05]" /></div>
                  <div className="p-5"><h2 className="text-[18px] font-semibold text-[#171717] group-hover:text-[var(--br-700)]">{f.title}</h2><p className="mt-1 text-[14px] text-[#525252]">{f.place}</p></div>
                </Card></Link></li>
              ))}
            </ul>
          )}
        </Container>
      </section>
    </>
  );
}
