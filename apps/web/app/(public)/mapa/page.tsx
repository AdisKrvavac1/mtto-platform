import { apiSafe, type MapPoint } from '@/lib/api';
import { Container, PageHero } from '@/components/uui';
import Link from 'next/link';
import MapSection from '@/components/site/MapSection';
import type { AreaCollection } from '@/components/site/MapView';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Interaktivna mapa' };

export default async function MapPage() {
  const [points, all] = await Promise.all([apiSafe<MapPoint[]>('/map', []), apiSafe<AreaCollection>('/protected-areas.geojson', { type: 'FeatureCollection', features: [] })]);
  const areas: AreaCollection = { type: 'FeatureCollection', features: all.features.filter((f) => f.properties.granica) };
  const n = (k: string) => String(points.filter((p) => p.layer === k).length);
  return (
    <>
      <PageHero crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Interaktivna mapa' }]} eyebrow="Geoportal MTTO" title="Interaktivna mapa kantona"
        stats={[{ label: 'Lokacija na karti', value: String(points.length) }, { label: 'Turističke lokacije', value: n('TURIZAM') }, { label: 'Zaštićena područja', value: n('ZASTICENO') }, { label: 'Okolišne dozvole', value: n('DOZVOLA') }]}>
        Zaštićena područja, turističke lokacije, projekti Ministarstva i izdane okolišne dozvole. Slojeve uključujete i isključujete iznad mape.
      </PageHero>
      <section className="bg-white py-12 md:py-16">
        <Container>
          <MapSection points={points} height={640} title={false} areas={areas} />
          <p className="mt-4 text-[14px] text-[#525252]">{areas.features.length ? `Granice su ucrtane za ${areas.features.length === 1 ? 'jedno zaštićeno područje' : `${areas.features.length} zaštićena područja`}; ostala su prikazana tačkom dok Ministarstvo ne dostavi službene granice.` : 'Zaštićena područja su prikazana tačkom; granice se ucrtavaju kad Ministarstvo dostavi službene prostorne podatke.'} Sloj je dostupan i kao <a href="/api/protected-areas.geojson" className="font-semibold text-[var(--br-700)] hover:underline">GeoJSON</a>, a podaci u <Link href="/registri/zasticena-podrucja" className="font-semibold text-[var(--br-700)] hover:underline">registru zaštićenih područja</Link>.</p>
        </Container>
      </section>
    </>
  );
}
