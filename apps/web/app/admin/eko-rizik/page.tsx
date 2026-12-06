'use client';
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { adminFetch } from '@/lib/adminApi';
import { Avatar, Badge, Card, CardHeader, EmptyState, Field, MetricCard, MobileCard, PageTitle, Pagination, Panel, RowMenu, TableCard, Tabs, Toolbar, btnPrimary, btnSecondary, iconBtn, input, td, th, tr, useToast } from '@/components/admin/ui';
import type { MapPoint } from '@/lib/api';
import { ArrowUpRight, InfoCircle, AlertTriangle, Edit01, Eye, EyeOff, Globe01, LayersThree01, MarkerPin02, Plus, ReverseLeft, Save01, Trash01 } from '@untitledui/icons';
import { LS_STATUS, REPORT_STATUS, fmtTime, type Landslide } from '@/lib/risk';
import { ReportPhotos, ReportPublish } from '@/components/admin/EcoReportReview';
import { AirImport, SourcesPanel } from '@/components/admin/SourcesPanel';

const MapSection = dynamic(() => import('@/components/site/MapSection'), { ssr: false });
const LocationPicker = dynamic(() => import('@/components/admin/LocationPicker'), { ssr: false, loading: () => <div className="h-[320px] rounded-lg bg-cm-hover animate-pulse" /> });

const MUNICIPALITIES = ['Čapljina', 'Čitluk', 'Jablanica', 'Konjic', 'Mostar', 'Neum', 'Prozor-Rama', 'Ravno', 'Stolac'];
const KIND: Record<string, string> = { POZAR: 'Požar ili dim', DEPONIJA: 'Divlja deponija', VODA: 'Zagađenje vode', ZRAK: 'Zrak / mirisi', KLIZISTE: 'Klizište / odron', POPLAVA: 'Poplava / bujica', SJECA: 'Nelegalna sječa', OSTALO: 'Ostalo' };
type Report = { id: string; code: string; kind: string; municipality: string; location: string; lat: number | null; lng: number | null; description: string; contactName: string | null; contactEmail: string | null; status: string; isPublic: boolean; note: string; publicNote: string; photosPublic: boolean; photos: string[]; createdAt: string };
const BLANK = { id: '', name: '', municipality: 'Mostar', status: 'AKTIVNO', risk: 2, description: '', source: '', lat: null as number | null, lng: null as number | null };

