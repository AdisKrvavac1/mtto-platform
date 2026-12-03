'use client';
// F4-08: granice zaštićenih područja (GeoJSON) uz zapise registra „zasticena-podrucja“.
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { adminFetch, useCan } from '@/lib/adminApi';
import { dateShort } from '@/lib/format';
import { Badge, Card, CardHeader, EmptyState, Field, PageTitle, btnPrimary, btnSecondary, input, td, th, tr, useToast } from '@/components/admin/ui';
import { Edit05, LinkExternal01, Trash01, UploadCloud02, Globe04 } from '@untitledui/icons';

type Row = { id: string; naziv: string; kategorija: string | null; lat: number | null; lng: number | null; status: string; registryId: string; vertices: number | null; source: string | null; boundaryUpdatedAt: string | null };

export default function ProtectedAreasAdmin() {
  const toast = useToast();
  const canWrite = useCan('registri', 'write');
  const canDelete = useCan('registri', 'delete');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [target, setTarget] = useState<Row | null>(null);
  const [source, setSource] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const fileIn = useRef<HTMLInputElement>(null);
  const load = () => adminFetch<Row[]>('/admin/protected-areas').then(setRows).catch((e) => toast.err(e.message));
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function upload(e: React.FormEvent) {
    e.preventDefault();
    if (!target || !file) return;
    if (file.size > 8 * 1024 * 1024) return toast.err('Datoteka je veća od 8 MB. Pojednostavite geometriju.');
    setBusy(true);
    try {
      const r = await adminFetch<{ vertices: number }>(`/admin/protected-areas/${target.id}/boundary`, { method: 'POST', body: JSON.stringify({ geojson: await file.text(), source }) });
      toast.ok(`Granica učitana (${r.vertices} tačaka)`); setTarget(null); setFile(null); setSource(''); load();
    } catch (x: any) { toast.err(x.message); } finally { setBusy(false); }
  }
  async function remove(r: Row) {
    if (!confirm(`Ukloniti granicu za „${r.naziv}“? Područje ostaje na karti kao tačka.`)) return;
    try { await adminFetch(`/admin/protected-areas/${r.id}/boundary`, { method: 'DELETE' }); toast.ok('Granica uklonjena'); load(); } catch (x: any) { toast.err(x.message); }
  }

  const regId = rows?.[0]?.registryId;
  return (
    <>
      <PageTitle kicker="Granice zaštićenih područja na javnoj karti. Podaci o području (kategorija, akt, upravljač) uređuju se u registru." crumbs={['Zaštićena područja']} title="Zaštićena područja">
        <a href="/api/protected-areas.geojson" target="_blank" className={btnSecondary}><Globe04 />GeoJSON sloj</a>
        {regId && <Link href={`/admin/registri/${regId}`} className={btnPrimary}><Edit05 />Uredi u registru</Link>}
      </PageTitle>
      <Card className="overflow-hidden">
        {!rows ? <div className="m-6 h-40 animate-pulse rounded-[12px] bg-[#f5f5f5]" /> : rows.length === 0 ? <EmptyState icon={Globe04} title="Registar zaštićenih područja je prazan" /> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[760px]">
            <thead><tr><th className={th}>Područje</th><th className={th}>Na karti</th><th className={th}>Izvor granice</th><th className={th}></th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.id} className={tr}>
                <td className={td}><span className="font-medium text-[#171717]">{r.naziv}</span>{r.kategorija && <span className="block text-[12px] text-[#737373]">{r.kategorija}</span>}</td>
                <td className={td}>{r.vertices ? <Badge tone="success" dot>Granica · {r.vertices} tačaka</Badge> : r.lat != null ? <Badge tone="gray" dot>Samo tačka</Badge> : <Badge tone="warning" dot>Nema lokacije</Badge>}</td>
                <td className={td}>{r.source ? <>{r.source}<span className="block text-[12px] text-[#737373]">{dateShort(r.boundaryUpdatedAt)}</span></> : '—'}</td>
                <td className={`${td} text-right`}>
                  <span className="inline-flex gap-2">
                    <a href={`/registri/zasticena-podrucja/${r.id}`} target="_blank" className={btnSecondary} aria-label={`${r.naziv} na portalu`}><LinkExternal01 /></a>
                    {canWrite && <button type="button" className={btnSecondary} onClick={() => { setTarget(r); setSource(r.source ?? ''); setFile(null); }}><UploadCloud02 />{r.vertices ? 'Zamijeni' : 'Učitaj granicu'}</button>}
                    {canDelete && r.vertices ? <button type="button" className={btnSecondary} aria-label="Ukloni granicu" onClick={() => remove(r)}><Trash01 /></button> : null}
                  </span>
                </td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </Card>
      {target && (
        <Card className="mt-6">
          <CardHeader title={`Granica: ${target.naziv}`} description="GeoJSON s poligonom (Polygon, MultiPolygon, Feature ili FeatureCollection) u WGS84 (EPSG:4326). Shapefile ili KML pretvorite u GeoJSON, npr. u QGIS-u." />
          <form onSubmit={upload} className="space-y-4 px-6 pb-6">
            <Field label="Datoteka" required>
              <div className="flex items-center gap-3"><button type="button" className={btnSecondary} onClick={() => fileIn.current?.click()}><UploadCloud02 />Odaberi .geojson</button><span className="text-[14px] text-[#525252]">{file ? `${file.name} (${Math.round(file.size / 1024)} KB)` : 'Nije odabrana'}</span></div>
              <input ref={fileIn} type="file" accept=".geojson,.json,application/geo+json,application/json" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            </Field>
            <Field label="Izvor granice" required hint="Odakle je granica, npr. „Prostorni plan HNK, 2026.“ ili broj akta o proglašenju."><input className={input} value={source} onChange={(e) => setSource(e.target.value)} /></Field>
            <div className="flex justify-end gap-2"><button type="button" className={btnSecondary} onClick={() => setTarget(null)}>Odustani</button><button className={btnPrimary} disabled={busy || !file || source.trim().length < 3}>{busy ? 'Učitavam…' : 'Učitaj'}</button></div>
          </form>
        </Card>
      )}
      {toast.node}
    </>
  );
}
