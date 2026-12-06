import Link from 'next/link';
import { apiSafe, type MapPoint } from '@/lib/api';
import { BlogTag, PageHero } from '@/components/uui';
import { BottomActs, Note, Stats, Sub } from '@/components/home/D';
import MapSection from '@/components/site/MapSection';
import type { AreaCollection } from '@/components/site/MapView';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Interaktivna mapa' };

/** 08f GIS karta (Figma 330:95589 / 330:96151). */
export default async function MapPage() {
  const [points, all] = await Promise.all([apiSafe<MapPoint[]>('/map', []), apiSafe<AreaCollection>('/protected-areas.geojson', { type: 'FeatureCollection', features: [] })]);
  const areas: AreaCollection = { type: 'FeatureCollection', features: all.features.filter((f) => f.properties.granica) };
  const n = (k: string) => String(points.filter((p) => p.layer === k).length);
  return (
    <>
      <PageHero crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Zaštita okoliša', href: '/zastita-okolisa' }, { label: 'GIS karta' }]} eyebrow="Geoportal MTTO" title="Interaktivna mapa kantona"
        search={{ action: '/pretraga', placeholder: 'Pretraži lokaciju na karti' }}
        actions={<Link href="/registri/zasticena-podrucja">Registar zaštićenih područja</Link>}>
        Zaštićena područja, turističke lokacije, projekti Ministarstva i izdane okolišne dozvole. Slojeve uključujete i isključujete iznad mape.
      </PageHero>
      <Sub gap="gap-6">
        <Stats items={[[String(points.length), 'Lokacija na karti'], [n('TURIZAM'), 'Turističke lokacije'], [n('ZASTICENO'), 'Zaštićena područja'], [n('DOZVOLA'), 'Okolišne dozvole']]} />
        <div className="overflow-hidden rounded-[24px]"><MapSection points={points} height={680} title={false} areas={areas} /></div>
        <span className="self-start"><BlogTag tone="neutral">© OpenStreetMap · {points.length} lokacija</BlogTag></span>
        <Note>{areas.features.length ? `Granice su ucrtane za ${areas.features.length === 1 ? 'jedno zaštićeno područje' : `${areas.features.length} zaštićena područja`}; ostala su prikazana tačkom dok Ministarstvo ne dostavi službene granice.` : 'Zaštićena područja su prikazana tačkom; granice se ucrtavaju kad Ministarstvo dostavi službene prostorne podatke.'}</Note>
        <BottomActs acts={[{ label: 'Preuzmi GeoJSON', href: '/api/protected-areas.geojson', v: 'primary', arrow: true }, { label: 'Registar zaštićenih područja', href: '/registri/zasticena-podrucja', v: 'secondary' }]} />
      </Sub>
    </>
  );
}