export default function RiskAdmin() {
  const [tab, setTab] = useState<'prijave' | 'klizista' | 'izvori' | 'zrak'>('prijave');
  const [ls, setLs] = useState<Landslide[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [f, setF] = useState(BLANK);
  const [pk, setPk] = useState(0);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const load = () => Promise.all([adminFetch<Landslide[]>('/admin/landslides').then(setLs), adminFetch<Report[]>('/admin/eco-reports').then(setReports)]).catch((e) => toast.err(e.message));
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function saveLs(e: React.FormEvent) {
    e.preventDefault();
    if (f.lat == null) return toast.err('Kliknite na kartu da postavite lokaciju klizišta');
    setBusy(true);
    try {
      const { id, ...body } = f;
      await adminFetch(id ? `/admin/landslides/${id}` : '/admin/landslides', { method: id ? 'PATCH' : 'POST', body: JSON.stringify(body) });
      toast.ok(id ? 'Klizište ažurirano' : 'Klizište dodano u registar');
      setF(BLANK); setPk((k) => k + 1); load();
    } catch (x: any) { toast.err(x.message); } finally { setBusy(false); }
  }
  async function removeLs(l: Landslide) {
    if (!confirm(`Ukloniti „${l.name}” iz registra?`)) return;
    try { await adminFetch(`/admin/landslides/${l.id}`, { method: 'DELETE' }); toast.ok('Uklonjeno'); load(); } catch (x: any) { toast.err(x.message); }
  }
  const [open, setOpen] = useState<string | null>(null);
  async function patchReport(r: Report, body: Record<string, unknown>) {
    try {
      await adminFetch(`/admin/eco-reports/${r.id}`, { method: 'PATCH', body: JSON.stringify(body) });
      toast.ok(body.isPublic === true ? 'Prijava je objavljena na karti' : body.isPublic === false ? 'Prijava je uklonjena s karte' : 'Prijava ažurirana');
      await load();
    } catch (x: any) { toast.err(x.message); }
  }
  const fresh = reports.filter((r) => r.status === 'NOVO').length;
  const [rf, setRf] = useState('');
  const [rp, setRp] = useState(1);
  const [rper, setRper] = useState(10);
  const rlist = reports.filter((r) => !rf || (rf === 'JAVNO' ? r.isPublic : r.status === rf));
  const rpages = Math.max(1, Math.ceil(rlist.length / rper));
  const rshown = rlist.slice((rp - 1) * rper, rp * rper);
  const cur = reports.find((r) => r.id === open) ?? null;
  const rpoints: MapPoint[] = reports.filter((r) => r.lat != null && r.lng != null).map((r) => ({ id: r.id, layer: 'PROJEKT', name: KIND[r.kind] ?? r.kind, description: `${r.code} · ${r.municipality}${r.isPublic ? '' : ' · interno'}`, lat: r.lat!, lng: r.lng!, link: null }));

  const RTONE: Record<string, 'error' | 'warning' | 'success' | 'gray' | 'blue'> = { NOVO: 'blue', U_OBRADI: 'warning', RIJESENO: 'success', ODBACENO: 'gray' };
  const rbadge = (r: Report) => r.isPublic && r.status !== 'NOVO' ? <Badge tone="blue" dot>Javno</Badge> : <Badge tone={RTONE[r.status] ?? 'gray'} dot>{REPORT_STATUS[r.status] ?? r.status}</Badge>;
  const LTONE: Record<string, 'error' | 'warning' | 'success'> = { AKTIVNO: 'error', PRACENJE: 'warning', SANIRANO: 'success' };

  return (
    <>
      <PageTitle list title="Eko-rizik i prijave" kicker="Prijave građana, registar klizišta, izvori podataka i mjerenja kvaliteta zraka." />
      <div className="mb-[var(--cm-razmak-sekcija)] flex justify-end gap-2.5 max-lg:hidden">
        <a href="/eko-rizik/krizni" target="_blank" rel="noopener" className={btnSecondary}><AlertTriangle />Krizni prikaz</a>
        <a href="/eko-rizik" target="_blank" rel="noopener" className={btnSecondary}><ArrowUpRight />Javni prikaz</a>
      </div>

      <div className="mb-[var(--cm-razmak-sekcija)] grid grid-cols-2 gap-[var(--cm-razmak-kartica)] xl:grid-cols-4">
        <MetricCard title="Nove prijave" value={fresh} footer={fresh ? <span className="text-cm-up">Čeka obradu</span> : 'Sve obrađeno'} />
        <MetricCard title="Ukupno prijava" value={reports.length} footer={`${reports.filter((r) => r.isPublic).length} javno na karti`} />
        <MetricCard title="Aktivna klizišta" value={ls.filter((l) => l.status === 'AKTIVNO').length} footer={<span className="text-cm-up">{ls.filter((l) => l.status === 'PRACENJE').length} u praćenju</span>} />
        <MetricCard title="Registar klizišta" value={ls.length} footer={`${ls.filter((l) => l.isDemo).length} demo zapisa`} />
      </div>

      <Toolbar tabs={<Tabs value={tab} onChange={setTab} items={[{ value: 'prijave', label: 'Prijave građana', count: reports.length }, { value: 'klizista', label: 'Registar klizišta', count: ls.length }, { value: 'izvori', label: 'Izvori podataka' }, { value: 'zrak', label: 'Mjerenja stanica' }]} />}>
        {tab === 'prijave' && <select aria-label="Filter prijava" className={input} value={rf} onChange={(e) => { setRf(e.target.value); setRp(1); }}><option value="">Sve prijave</option>{Object.entries(REPORT_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}<option value="JAVNO">Javno na karti</option></select>}
      </Toolbar>

      {tab === 'prijave' && (
        <>
          {fresh > 0 && (
            <div className="mb-[var(--cm-razmak-sekcija)] flex gap-2.5 rounded-cm-c border border-cm-in-ob bg-cm-in-bg p-3.5">
              <InfoCircle size={18} className="mt-px shrink-0 text-cm-in" />
              <div><p className="text-[14px] leading-5 font-semibold text-cm-t1">{fresh} {fresh === 1 ? 'nova prijava' : 'novih prijava'}</p><p className="mt-0.5 text-[12px] leading-[18px] text-cm-t2">Javne prijave prikazuju se na karti bez ličnih podataka prijavitelja.</p></div>
            </div>
          )}
          <div className="grid items-start gap-[var(--cm-razmak-sekcija)] xl:grid-cols-[minmax(0,1fr)_340px]">
            <div className="flex min-w-0 flex-col gap-[var(--cm-razmak-sekcija)]">
              <TableCard footer={rlist.length ? <Pagination page={rp} pages={rpages} onPage={setRp} perPage={rper} onPerPage={(v) => { setRper(v); setRp(1); }} /> : undefined}
                mobile={<>{rshown.map((r) => <MobileCard key={r.id} top={<>{rbadge(r)}<span>{r.code}</span></>} title={<button type="button" className="text-left" onClick={() => setOpen(r.id)}>{KIND[r.kind] ?? r.kind}</button>} meta={<><span>{r.municipality}</span><span>{fmtTime(r.createdAt)}</span></>} />)}</>}>
                {rlist.length === 0 ? <EmptyState icon={AlertTriangle} title="Nema prijava">Prijave s obrasca na portalu pojavit će se ovdje.</EmptyState> : (
                  <table className="w-full min-w-[720px]">
                    <thead><tr><th className={`${th} w-[240px]`}>Prijava</th><th className={`${th} w-[160px]`}>Lokacija</th><th className={th}>Opis</th><th className={`${th} w-[130px]`}>Status</th><th className={`${th} w-[64px]`}><span className="sr-only">Radnje</span></th></tr></thead>
                    <tbody>
                      {rshown.map((r) => (
                        <tr key={r.id} className={`${tr} ${open === r.id ? 'bg-cm-akt' : ''}`}>
                          <td className={td}><button type="button" onClick={() => setOpen(open === r.id ? null : r.id)} className="block text-left font-medium text-cm-t1 hover:text-cm-tb">{KIND[r.kind] ?? r.kind}</button><span className="text-[12px] leading-[18px] text-cm-t3">{r.code} · {fmtTime(r.createdAt)}</span></td>
                          <td className={`${td} max-w-0 truncate`}>{r.municipality}{r.location ? ` · ${r.location}` : ''}{r.lat == null ? ' · bez koordinata' : ''}</td>
                          <td className={`${td} max-w-0 truncate`}>{r.description}</td>
                          <td className={td}>{rbadge(r)}</td>
                          <td className={`${td} text-right`}><RowMenu label={`Radnje: ${r.code}`} items={[
                            { label: 'Pregled i objava', icon: Eye, onClick: () => setOpen(r.id) },
                            ...Object.entries(REPORT_STATUS).filter(([k]) => k !== r.status).map(([k, l]) => ({ label: `Status: ${l}`, icon: Edit01, onClick: () => patchReport(r, { status: k }) })),
                            { label: 'Odgovori prijavitelju', icon: ReverseLeft, href: `mailto:${r.contactEmail}?subject=${encodeURIComponent(`Vaša eko-prijava ${r.code}`)}`, external: true, hidden: !r.contactEmail },
                            { label: 'Ukloni s karte', icon: EyeOff, danger: true, onClick: () => patchReport(r, { isPublic: false }), hidden: !r.isPublic },
                          ]} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </TableCard>
              {cur && (
                <Panel title={`${KIND[cur.kind] ?? cur.kind} · ${cur.code}`} sub={`${cur.municipality}${cur.location ? ` · ${cur.location}` : ''} · ${fmtTime(cur.createdAt)}`} actions={<button type="button" className={btnSecondary} onClick={() => setOpen(null)}>Zatvori</button>}>
                  <div className="flex flex-wrap items-center gap-2">
                    <select aria-label="Status prijave" className={`${input} !w-auto`} value={cur.status} onChange={(e) => patchReport(cur, { status: e.target.value })}>{Object.entries(REPORT_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
                    {cur.contactEmail && <a className={btnSecondary} href={`mailto:${cur.contactEmail}?subject=${encodeURIComponent(`Vaša eko-prijava ${cur.code}`)}`}><ReverseLeft />Odgovori</a>}
                  </div>
                  <p className="whitespace-pre-line rounded-cm-k border border-cm-ob bg-cm-pov2 px-3 py-2 text-[14px] leading-5 text-cm-t2">{cur.description}</p>
                  <ReportPhotos r={cur} />
                  <p className="text-[12px] text-cm-t3">{cur.contactName || cur.contactEmail ? `Prijavitelj: ${cur.contactName ?? ''} ${cur.contactEmail ? `<${cur.contactEmail}>` : ''}` : 'Anonimna prijava'}</p>
                  <ReportPublish key={`${cur.id}-${cur.isPublic}`} r={cur} onSave={(b) => patchReport(cur, b)} />
                </Panel>
              )}
            </div>
            <Panel title="Prijave na karti" sub={`${reports.filter((r) => r.isPublic).length} javno · ${reports.filter((r) => !r.isPublic).length} interno`} className="xl:sticky xl:top-0">
              <div className="overflow-hidden rounded-cm-k border border-cm-ob"><MapSection points={rpoints} height={260} compact title={false} /></div>
            </Panel>
          </div>
        </>
      )}

      {tab === 'klizista' && (
        <div className="mt-6 grid items-start gap-6 xl:grid-cols-12">
          <Card className="xl:col-span-7">
            <CardHeader title={f.id ? 'Uredi klizište' : 'Dodaj klizište'} description="Kliknite na kartu da postavite lokaciju." />
            <form onSubmit={saveLs} className="space-y-5 p-4 md:p-6">
              <div className="overflow-hidden rounded-[8px]"><LocationPicker key={pk} lat={f.lat} lng={f.lng} height={320} onChange={(lat, lng) => setF((s) => ({ ...s, lat, lng }))} /></div>
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Naziv" required><input className={input} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></Field>
                <Field label="Općina" required><select className={input} value={f.municipality} onChange={(e) => setF({ ...f, municipality: e.target.value })}>{MUNICIPALITIES.map((m) => <option key={m}>{m}</option>)}</select></Field>
                <Field label="Status"><select className={input} value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>{Object.entries(LS_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></Field>
                <Field label="Nivo rizika"><select className={input} value={f.risk} onChange={(e) => setF({ ...f, risk: +e.target.value })}><option value={1}>1 – nizak</option><option value={2}>2 – srednji</option><option value={3}>3 – visok</option></select></Field>
              </div>
              <Field label="Opis"><textarea className={input} rows={3} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
              <Field label="Izvor podatka" hint="npr. općinska civilna zaštita"><input className={input} value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })} /></Field>
              <div className="flex flex-col-reverse gap-3 border-t border-cm-ob pt-5 sm:flex-row sm:items-center sm:justify-between">
                <span className="flex items-center gap-1.5 text-[14px] text-cm-t2"><MarkerPin02 size={16} className={f.lat != null ? 'text-[var(--br-600)]' : 'text-cm-i2'} />{f.lat != null ? `${f.lat}° N, ${f.lng}° E` : 'Lokacija nije postavljena'}</span>
                <span className="flex gap-3">{f.id && <button type="button" className={btnSecondary} onClick={() => { setF(BLANK); setPk((k) => k + 1); }}>Odustani</button>}<button className={btnPrimary} disabled={busy}>{f.id ? <Save01 /> : <Plus />}{f.id ? 'Spremi izmjene' : 'Dodaj u registar'}</button></span>
              </div>
            </form>
          </Card>
          <Card className="overflow-hidden xl:col-span-5">
            <CardHeader title="Registar klizišta" badge={<Badge tone="brand">{ls.length}</Badge>} />
            {ls.length === 0 ? <EmptyState icon={LayersThree01} title="Registar je prazan" /> : (
              <ul className="divide-y divide-cm-ob">
                {ls.map((l) => (
                  <li key={l.id} className="flex items-center gap-3 px-4 py-4 md:px-6">
                    <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2 text-[14px] font-medium text-cm-t1">{l.name}{l.isDemo && <Badge tone="warning">Demo</Badge>}</span><span className="mt-1 flex flex-wrap items-center gap-2 text-[14px] text-cm-t2"><Badge tone={LTONE[l.status] ?? 'warning'} dot>{LS_STATUS[l.status]?.label}</Badge>{l.municipality} · rizik {l.risk}/3</span></span>
                    <button type="button" onClick={() => removeLs(l)} className={`${iconBtn} hover:!text-cm-er`} title="Ukloni"><Trash01 /></button>
                    <button type="button" onClick={() => { setF({ id: l.id, name: l.name, municipality: l.municipality, status: l.status, risk: l.risk, description: l.description, source: l.source, lat: l.lat, lng: l.lng }); setPk((k) => k + 1); }} className={iconBtn} title="Uredi"><Edit01 /></button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
      {tab === 'izvori' && <SourcesPanel toast={toast} />}
      {tab === 'zrak' && <AirImport toast={toast} />}
      {toast.node}
    </>
  );
}
