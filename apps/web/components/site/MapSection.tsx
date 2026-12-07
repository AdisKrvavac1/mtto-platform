'use client';
import dynamic from 'next/dynamic';
import { Map01 } from '@untitledui/icons';
import type { MapPoint } from '@/lib/api';
import type { AreaCollection } from './MapView';

const MapView = dynamic(() => import('./MapView'), {
  ssr: false,
  loading: () => <div className="h-[520px] rounded-[20px] bg-[var(--br-25)] animate-pulse" />,
});

export default function MapSection({ points, height = 520, compact = false, title = true, fill = false, areas, bare = false }: { points: MapPoint[]; height?: number; compact?: boolean; title?: boolean; fill?: boolean; areas?: AreaCollection; bare?: boolean }) {
  return (
    <div className={fill ? 'flex h-full flex-col' : 'space-y-4'}>
      {title && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-10 h-10 rounded-[8px] bg-[var(--br-700)] text-white flex items-center justify-center"><Map01 size={22} /></span>
            <div>
              <h3 className="text-[18px] leading-7 font-semibold text-[var(--br-800)]">Interaktivna mapa kantona</h3>
              <p className="text-[14px] leading-5 text-[#525252]">Lokacije se unose u CMS-u i odmah pojavljuju na mapi</p>
            </div>
          </div>
        </div>
      )}
      <MapView points={points} height={height} compact={compact} fill={fill} areas={areas} bare={bare} />
    </div>
  );
}
