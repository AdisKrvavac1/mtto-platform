import { PageHero } from '@/components/uui';
import { Note, PlaceCard, Sub } from '@/components/home/D';
import { FALLBACK, listAlbums, mediaUrl } from '@/lib/albums';

export const metadata = { title: 'Foto albumi' };
export const dynamic = 'force-dynamic';

/** Popis albuma u stilu Pravca D (kartice destinacije kao „Ostali albumi“ na 07b). */
export default async function Page() {
  const albums = await listAlbums();
  const extra = Object.entries(FALLBACK).filter(([slug]) => !albums.some((a) => a.slug === slug));
  return (
    <>
      <PageHero crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Turizam i baština', href: '/turizam-i-bastina' }, { label: 'Foto albumi' }]} eyebrow="Multimedija" title="Foto albumi" search={{ action: '/pretraga', placeholder: 'Pretraži albume' }}>
        Fotografije destinacija, zaštićenih područja i događaja Ministarstva. Uz svaku fotografiju naveden je autor i licenca.
      </PageHero>
      <Sub eyebrow="Albumi" title="Svi albumi">
        {albums.length + extra.length === 0 ? <Note>Albumi još nisu objavljeni.</Note> : (
          <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
            {albums.map((a) => <PlaceCard key={a.slug} href={`/foto-albumi/${a.slug}`} img={a.coverId ? mediaUrl(a.coverId) : null} kicker={`${a.photoCount} fotografija`} title={a.title} text={a.place || 'Foto album Ministarstva'} />)}
            {extra.map(([slug, f]) => <PlaceCard key={slug} href={`/foto-albumi/${slug}`} img={f.img} kicker="Foto album" title={f.title} text={f.place} />)}
          </div>
        )}
      </Sub>
    </>
  );
}
