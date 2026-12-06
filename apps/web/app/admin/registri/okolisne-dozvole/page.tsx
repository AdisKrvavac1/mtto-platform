'use client';
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { adminFetch, useCan } from '@/lib/adminApi';
import { Avatar, Badge, EmptyState, Field, MetricCard, MobileCard, PageTitle, Pagination, Panel, RowMenu, SearchInput, StatusChip, TableCard, btnPrimary, btnSecondary, iconBtn, input, td, th, tr, useToast } from '@/components/admin/ui';
import { ClipboardCheck, Download01, Edit01, Eye, Map01, Plus, Trash01, XClose } from '@untitledui/icons';
import type { MapPoint } from '@/lib/api';
import { PERMIT_STATUS, dateShort, daysUntil } from '@/lib/format';

const MapSection = dynamic(() => import('@/components/site/MapSection'), { ssr: false });
const LocationPicker = dynamic(() => import('@/components/admin/LocationPicker'), { ssr: false, loading: () => <div className="h-[260px] rounded-lg bg-cm-hover animate-pulse" /> });

type Permit = { id: string; registerNumber: string; operator: string; facility: string; activity: string; municipality: string; address: string; issuedAt: string; validUntil: string; status: string; description: string; lat: number | null; lng: number | null; isDemo: boolean; documentCount: number; authority: 'KANTON' | 'FEDERACIJA' };
const MUNICIPALITIES = ['Čapljina', 'Čitluk', 'Jablanica', 'Konjic', 'Mostar', 'Neum', 'Prozor-Rama', 'Ravno', 'Stolac'];
const ACTIVITIES = ['Industrija', 'Energetika', 'Otpad', 'Turizam', 'Ostalo'];
const DOC_KIND = { RJESENJE: ['Rješenje o okolišnoj dozvoli', 'ODLUKA'], MJERENJE: ['Izvještaj o mjerenju emisija', 'IZVJESTAJ'], ZAPISNIK: ['Inspekcijski zapisnik', 'IZVJESTAJ'], OSTALO: ['Dokument uz dozvolu', 'OSTALO'] } as const;
const EMPTY = { id: '', registerNumber: '', operator: '', facility: '', activity: 'Industrija', municipality: 'Mostar', address: '', issuedAt: '', validUntil: '', status: 'VAZECA', description: '', lat: null as number | null, lng: null as number | null, authority: 'KANTON' as 'KANTON' | 'FEDERACIJA' };

