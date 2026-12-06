'use client';
import { Fragment, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { DOC_FOLDERS, DOC_QUICK } from '@/lib/docFolders';
import { adminFetch, getUser, inMySectors, useCan, useSectors } from '@/lib/adminApi';
import { Avatar, Badge, EmptyState, Field, MetricCard, MobileCard, PageTitle, Pagination, Panel, RowMenu, SearchInput, StatusChip, TableCard, btnPrimary, btnSecondary, iconBtn, input, td, th, tr, useToast } from '@/components/admin/ui';
import { AlertTriangle, Archive, Clock, ClockRewind, Download01, Edit01, File06, Folder, InfoCircle, Lock01, Trash01, UploadCloud02, XClose } from '@untitledui/icons';
import { DOC_TYPE, dateShort, dateTime, fileExt, fileSize } from '@/lib/format';

type Doc = {
  id: string; title: string; docType: string; sector: string; number: string | null; issuedAt: string | null; status: string; fileName: string; mimeType: string; size: number;
  downloads: number; postId: string | null; permitId: string | null; createdAt: string; isDemo: boolean; description?: string;
  publisher?: string | null; gazette?: string | null; validFrom?: string | null; validUntil?: string | null; keywords?: string[]; language?: string;
  accessLevel?: 'JAVNO' | 'INTERNO'; replacedById?: string | null; version?: number; retentionClass?: string; retainUntil?: string | null; legalHold?: boolean;
  disposedAt?: string | null; disposalNote?: string | null; sha256?: string | null; versionCount?: number;
  uploaderName?: string | null; uploaderEmail?: string | null;
};
type Full = Doc & { versions: { version: number; fileName: string; size: number; sha256: string | null; userName: string; note: string | null; createdAt: string }[]; replaces: { id: string; title: string; number: string | null }[] };
const RETENTION: Record<string, string> = { TRAJNO: 'Trajno', GODINA_10: '10 godina', GODINA_5: '5 godina', GODINA_2: '2 godine' };
const DEFAULT_RETENTION: Record<string, string> = { ZAKON: 'TRAJNO', PRAVILNIK: 'TRAJNO', ODLUKA: 'TRAJNO', IZVJESTAJ: 'GODINA_10', UPUTSTVO: 'GODINA_10', OBRAZAC: 'GODINA_5', OSTALO: 'GODINA_10' };
const STATUS_OPT: [string, string][] = [['VAZECI', 'Važeći'], ['STAVLJEN_VAN_SNAGE', 'Stavljen van snage'], ['ZAMIJENJEN', 'Zamijenjen'], ['ARHIVIRAN', 'Arhiviran']];
const today = () => new Date().toISOString().slice(0, 10);
const isDue = (d: Doc) => !!d.retainUntil && d.retainUntil <= today() && !d.disposedAt && !d.legalHold;
const EMPTY = { title: '', docType: 'ZAKON', sector: 'Opće', number: '', issuedAt: '', status: 'VAZECI', description: '', accessLevel: 'JAVNO', retentionClass: '' };
const EXT_BG: Record<string, string> = { PDF: 'bg-cm-er', DOC: 'bg-cm-in', DOCX: 'bg-cm-in', XLS: 'bg-cm-ok', XLSX: 'bg-cm-ok' };

export default function DocumentsAdminPage() {
  // useSearchParams (mapa i filter iz podmenija) traži Suspense granicu
  return <Suspense fallback={<div className="h-64 animate-pulse rounded-[12px] bg-cm-hover" />}><DocumentsAdmin /></Suspense>;
}

function DocumentsAdmin() {
  const canEdit = useCan('dokumenti', 'write');
  const sectorList = useSectors();
  const mySectorNames = sectorList.filter((x) => x.active && inMySectors(getUser(), x.key)).map((x) => x.name);
  const [all, setAll] = useState<Doc[] | null>(null);
  const sp = useSearchParams();
  const router = useRouter();
  const folder = sp.get('mapa') ?? '';
  const quick = sp.get('filter') ?? '';
  const go = (qs: string) => router.push(`/admin/dokumenti${qs ? `?${qs}` : ''}`);
  const [q, setQ] = useState(sp.get('q') ?? '');
  const [file, setFile] = useState<File | null>(null);
  const [meta, setMeta] = useState(EMPTY);
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const toast = useToast();

  const load = () => adminFetch<Doc[]>('/admin/documents').then(setAll).catch((e) => toast.err(e.message));
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const weekAgo = Date.now() - 7 * 864e5;
  const quickOk = (d: Doc, k: string) => (k !== 'recent' || new Date(d.createdAt).getTime() > weekAgo) && (k !== 'public' || (d.status === 'VAZECI' && !d.postId && !d.permitId)) && (k !== 'archive' || d.status === 'ARHIVIRAN') && (k !== 'due' || isDue(d)) && (k !== 'internal' || d.accessLevel === 'INTERNO');
  const rows = useMemo(() => (all ?? []).filter((d) => (!folder || d.docType === folder) && (!q || d.title.toLowerCase().includes(q.toLowerCase()) || d.fileName.toLowerCase().includes(q.toLowerCase())) && quickOk(d, quick)), [all, folder, q, quick, weekAgo]); // eslint-disable-line react-hooks/exhaustive-deps
  const [page, setPage] = useState(1);
  const [per, setPer] = useState(10);
  useEffect(() => setPage(1), [folder, quick, q]);
  const pages = Math.max(1, Math.ceil(rows.length / per));
  const shown = rows.slice((page - 1) * per, page * per);
  const total = (all ?? []).reduce((s, r) => s + r.size, 0);
  const byExt = (e: string[]) => (all ?? []).filter((d) => e.includes(fileExt(d.fileName))).length;
  const quota = 1024 * 1024 * 1024;
  const pct = Math.min(100, (total / quota) * 100);

  function pick(f: File | undefined) {
    if (!f) return;
    if (mySectorNames.length && !mySectorNames.includes(meta.sector)) setMeta((m) => ({ ...m, sector: mySectorNames[0] }));
    if (f.size > 10 * 1024 * 1024) { toast.err('Datoteka je veća od 10 MB'); return; }
    setFile(f);
    setMeta((m) => ({ ...m, docType: folder || m.docType, title: m.title || f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ') }));
  }
  async function upload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setBusy(true);
    const fd = new FormData();
    fd.append('file', file);
    Object.entries({ ...meta, retentionClass: meta.retentionClass || DEFAULT_RETENTION[meta.docType] }).forEach(([k, v]) => v && fd.append(k, v));
    try {
      await adminFetch('/admin/documents', { method: 'POST', body: fd });
      toast.ok('Dokument je objavljen u biblioteci propisa');
      setFile(null); setMeta(EMPTY); load();
    } catch (e: any) { toast.err(e.message); } finally { setBusy(false); }
  }
  async function remove(d: Doc) {
    if (!confirm(`Trajno obrisati dokument „${d.title}”? Ova radnja se ne može poništiti.`)) return;
    try { await adminFetch(`/admin/documents/${d.id}`, { method: 'DELETE' }); toast.ok('Dokument obrisan'); load(); } catch (e: any) { toast.err(e.message); }
  }
  const FileIcon = ({ name }: { name: string }) => { const e = fileExt(name); return <span className="relative flex h-10 w-8 shrink-0 items-end justify-center rounded-[4px] bg-cm-pov ring-1 ring-inset ring-cm-obj"><span className={`mb-1 rounded-[2px] px-0.5 text-[9px] font-bold leading-[12px] text-white ${EXT_BG[e] ?? 'bg-cm-t2'}`}>{e}</span></span>; };
  const current = folder ? DOC_TYPE[folder] ?? folder : DOC_QUICK[quick] ?? 'Svi dokumenti';
  const dueCount = (all ?? []).filter(isDue).length;

  const navBtn = (on: boolean) => `flex w-full items-center gap-2.5 rounded-cm-k px-2.5 py-2 text-left text-[14px] leading-5 ${on ? 'bg-cm-akt font-semibold text-cm-tb' : 'font-medium text-cm-t1 hover:bg-cm-hover'}`;
  const count = (n: number, on: boolean) => <span className={`ml-auto rounded-full px-1.5 py-px text-[12px] leading-[18px] font-semibold ${on ? 'bg-cm-brb text-cm-tb' : 'bg-cm-ne-bg text-cm-ne'}`}>{n}</span>;
  const kind = (d: Doc) => d.postId ? 'Prilog objave' : d.permitId ? 'Dosje dozvole' : d.sector;

  return (
    <>
      <PageTitle list title="Dokumenti i propisi" kicker="Zakoni, pravilnici, obrasci i prilozi objava na jednom mjestu." />
      <div className="mb-[var(--cm-razmak-sekcija)] flex flex-wrap items-center gap-3">
        <p className="flex-1 text-[16px] leading-6 font-semibold text-cm-t1">{all ? `${rows.length} ${rows.length % 10 === 1 && rows.length % 100 !== 11 ? 'dokument' : 'dokumenata'}` : '…'}{(folder || quick) && <span className="font-normal text-cm-t3"> · {current}</span>}</p>
        <div className="btn-row flex gap-2.5">
          <a href="/admin/korisnici#audit" className={btnSecondary}><Clock />Dnevnik</a>
          {canEdit && <button type="button" onClick={() => fileInput.current?.click()} className={btnPrimary}><Download01 />Učitaj dokument</button>}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-[var(--cm-razmak-kartica)] xl:grid-cols-4">
        <MetricCard title="Ukupno dokumenata" value={all?.length ?? '–'} footer={<span className="text-cm-ok">{(all ?? []).filter((d) => d.status === 'VAZECI').length} važećih</span>} />
        <MetricCard title="PDF" value={byExt(['PDF'])} footer="Akti i rješenja" />
        <MetricCard title="Word i Excel" value={byExt(['DOC', 'DOCX', 'XLS', 'XLSX'])} footer="Obrasci i tablice" />
        <MetricCard title="Prostor" value={fileSize(total)} footer={`${pct < 1 ? '<1' : pct.toFixed(0)}% od 1 GB`} />
      </div>

      <div className="mt-[var(--cm-razmak-sekcija)] grid items-start gap-[var(--cm-razmak-sekcija)] lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="flex flex-col gap-[var(--cm-razmak-sekcija)] max-lg:hidden">
          <Panel title="Mape" className="!gap-2">
            <ul className="flex flex-col gap-0.5">
              <li><button type="button" className={navBtn(!folder && !quick)} onClick={() => go('')}><File06 size={18} className="shrink-0" />Svi dokumenti{count(all?.length ?? 0, !folder && !quick)}</button></li>
              {DOC_FOLDERS.map((k) => { const on = folder === k; return <li key={k}><button type="button" className={navBtn(on)} onClick={() => go(`mapa=${k}`)}><File06 size={18} className="shrink-0" />{DOC_TYPE[k] ?? k}{count((all ?? []).filter((d) => d.docType === k).length, on)}</button></li>; })}
            </ul>
          </Panel>
          <Panel title="Brzi filteri" className="!gap-2">
            <ul className="flex flex-col gap-0.5">
              {Object.entries(DOC_QUICK).map(([k, l]) => { const on = quick === k; const n = (all ?? []).filter((d) => quickOk(d, k)).length; return <li key={k}><button type="button" className={`${navBtn(on)} pl-9`} onClick={() => go(on ? '' : `filter=${k}`)}>{l}{k !== 'recent' && count(n, on)}</button></li>; })}
            </ul>
          </Panel>
          <div className="flex gap-2.5 rounded-cm-c border border-cm-in-ob bg-cm-in-bg p-3.5">
            <InfoCircle size={18} className="mt-px shrink-0 text-cm-in" />
            <div><p className="text-[14px] leading-5 font-semibold text-cm-t1">Rokovi čuvanja</p><p className="mt-1 text-[12px] leading-[18px] text-cm-t2">Zakoni, pravilnici i odluke čuvaju se trajno, ostalo 2 do 10 godina od prestanka važenja.</p></div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-col gap-[var(--cm-razmak-sekcija)]">
          <select className={`${input} lg:hidden`} aria-label="Mapa" value={folder ? `mapa=${folder}` : quick ? `filter=${quick}` : ''} onChange={(e) => go(e.target.value)}>
            <option value="">Svi dokumenti</option>{DOC_FOLDERS.map((k) => <option key={k} value={`mapa=${k}`}>{DOC_TYPE[k] ?? k}</option>)}{Object.entries(DOC_QUICK).map(([k, l]) => <option key={k} value={`filter=${k}`}>{l}</option>)}
          </select>
          <form onSubmit={upload}
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files?.[0]); }}
            className={`rounded-cm-c border border-dashed transition-colors ${drag ? 'border-cm-fok bg-cm-akt' : 'border-cm-obj'} ${file ? 'bg-cm-pov p-5' : 'px-6 py-6'}`}>
            <input ref={fileInput} type="file" className="hidden" accept=".pdf,.doc,.docx,.xls,.xlsx" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />
            {!file ? (
              <button type="button" onClick={() => fileInput.current?.click()} disabled={!canEdit} className="flex w-full flex-col items-center gap-2 text-center">
                <span className="flex size-10 items-center justify-center rounded-full border border-cm-ob bg-cm-pov text-cm-i1"><Download01 size={20} /></span>
                <span className="text-[14px] leading-5 font-semibold text-cm-t1">Kliknite za učitavanje ili prevucite datoteku</span>
                <span className="text-[12px] leading-[18px] text-cm-t3">PDF, DOC, DOCX, XLS ili XLSX do 10 MB</span>
              </button>
            ) : (
              <div className="flex flex-col gap-5">
                <div className="flex items-center gap-3 rounded-[12px] p-4 ring-1 ring-inset ring-cm-ob"><FileIcon name={file.name} /><div className="min-w-0 flex-1"><p className="truncate text-[14px] font-medium text-cm-t2">{file.name}</p><p className="text-[14px] text-cm-t2">{fileSize(file.size)} · spremno za učitavanje</p></div><button type="button" onClick={() => setFile(null)} className={iconBtn} aria-label="Ukloni"><XClose /></button></div>
                <div className="grid gap-4 md:grid-cols-12">
                  <div className="md:col-span-6"><Field label="Naziv dokumenta" required><input required className={input} value={meta.title} onChange={(e) => setMeta({ ...meta, title: e.target.value })} /></Field></div>
                  <div className="md:col-span-3"><Field label="Vrsta"><select className={input} value={meta.docType} onChange={(e) => setMeta({ ...meta, docType: e.target.value })}>{Object.entries(DOC_TYPE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field></div>
                  <div className="md:col-span-3"><Field label="Resor"><select className={input} value={meta.sector} onChange={(e) => setMeta({ ...meta, sector: e.target.value })}>{(mySectorNames.length ? mySectorNames : ['Opće']).map((x) => <option key={x}>{x}</option>)}</select></Field></div>
                  <div className="md:col-span-4"><Field label="Broj akta / glasnika"><input className={input} value={meta.number} onChange={(e) => setMeta({ ...meta, number: e.target.value })} placeholder="npr. SN HNK 6/12" /></Field></div>
                  <div className="md:col-span-3"><Field label="Datum"><input type="date" className={input} value={meta.issuedAt} onChange={(e) => setMeta({ ...meta, issuedAt: e.target.value })} /></Field></div>
                  <div className="md:col-span-2"><Field label="Status"><select className={input} value={meta.status} onChange={(e) => setMeta({ ...meta, status: e.target.value })}>{STATUS_OPT.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field></div>
                  <div className="md:col-span-3"><Field label="Pristup"><select className={input} value={meta.accessLevel} onChange={(e) => setMeta({ ...meta, accessLevel: e.target.value })}><option value="JAVNO">Javno na portalu</option><option value="INTERNO">Interno (samo CMS)</option></select></Field></div>
                  <div className="md:col-span-3"><Field label="Rok čuvanja"><select className={input} value={meta.retentionClass || DEFAULT_RETENTION[meta.docType]} onChange={(e) => setMeta({ ...meta, retentionClass: e.target.value })}>{Object.entries(RETENTION).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field></div>
                  <div className="flex items-end md:col-span-3 md:col-start-10"><button disabled={busy} className={`${btnPrimary} w-full`}><UploadCloud02 />{busy ? 'Učitavanje…' : 'Objavi'}</button></div>
                </div>
              </div>
            )}
          </form>

          {dueCount > 0 && quick !== 'due' && (
            <p className="flex flex-wrap items-center gap-2 rounded-cm-c border border-cm-up-ob bg-cm-up-bg px-4 py-3 text-[14px] leading-5 text-cm-up"><AlertTriangle size={18} className="shrink-0" />{dueCount} dokumenata ima istekao rok čuvanja.<button type="button" className="font-semibold underline" onClick={() => go('filter=due')}>Pogledaj</button></p>
          )}
          <div className="w-full sm:w-[260px]"><SearchInput value={q} onChange={setQ} placeholder="Pretraži" /></div>
          <TableCard footer={<Pagination page={page} pages={pages} onPage={setPage} perPage={per} onPerPage={(v) => { setPer(v); setPage(1); }} />}
            mobile={<>{shown.map((d) => <MobileCard key={d.id} top={<><StatusChip status={d.status} /><span>{DOC_TYPE[d.docType] ?? d.docType} · {kind(d)}</span></>} title={<button type="button" className="text-left" onClick={() => setOpen(d.id)}>{d.title}</button>} meta={<><span>{fileSize(d.size)}</span><span>{dateShort(d.createdAt)}</span><span>{d.downloads} preuzimanja</span></>} />)}
              {all && rows.length === 0 && <EmptyState icon={Folder} title="Mapa je prazna">Nema dokumenata za odabrani filter.</EmptyState>}{pages > 1 && <Pagination page={page} pages={pages} onPage={setPage} />}</>}>
            <table className="w-full min-w-[820px]">
              <thead><tr><th className={th}>Naziv</th><th className={`${th} w-[160px]`}>Vrsta</th><th className={`${th} w-[90px]`}>Veličina</th><th className={`${th} w-[120px]`}>Učitano</th><th className={`${th} w-[130px]`}>Status</th><th className={`${th} w-[64px]`}><span className="sr-only">Radnje</span></th></tr></thead>
              <tbody>
                {all === null && <tr><td colSpan={6} className={td}><div className="h-20 animate-pulse rounded-[8px] bg-cm-hover" /></td></tr>}
                {all && rows.length === 0 && <tr><td colSpan={6}><EmptyState icon={Folder} title="Mapa je prazna">Nema dokumenata za odabrani filter.</EmptyState></td></tr>}
                {shown.map((d) => (
                  <tr key={d.id} className={tr}>
                    <td className={`${td} max-w-0`}>
                      <button type="button" onClick={() => setOpen(d.id)} className="block w-full truncate text-left font-medium text-cm-t1 hover:text-cm-tb">{d.title}</button>
                      <span className="block truncate text-[12px] leading-[18px] text-cm-t3">{d.number || d.fileName}{d.postId || d.permitId ? '' : ` · ${d.downloads} preuzimanja`}{d.isDemo ? ' · Demo' : ''}{d.accessLevel === 'INTERNO' ? ' · Interno' : ''}{(d.version ?? 1) > 1 ? ` · v${d.version}` : ''}</span>
                    </td>
                    <td className={`${td} max-w-0 truncate`}>{kind(d)}</td>
                    <td className={`${td} whitespace-nowrap tabular-nums`}>{fileSize(d.size)}</td>
                    <td className={`${td} whitespace-nowrap tabular-nums`}>{dateShort(d.createdAt)}</td>
                    <td className={td}>{d.disposedAt ? <Badge tone="gray" dot>Izlučen</Badge> : <StatusChip status={d.status} />}</td>
                    <td className={`${td} text-right`}><RowMenu label={`Radnje: ${d.title}`} items={[
                      { label: 'Detalji i verzije', icon: Edit01, onClick: () => setOpen(d.id) },
                      { label: 'Preuzmi', icon: Download01, href: `/api/admin/documents/${d.id}/file`, external: true, hidden: !!d.disposedAt },
                      { label: 'Obriši (greška pri unosu)', icon: Trash01, danger: true, onClick: () => remove(d), hidden: !canEdit || !!d.disposedAt },
                    ]} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableCard>
        </div>
      </div>
      {open && <DocDrawer id={open} all={all ?? []} canEdit={canEdit} onClose={() => setOpen(null)} onChanged={load} toast={toast} />}
      {toast.node}
    </>
  );
}

/** Detalji dokumenta: metapodaci, verzije datoteke, rok čuvanja i izlučivanje (F2-03). */
function DocDrawer({ id, all, canEdit, onClose, onChanged, toast }: { id: string; all: Doc[]; canEdit: boolean; onClose: () => void; onChanged: () => void; toast: ReturnType<typeof useToast> }) {
  const [d, setD] = useState<Full | null>(null);
  const [f, setF] = useState<Record<string, any>>({});
  const [busy, setBusy] = useState(false);
  const verInput = useRef<HTMLInputElement>(null);
  const admin = getUser()?.role === 'ADMIN';
  const load = () => adminFetch<Full>(`/admin/documents/${id}`).then((x) => {
    setD(x);
    setF({ title: x.title, docType: x.docType, sector: x.sector, number: x.number ?? '', issuedAt: x.issuedAt?.slice(0, 10) ?? '', status: x.status, description: x.description ?? '',
      publisher: x.publisher ?? '', gazette: x.gazette ?? '', validFrom: x.validFrom ?? '', validUntil: x.validUntil ?? '', keywords: (x.keywords ?? []).join(', '),
      accessLevel: x.accessLevel ?? 'JAVNO', retentionClass: x.retentionClass ?? 'GODINA_10', replacedById: x.replacedById ?? '' });
  }).catch((e) => toast.err(e.message));
  useEffect(() => { load(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const locked = !canEdit || !!d?.disposedAt;
  const set = (k: string, v: any) => setF((s) => ({ ...s, [k]: v }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try { await adminFetch(`/admin/documents/${id}`, { method: 'PATCH', body: JSON.stringify(f) }); toast.ok('Metapodaci spremljeni'); load(); onChanged(); } catch (err: any) { toast.err(err.message); } finally { setBusy(false); }
  }
  async function newVersion(file: File) {
    const note = prompt('Šta je promijenjeno u novoj verziji? (upisuje se u historiju)') ?? '';
    const fd = new FormData(); fd.append('file', file); if (note) fd.append('note', note);
    setBusy(true);
    try { await adminFetch(`/admin/documents/${id}/file`, { method: 'POST', body: fd }); toast.ok('Nova verzija učitana; prethodna je sačuvana'); load(); onChanged(); } catch (err: any) { toast.err(err.message); } finally { setBusy(false); }
  }
  async function hold(v: boolean) {
    try { await adminFetch(`/admin/documents/${id}`, { method: 'PATCH', body: JSON.stringify({ legalHold: v }) }); toast.ok(v ? 'Zabrana izlučivanja postavljena' : 'Zabrana izlučivanja uklonjena'); load(); onChanged(); } catch (err: any) { toast.err(err.message); }
  }
  async function dispose() {
    const note = prompt('Izlučivanje briše datoteku i sve verzije; zapis o dokumentu ostaje. Upišite osnov (npr. broj zapisnika komisije):')?.trim();
    if (!note) return;
    try { await adminFetch(`/admin/documents/${id}/dispose`, { method: 'POST', body: JSON.stringify({ note }) }); toast.ok('Dokument je izlučen'); load(); onChanged(); } catch (err: any) { toast.err(err.message); }
  }

  const fld = (label: string, k: string, type = 'text', span = 'md:col-span-6', extra: Record<string, any> = {}) => (
    <div className={span}><Field label={label}><input type={type} className={input} value={f[k] ?? ''} onChange={(e) => set(k, e.target.value)} disabled={locked} {...extra} /></Field></div>
  );
  return (
    <>
      <div className="fixed inset-0 z-[55] bg-cm-overlay/70 backdrop-blur-[2px]" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-labelledby="doc-dlg" className="fixed inset-y-0 right-0 z-[56] flex w-full max-w-[720px] flex-col bg-cm-pov shadow-[0_24px_48px_-12px_rgba(10,13,18,0.18)]">
        <div className="flex items-start justify-between gap-4 border-b border-cm-ob px-6 py-5">
          <div className="min-w-0"><h2 id="doc-dlg" className="truncate text-[18px] font-semibold leading-7 text-cm-t1">{d?.title ?? 'Dokument'}</h2>
            {d && <p className="text-[14px] text-cm-t2">{d.fileName} · {fileSize(d.size)} · verzija {d.version ?? 1}{d.sha256 ? ` · sha256 ${d.sha256.slice(0, 12)}…` : ''}</p>}</div>
          <button type="button" className={iconBtn} aria-label="Zatvori" onClick={onClose}><XClose /></button>
        </div>
        {!d ? <div className="m-6 h-64 animate-pulse rounded-[12px] bg-cm-hover" /> : (
          <div className="flex-1 space-y-8 overflow-y-auto px-6 py-6">
            {d.disposedAt && <p className="flex items-start gap-2 rounded-[8px] bg-cm-pov2 p-3 text-[14px] text-cm-t2 ring-1 ring-inset ring-cm-ob"><Archive size={20} className="shrink-0 text-cm-t3" />Izlučen {dateTime(d.disposedAt)}. Osnov: {d.disposalNote}. Datoteka je obrisana, zapis ostaje.</p>}
            <form id="doc-meta" onSubmit={save} className="grid gap-4 md:grid-cols-12">
              {fld('Naziv', 'title', 'text', 'md:col-span-12', { required: true })}
              <div className="md:col-span-4"><Field label="Vrsta"><select className={input} value={f.docType} disabled={locked} onChange={(e) => set('docType', e.target.value)}>{Object.entries(DOC_TYPE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field></div>
              <div className="md:col-span-4"><Field label="Status"><select className={input} value={f.status} disabled={locked} onChange={(e) => set('status', e.target.value)}>{STATUS_OPT.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field></div>
              <div className="md:col-span-4"><Field label="Pristup"><select className={input} value={f.accessLevel} disabled={locked} onChange={(e) => set('accessLevel', e.target.value)}><option value="JAVNO">Javno na portalu</option><option value="INTERNO">Interno (samo CMS)</option></select></Field></div>
              {fld('Broj akta', 'number', 'text', 'md:col-span-4')}
              {fld('Službeno glasilo', 'gazette', 'text', 'md:col-span-4', { placeholder: 'npr. SN HNK 6/2024' })}
              {fld('Izdavač / donosilac', 'publisher', 'text', 'md:col-span-4', { placeholder: 'npr. Skupština HNK' })}
              {fld('Datum donošenja', 'issuedAt', 'date', 'md:col-span-4')}
              {fld('Važi od', 'validFrom', 'date', 'md:col-span-4')}
              {fld('Važi do', 'validUntil', 'date', 'md:col-span-4')}
              {fld('Ključne riječi (odvojene zarezom)', 'keywords', 'text', 'md:col-span-12', { placeholder: 'turizam, boravišna taksa, kategorizacija' })}
              <div className="md:col-span-12"><Field label="Zamijenjen dokumentom" hint="Postavlja status Zamijenjen"><select className={input} value={f.replacedById} disabled={locked} onChange={(e) => set('replacedById', e.target.value)}><option value="">—</option>{all.filter((x) => x.id !== d.id && !x.disposedAt).map((x) => <option key={x.id} value={x.id}>{x.title}{x.number ? ` (${x.number})` : ''}</option>)}</select></Field></div>
              <div className="md:col-span-12"><Field label="Opis"><textarea className={input} rows={3} value={f.description} disabled={locked} onChange={(e) => set('description', e.target.value)} /></Field></div>
              {d.replaces.length > 0 && <p className="md:col-span-12 text-[14px] text-cm-t2">Ovaj dokument zamjenjuje: {d.replaces.map((r) => r.title).join(', ')}</p>}
            </form>

            <section>
              <div className="mb-3 flex items-center justify-between gap-3"><h3 className="text-[16px] font-semibold text-cm-t1">Datoteka i verzije</h3>
                {!locked && <><button type="button" className={btnSecondary} disabled={busy} onClick={() => verInput.current?.click()}><UploadCloud02 />Nova verzija</button><input ref={verInput} type="file" className="hidden" accept=".pdf,.doc,.docx,.xls,.xlsx" onChange={(e) => { const x = e.target.files?.[0]; if (x) newVersion(x); e.target.value = ''; }} /></>}</div>
              <ol className="divide-y divide-cm-ob rounded-[12px] ring-1 ring-inset ring-cm-ob">
                <li className="flex items-center gap-3 px-4 py-3"><Badge tone="success">v{d.version ?? 1} · trenutna</Badge><span className="min-w-0 flex-1 truncate text-[14px] text-cm-t2">{d.fileName}</span>{!d.disposedAt && <a className={iconBtn} href={`/api/admin/documents/${d.id}/file`} aria-label="Preuzmi trenutnu verziju"><Download01 /></a>}</li>
                {d.versions.map((v) => (
                  <li key={v.version} className="flex items-center gap-3 px-4 py-3"><Badge tone="gray">v{v.version}</Badge>
                    <span className="min-w-0 flex-1"><span className="block truncate text-[14px] text-cm-t2">{v.fileName} · {fileSize(v.size)}</span><span className="block text-[12px] text-cm-t2">Zamijenio/la {v.userName}, {dateTime(v.createdAt)}{v.note ? ` · ${v.note}` : ''}</span></span>
                    <a className={iconBtn} href={`/api/admin/documents/${d.id}/versions/${v.version}/file`} aria-label={`Preuzmi verziju ${v.version}`}><Download01 /></a></li>
                ))}
              </ol>
            </section>

            <section>
              <h3 className="mb-3 text-[16px] font-semibold text-cm-t1">Rok čuvanja</h3>
              <div className="grid gap-4 md:grid-cols-12">
                <div className="md:col-span-6"><Field label="Klasa čuvanja"><select className={input} form="doc-meta" value={f.retentionClass} disabled={locked} onChange={(e) => set('retentionClass', e.target.value)}>{Object.entries(RETENTION).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field></div>
                <div className="md:col-span-6"><p className="text-[14px] font-medium text-cm-t2">Čuva se do</p><p className="mt-2 text-[16px] font-semibold text-cm-t1">{d.retentionClass === 'TRAJNO' ? 'Trajno' : d.retainUntil ? dateShort(d.retainUntil) : '—'}</p><p className="text-[12px] text-cm-t2">Od datuma „Važi do“, inače od datuma donošenja.</p></div>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                {d.legalHold ? <Badge tone="error"><Lock01 size={12} className="mr-1" />Zabrana izlučivanja</Badge> : null}
                {admin && !d.disposedAt && <button type="button" className={btnSecondary} onClick={() => hold(!d.legalHold)}>{d.legalHold ? 'Ukloni zabranu izlučivanja' : 'Zabrani izlučivanje (spor, revizija)'}</button>}
                {canEdit && isDue(d) && <button type="button" className={`${btnSecondary} !text-cm-er [&_svg]:!text-cm-er`} onClick={dispose}><ClockRewind />Izluči dokument</button>}
              </div>
            </section>
          </div>
        )}
        {d && !locked && <div className="btn-row flex justify-end gap-3 border-t border-cm-ob px-6 py-4"><button type="button" className={btnSecondary} onClick={onClose}>Zatvori</button><button form="doc-meta" className={btnPrimary} disabled={busy}>Spremi metapodatke</button></div>}
      </div>
    </>
  );
}

/** Ko je učitao dokument (iz dnevnika aktivnosti). Dokumenti uvezeni sa starog portala ili iz početnih podataka nemaju korisnika. */
function Uploader({ d }: { d: Doc }) {
  if (!d.uploaderName) return <span className="text-[14px] text-cm-t3">{d.isDemo ? 'Demo podaci' : 'Uvoz'}</span>;
  return (
    <span className="flex min-w-[180px] max-w-[240px] items-center gap-3">
      <Avatar name={d.uploaderName} size={40} />
      <span className="min-w-0"><span className="block truncate text-[14px] leading-5 font-medium text-cm-t1">{d.uploaderName}</span>{d.uploaderEmail && <span className="block truncate text-[14px] leading-5 text-cm-t2">{d.uploaderEmail}</span>}</span>
    </span>
  );
}
