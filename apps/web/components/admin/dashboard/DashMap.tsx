'use client';
// Karta na kontrolnoj ploči: prijave građana u periodu i okolišne dozvole koje ističu (MapLibre, kao karta portala).
import { useEffect, useRef } from 'react';
import { esc, mountMap } from '@/lib/map';

export type Place = { id: string; kind: 'PRIJAVA' | 'DOZVOLA'; title: string; sub: string; lat: number; lng: number; href: string };
export const PLACE: Record<Place['kind'], { label: string; color: string }> = { PRIJAVA: { label: 'Prijava građana', color: '#f04438' }, DOZVOLA: { label: 'Dozvola ističe', color: 'var(--br-600)' } };

export default function DashMap({ places }: { places: Place[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const st = useRef<{ map?: any; ml?: any; markers: any[] }>({ markers: [] });
  useEffect(() => {
    if (!ref.current) return;
    const dispose = mountMap(ref.current, { center: [17.8, 43.33], zoom: 8, scrollZoom: false, label: 'Karta prijava i dozvola' }, ({ ml, map }) => { st.current.map = map; st.current.ml = ml; draw(); });
    return () => { st.current = { markers: [] }; dispose(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  function draw() {
    const { map, ml } = st.current; if (!map || !ml) return;
    st.current.markers.forEach((m) => m.remove()); st.current.markers = [];
    for (const p of places) {
      const el = document.createElement('a');
      el.href = p.href; el.setAttribute('aria-label', `${PLACE[p.kind].label}: ${p.title}`);
      el.style.cssText = `display:block;width:14px;height:14px;border-radius:9999px;background:${PLACE[p.kind].color};border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.3)`;
      const popup = new ml.Popup({ offset: 12, maxWidth: '260px' }).setHTML(`<div style="font:14px Inter,system-ui"><div style="font-size:12px;color:${PLACE[p.kind].color};font-weight:600">${esc(PLACE[p.kind].label)}</div><div style="font-weight:600;color:#171717">${esc(p.title)}</div><div style="color:#525252">${esc(p.sub)}</div></div>`);
      el.addEventListener('mouseenter', () => popup.setLngLat([p.lng, p.lat]).addTo(map));
      el.addEventListener('mouseleave', () => popup.remove());
      st.current.markers.push(new ml.Marker({ element: el }).setLngLat([p.lng, p.lat]).addTo(map));
    }
  }
  useEffect(draw, [places]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={ref} className="relative h-[360px] w-full overflow-hidden rounded-b-[12px] bg-[#f5f5f5]" />;
}