export default function RegistryAdmin() {
  const canEdit = useCan('registri', 'write');
  const [rows, setRows] = useState<Permit[]>([]);
  const [form, setForm] = useState<typeof EMPTY | null>(null);
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [docKind, setDocKind] = useState<keyof typeof DOC_KIND>('RJESENJE');
  const [fq, setFq] = useState('');
  const [fm, setFm] = useState('');
  const [fs, setFs] = useState('');
  const [fa, setFa] = useState('');
  const [page, setPage] = useState(1);
  const [per, setPer] = useState(10);
  const toast = useToast();
  const load = () => adminFetch<Permit[]>('/admin/permits').then(setRows).catch((e) => toast.err(e.message));
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k: keyof typeof EMPTY, v: any) => setForm((f) => (f ? { ...f, [k]: v } : f));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setBusy(true);
    const { id, ...body } = form;
    try {
      const saved = id
        ? await adminFetch<Permit>(`/admin/permits/${id}`, { method: 'PATCH', body: JSON.stringify(body) })
        : await adminFetch<Permit>('/admin/permits', { method: 'POST', body: JSON.stringify({ ...body, isDemo: false }) });
      if (file) {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('title', `${DOC_KIND[docKind][0]} ${saved.registerNumber}`);
        fd.append('docType', DOC_KIND[docKind][1]);
        fd.append('sector', 'Zaštita okoliša');
        fd.append('number', saved.registerNumber);
        fd.append('issuedAt', body.issuedAt);
        fd.append('permitId', saved.id);
        await adminFetch('/admin/documents', { method: 'POST', body: fd });
      }
      toast.ok(id ? 'Dozvola ažurirana' : 'Dozvola dodana u javni registar i na mapu');
      setForm(null);
      setFile(null);
      load();
    } catch (e: any) {
      toast.err(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(p: Permit) {
    if (!confirm(`Obrisati dozvolu ${p.registerNumber} iz registra?`)) return;
    try { await adminFetch(`/admin/permits/${p.id}`, { method: 'DELETE' }); toast.ok('Dozvola obrisana'); load(); } catch (e: any) { toast.err(e.message); }
  }

  const expiring = rows.filter((r) => { const d = daysUntil(r.validUntil)!; return d >= 0 && d <= 90; });
  const shown = rows.filter((r) => (!fq || `${r.operator} ${r.facility} ${r.registerNumber}`.toLowerCase().includes(fq.toLowerCase())) && (!fm || r.municipality === fm) && (!fs || r.status === fs) && (!fa || r.activity === fa));
  const points: MapPoint[] = rows.filter((r) => r.lat != null && r.lng != null).map((r) => ({ id: r.id, layer: 'DOZVOLA', name: r.operator, description: `${r.facility} · ${r.municipality}`, lat: r.lat!, lng: r.lng!, link: `/registri/okolisne-dozvole/${r.id}` }));
  const edit = (p: Permit) => setForm({ id: p.id, registerNumber: p.registerNumber, operator: p.operator, facility: p.facility, activity: p.activity, municipality: p.municipality, address: p.address, issuedAt: p.issuedAt.slice(0, 10), validUntil: p.validUntil.slice(0, 10), status: p.status, description: p.description, lat: p.lat, lng: p.lng, authority: p.authority ?? 'KANTON' });
  const byMuni = MUNICIPALITIES.map((m) => [m, rows.filter((r) => r.municipality === m).length] as const).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  const maxM = Math.max(1, ...byMuni.map(([, n]) => n));
  const close = () => { setForm(null); setFile(null); };

  const pages = Math.max(1, Math.ceil(shown.length / per));
  const paged = shown.slice((page - 1) * per, page * per);
  const until = (p: Permit) => { const d = daysUntil(p.validUntil)!; const soon = d >= 0 && d <= 90; return <span className={soon ? 'font-medium text-cm-up' : ''}>{dateShort(p.validUntil)}{soon && ` · još ${d} dana`}</span>; };
  const menu = (p: Permit) => [
    { label: 'Uredi dozvolu', icon: Edit01, onClick: () => edit(p), hidden: !canEdit },
    { label: 'Javni dosje', icon: Eye, href: `/registri/okolisne-dozvole/${p.id}`, external: true },
    { label: 'Obriši', icon: Trash01, danger: true, onClick: () => remove(p), hidden: !canEdit },
  ];
  const action = canEdit ? <button type="button" onClick={() => setForm({ ...EMPTY })} className={btnPrimary}><Plus />Nova dozvola</button> : undefined;

  return (
    <>
      <PageTitle title="Okolišne dozvole" kicker="Registar okolišnih dozvola · unos, izmjena i objava. Svaki zapis odmah se prikazuje u javnom registru i na karti." />
      <div className="mb-[var(--cm-razmak-sekcija)] flex flex-wrap items-center gap-3">
        <span className="flex-1">{rows.some((r) => r.isDemo) && <Badge tone="warning" dot>Demo podaci</Badge>}</span>
        <div className="btn-row flex gap-2.5"><a href="/registri/okolisne-dozvole/izvoz?format=csv" className={btnSecondary}><Download01 />Izvoz CSV</a>{action}</div>
      </div>

      <div className="grid grid-cols-2 gap-[var(--cm-razmak-kartica)] xl:grid-cols-4">
        <MetricCard title="Ukupno dozvola" value={rows.length} footer={<span className="text-cm-ok">{rows.filter((r) => r.status === 'VAZECA').length} važećih</span>} />
        <MetricCard title="U obnovi" value={rows.filter((r) => r.status === 'U_OBNOVI').length} footer={<span className="text-cm-up">Postupak u toku</span>} />
        <MetricCard title="Ističe za 90 dana" value={expiring.length} footer={expiring.length ? <span className="text-cm-up">Potrebna obnova</span> : 'Nema upozorenja'} />
        <MetricCard title="Na karti" value={points.length} footer={`${rows.length - points.length} bez lokacije`} />
      </div>

      <div className="mt-[var(--cm-razmak-sekcija)] grid items-start gap-[var(--cm-razmak-sekcija)] xl:grid-cols-[minmax(0,1fr)_300px]">
        <Panel title="Lokacije postrojenja" sub="Dozvole s unesenom lokacijom." actions={<a href="/admin/mapa" className={btnSecondary}><Map01 />Sve lokacije</a>}>
          <div className="overflow-hidden rounded-cm-k border border-cm-ob"><MapSection points={points} height={320} compact title={false} /></div>
        </Panel>
        <Panel title="Po općinama" className="!gap-2">
          <ul className="flex flex-col">
            {byMuni.length === 0 && <li className="text-[14px] text-cm-t2">Registar je prazan.</li>}
            {byMuni.map(([m, n]) => <li key={m}><button type="button" onClick={() => setFm(fm === m ? '' : m)} className={`flex w-full justify-between rounded-cm-k px-2 py-2 text-[14px] leading-5 ${fm === m ? 'bg-cm-akt font-semibold text-cm-tb' : 'text-cm-t1 hover:bg-cm-hover'}`}><span>{m}</span><span className="font-semibold tabular-nums">{n}</span></button></li>)}
          </ul>
        </Panel>
      </div>

      <div className="mb-3 mt-[var(--cm-razmak-sekcija)] flex flex-col gap-3 xl:flex-row xl:items-center">
        <h2 className="shrink-0 text-[16px] leading-6 font-semibold text-cm-t1">Sve dozvole · {shown.length} od {rows.length}</h2>
        <div className="w-full xl:w-[260px]"><SearchInput value={fq} onChange={(v) => { setFq(v); setPage(1); }} placeholder="Operater, postrojenje ili broj" /></div>
        <div className="flex flex-1 flex-wrap gap-3 xl:justify-end [&_select]:w-auto [&_select]:min-w-[160px]">
          <select className={input} value={fm} onChange={(e) => { setFm(e.target.value); setPage(1); }} aria-label="Općina"><option value="">Sve općine</option>{MUNICIPALITIES.map((m) => <option key={m}>{m}</option>)}</select>
          <select className={input} value={fa} onChange={(e) => { setFa(e.target.value); setPage(1); }} aria-label="Djelatnost"><option value="">Sve djelatnosti</option>{ACTIVITIES.map((m) => <option key={m}>{m}</option>)}</select>
          <select className={input} value={fs} onChange={(e) => { setFs(e.target.value); setPage(1); }} aria-label="Status"><option value="">Svi statusi</option>{Object.entries(PERMIT_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
        </div>
      </div>
      <TableCard footer={<Pagination page={page} pages={pages} onPage={setPage} perPage={per} onPerPage={(v) => { setPer(v); setPage(1); }} />}
        mobile={<>{paged.map((p) => <MobileCard key={p.id} top={<><StatusChip status={p.status} /><span>{p.municipality} · {p.activity}</span></>} title={<button type="button" className="text-left" onClick={() => edit(p)}>{p.operator}</button>} meta={<><span>{p.registerNumber}</span>{until(p)}</>} />)}
          {shown.length === 0 && <EmptyState icon={ClipboardCheck} title="Nema dozvola">Nijedan zapis ne odgovara filterima.</EmptyState>}</>}>
        <table className="w-full min-w-[960px]">
          <thead><tr><th className={th}>Operater</th><th className={`${th} w-[130px]`}>Lokacija</th><th className={th}>Postrojenje</th><th className={`${th} w-[120px]`}>Status</th><th className={`${th} w-[200px]`}>Važi do</th><th className={`${th} w-[64px]`}><span className="sr-only">Radnje</span></th></tr></thead>
          <tbody>
            {shown.length === 0 && <tr><td colSpan={6}><EmptyState icon={ClipboardCheck} title="Nema dozvola" action={action}>Nijedan zapis ne odgovara filterima.</EmptyState></td></tr>}
            {paged.map((p) => (
              <tr key={p.id} className={tr}>
                <td className={td}><div className="flex items-center gap-2.5"><Avatar name={p.operator} size={26} /><div className="min-w-0"><button type="button" onClick={() => edit(p)} className="block text-left font-medium text-cm-t1 hover:text-cm-tb">{p.operator}</button><span className="text-[12px] leading-[18px] text-cm-t3">{p.registerNumber}</span></div></div></td>
                <td className={`${td} max-w-0 truncate`}>{p.municipality ? `${p.municipality}, HNK` : '—'}</td>
                <td className={td}><span className="block text-cm-t1">{p.facility}</span><span className="text-[12px] leading-[18px] text-cm-t3">{p.activity}</span></td>
                <td className={td}><StatusChip status={p.status} /></td>
                <td className={`${td} whitespace-nowrap tabular-nums`}>{until(p)}</td>
                <td className={`${td} text-right`}><RowMenu label={`Radnje: ${p.operator}`} items={menu(p)} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableCard>

      {form && (
        <>
          <div className="fixed inset-0 z-[55] bg-cm-overlay/70 backdrop-blur-[2px]" onClick={close} />
          <form onSubmit={save} className="fixed inset-y-0 right-0 z-[56] flex w-full max-w-[560px] flex-col bg-cm-pov shadow-[0_24px_48px_-12px_rgba(10,13,18,0.18)]">
            <div className="flex items-start justify-between gap-4 border-b border-cm-ob px-4 py-5 md:px-6">
              <div className="flex items-start gap-4"><span className="flex size-12 items-center justify-center rounded-[10px] text-cm-t2 ring-1 ring-inset ring-cm-obj shadow-[0_1px_2px_rgba(10,13,18,0.05)]"><ClipboardCheck size={24} /></span><div><h2 className="text-[18px] leading-7 font-semibold text-cm-t1">{form.id ? 'Uredi dozvolu' : 'Nova okolišna dozvola'}</h2><p className="text-[14px] text-cm-t2">{form.registerNumber || 'Upis u javni registar i na kartu.'}</p></div></div>
              <button type="button" onClick={close} className={iconBtn} aria-label="Zatvori"><XClose /></button>
            </div>
            <div className="flex-1 space-y-5 overflow-y-auto px-4 py-6 md:px-6">
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Broj rješenja (UPI)" required><input className={input} value={form.registerNumber} onChange={(e) => set('registerNumber', e.target.value)} placeholder="UPI/05-23-…/26" required /></Field>
                <Field label="Izdavalac" hint="Dozvole koje izdaje Federalno ministarstvo okoliša i turizma vode se radi pregleda."><select className={input} value={form.authority} onChange={(e) => set('authority', e.target.value as 'KANTON' | 'FEDERACIJA')}><option value="KANTON">Ministarstvo HNK</option><option value="FEDERACIJA">Federalno ministarstvo</option></select></Field>
                <Field label="Status"><select className={input} value={form.status} onChange={(e) => set('status', e.target.value)}>{Object.entries(PERMIT_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></Field>
                <Field label="Operater" required><input className={input} value={form.operator} onChange={(e) => set('operator', e.target.value)} required /></Field>
                <Field label="Postrojenje" required><input className={input} value={form.facility} onChange={(e) => set('facility', e.target.value)} required /></Field>
                <Field label="Djelatnost"><select className={input} value={form.activity} onChange={(e) => set('activity', e.target.value)}>{ACTIVITIES.map((a) => <option key={a}>{a}</option>)}</select></Field>
                <Field label="Općina"><select className={input} value={form.municipality} onChange={(e) => set('municipality', e.target.value)}>{MUNICIPALITIES.map((m) => <option key={m}>{m}</option>)}</select></Field>
                <Field label="Datum izdavanja" required><input type="date" className={input} value={form.issuedAt} onChange={(e) => set('issuedAt', e.target.value)} required /></Field>
                <Field label="Važi do" required><input type="date" className={input} value={form.validUntil} onChange={(e) => set('validUntil', e.target.value)} required /></Field>
              </div>
              <Field label="Adresa"><input className={input} value={form.address} onChange={(e) => set('address', e.target.value)} /></Field>
              <Field label="Opis postrojenja"><textarea className={input} rows={3} value={form.description} onChange={(e) => set('description', e.target.value)} /></Field>
              <Field label="Dokument uz dozvolu" hint="Opcionalno. Vidljiv u javnom dosjeu dozvole."><select className={`${input} mb-2`} value={docKind} onChange={(e) => setDocKind(e.target.value as keyof typeof DOC_KIND)}>{Object.entries(DOC_KIND).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</select><input type="file" accept="application/pdf" className="block w-full text-[14px] text-cm-t2 file:mr-3 file:rounded-[8px] file:border-0 file:bg-[var(--br-50)] file:px-3 file:py-2 file:text-[14px] file:font-semibold file:text-[var(--br-700)]" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></Field>
              <div className="space-y-1.5"><span className="flex justify-between text-[14px] font-medium text-cm-t2"><span>Lokacija na karti</span><span className="font-normal text-cm-t3">{form.lat ? `${form.lat.toFixed(5)}, ${form.lng?.toFixed(5)}` : 'Kliknite na kartu'}</span></span>
                <LocationPicker lat={form.lat} lng={form.lng} onChange={(la, lo) => setForm((f) => (f ? { ...f, lat: la, lng: lo } : f))} /></div>
              {form.id ? <p className="rounded-[8px] bg-cm-pov2 p-3 text-[14px] text-cm-t2">Uz ovu dozvolu: {rows.find((r) => r.id === form.id)?.documentCount ?? 0} dokumenata. Svako spremanje s odabranim dokumentom dodaje novi (rješenje, mjerenje emisija, zapisnik).</p> : null}
            </div>
            <div className="btn-row flex justify-end gap-3 border-t border-cm-ob px-4 py-4 md:px-6">
              <button type="button" className={btnSecondary} onClick={close}>Odustani</button>
              <button className={btnPrimary} disabled={busy}>{busy ? 'Spremanje…' : form.id ? 'Spremi izmjene' : 'Upiši u registar'}</button>
            </div>
          </form>
        </>
      )}
      {toast.node}
    </>
  );
}
