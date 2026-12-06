'use client';
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { adminFetch, useCan } from '@/lib/adminApi';
import { EmptyState, FormField, PageTitle, Panel, RowMenu, Tabs, Toolbar, btnPrimary, btnSecondary, input, useToast } from '@/components/admin/ui';
import { ArrowUpRight, Eye, InfoCircle, Map01, Trash01 } from '@untitledui/icons';
import { LAYERS } from '@/components/site/MapView';
import type { MapPoint } from '@/lib/api';

const LocationPicker = dynamic(() => import('@/components/admin/LocationPicker'), { ssr: false, loading: () => <div className="h-[420px] rounded-lg bg-cm-hover animate-pulse" /> });

type Loc = { id: string; name: string; layer: MapPoint['layer']; description: string; lat: number; lng: number; link: string | null };
const EMPTY = { name: '', layer: 'TURIZAM' as MapPoint['layer'], description: '', lat: null as number | null, lng: null as number | null, link: '' };

export default function MapAdmin() {
  const canEdit = useCan('registri', 'write');
  const [rows, setRows] = useState<Loc[]>([]);
  const [f, setF] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [key, setKey] = useState(0);
  const toast = useToast();
  const load = () => adminFetch<Loc[]>('/admin/locations').then(setRows).catch((e) => toast.err(e.message));
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (f.lat === null) { toast.err('Kliknite na mapu da postavite lokaciju'); return; }
    setBusy(true);
    try {
      await adminFetch('/admin/locations', { method: 'POST', body: JSON.stringify(f) });
      toast.ok('Lokacija je objavljena na javnoj mapi');
      setF(EMPTY);
      setKey((k) => k + 1);
      load();
    } catch (e: any) { toast.err(e.message); } finally { setBusy(false); }
  }

  async function remove(l: Loc) {
    if (!confirm(`Ukloniti „${l.name}” s mape?`)) return;
    try { await adminFetch(`/admin/locations/${l.id}`, { method: 'DELETE' }); toast.ok('Lokacija uklonjena'); load(); } catch (e: any) { toast.err(e.message); }
  }

  const [layer, setLayer] = useState<'' | MapPoint['layer']>('');
  const list = rows.filter((l) => !layer || l.layer === layer);
  const n = (k: MapPoint['layer']) => rows.filter((l) => l.layer === k).length;

  return (
    <>
      <PageTitle list title="Lokacije na karti" kicker="Turističke lokacije, zaštićena područja i projekti na javnoj karti." />
      <Toolbar tabs={<Tabs<'' | MapPoint['layer']> value={layer} onChange={setLayer} items={[{ value: '', label: 'Sve', count: rows.length }, ...(['TURIZAM', 'ZASTICENO', 'PROJEKT'] as const).map((k) => ({ value: k, label: LAYERS[k].label, count: n(k) }))]} />}>
        <a href="/mapa" target="_blank" rel="noopener" className={btnSecondary}><ArrowUpRight />Javna karta</a>
      </Toolbar>
      <div className="grid items-start gap-[var(--cm-razmak-sekcija)] lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex min-w-0 flex-col gap-[var(--cm-razmak-sekcija)]">
          <div>
            <div className="overflow-hidden rounded-cm-c border border-cm-ob bg-cm-pov"><LocationPicker key={key} lat={f.lat} lng={f.lng} height={420} onChange={(lat, lng) => setF((s) => ({ ...s, lat, lng }))} /></div>
            <p className="mt-2 text-[12px] leading-[18px] text-cm-t3">Kliknite na kartu da postavite lokaciju; tačku možete i povući.</p>
          </div>
          <Panel title={`Ručno unesene lokacije · ${list.length}`} className="!gap-1">
            {list.length === 0 ? <EmptyState icon={Map01} title="Nema lokacija">Dodajte prvu lokaciju na karti.</EmptyState> : (
              <ul className="flex flex-col">
                {list.map((l) => (
                  <li key={l.id} className="flex items-center gap-3 rounded-cm-k px-2 py-2.5 hover:bg-cm-hover">
                    <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: LAYERS[l.layer]?.color }} />
                    <span className="min-w-0 flex-1"><span className="block truncate text-[14px] leading-5 font-medium text-cm-t1">{l.name}</span><span className="block truncate text-[12px] leading-[18px] text-cm-t3">{LAYERS[l.layer]?.label}{l.description ? ` · ${l.description}` : ''}</span></span>
                    {canEdit && <RowMenu label={`Radnje: ${l.name}`} items={[{ label: 'Pogledaj na javnoj karti', icon: Eye, href: '/mapa', external: true }, { label: 'Ukloni s karte', icon: Trash01, danger: true, onClick: () => remove(l) }]} />}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
        <form onSubmit={save} className="lg:sticky lg:top-0">
          <Panel title="Dodaj lokaciju" sub={f.lat !== null ? `${f.lat}° N, ${f.lng}° E` : 'Lokacija nije postavljena'}>
            <FormField label="Naziv" required><input className={input} value={f.name} placeholder="Naziv lokacije" onChange={(e) => setF({ ...f, name: e.target.value })} required /></FormField>
            <FormField label="Sloj"><select className={input} value={f.layer} onChange={(e) => setF({ ...f, layer: e.target.value as MapPoint['layer'] })}>{(['TURIZAM', 'ZASTICENO', 'PROJEKT'] as const).map((k) => <option key={k} value={k}>{LAYERS[k].label}</option>)}</select></FormField>
            <FormField label="Opis"><input className={input} value={f.description} placeholder="Kratak opis za oblačić na karti" onChange={(e) => setF({ ...f, description: e.target.value })} /></FormField>
            <FormField label="Link na detalje" hint="Opcionalno"><input className={input} value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} placeholder="/vijesti/… ili https://…" /></FormField>
            <button className={`${btnPrimary} w-full`} disabled={busy || !canEdit} title={canEdit ? undefined : 'Vaša uloga ne može dodavati lokacije'}><Map01 />Objavi na karti</button>
            <div className="flex gap-2.5 rounded-cm-k border border-cm-in-ob bg-cm-in-bg p-3.5">
              <InfoCircle size={18} className="mt-px shrink-0 text-cm-in" />
              <div><p className="text-[14px] leading-5 font-semibold text-cm-t1">Automatske lokacije</p><p className="mt-1 text-[12px] leading-[18px] text-cm-t2">Okolišne dozvole i ugostiteljski objekti pojavljuju se na karti automatski, iz svojih registara.</p></div>
            </div>
          </Panel>
        </form>
      </div>
      {toast.node}
    </>
  );
}
