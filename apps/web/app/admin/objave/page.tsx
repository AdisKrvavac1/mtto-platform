'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { adminFetch, useCan, getUser, useSectors } from '@/lib/adminApi';
import { dateShort, POST_TYPE } from '@/lib/format';
import { Announcement01, Archive, Download01, Edit01, Eye, Plus, Trash01, UploadCloud02, XClose } from '@untitledui/icons';
import { EmptyState, MobileCard, PageTitle, Pagination, SearchInput, RowMenu, StatusChip, TableCard, Tabs, Toolbar, btnPrimary, btnSecondary, checkbox, input, td, th, tr, useToast } from '@/components/admin/ui';

type Row = { id: string; slug: string; title: string; excerpt: string; status: string; type: string; category: string; publishedAt: string | null; updatedAt: string; views: number; authorName: string; coverImage: string | null; isDemo: boolean };

type St = '' | 'OBJAVLJENO' | 'NACRT' | 'NA_ODOBRENJU' | 'VRACENO' | 'ZAKAZANO' | 'POVUCENO';

export default function PostsAdmin() {
  const canPost = useCan('objave', 'write');
  const canPublish = useCan('objave', 'publish');
  const sectorList = useSectors();
  const CATS = sectorList.length ? sectorList.map((x) => x.key) : ['Zaštita okoliša', 'Turizam', 'Trgovina', 'Opće'];
  const [mineOnly, setMineOnly] = useState(false);
  const mySectors = getUser()?.role === 'ADMIN' ? [] : getUser()?.sectors ?? [];
  useEffect(() => { if (mySectors.length) setMineOnly(true); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [all, setAll] = useState<Row[] | null>(null);
  const [status, setStatus] = useState<St>('');
  const [type, setType] = useState('');
  const [cat, setCat] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [per, setPer] = useState(10);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const toast = useToast();

  const load = () => adminFetch<Row[]>('/admin/posts').then(setAll).catch((e) => toast.err(e.message));
  useEffect(() => { setQ(new URLSearchParams(window.location.search).get('q') ?? ''); load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setPage(1), [status, type, cat, q]);

  const rows = useMemo(() => (all ?? []).filter((r) => (!status || r.status === status || (status === 'NACRT' && r.status === 'VRACENO')) && (!type || r.type === type) && (!cat || r.category === cat) && (!mineOnly || !mySectors.length || mySectors.includes(r.category)) && (!q || r.title.toLowerCase().includes(q.toLowerCase()))), [all, status, type, cat, q, mineOnly]);
  const pages = Math.max(1, Math.ceil(rows.length / per));
  const shown = rows.slice((page - 1) * per, page * per);
  const n = (s: string) => (all ?? []).filter((r) => r.status === s).length;
  const views = (all ?? []).reduce((s, r) => s + r.views, 0);

  /** Grupne radnje idu kroz urednički tok (isto kao u editoru): objava ili povlačenje s razlogom. */
  async function setStatusOf(ids: string[], action: 'publish' | 'withdraw') {
    let note = '';
    if (action === 'withdraw') {
      note = prompt(`Razlog povlačenja (${ids.length} objav${ids.length === 1 ? 'a' : 'e'}). Upisuje se u dnevnik aktivnosti.`)?.trim() ?? '';
      if (note.length < 3) return;
    }
    try {
      const rows = (all ?? []).filter((r) => ids.includes(r.id));
      const ok = rows.filter((r) => action === 'publish' ? !['OBJAVLJENO'].includes(r.status) : ['OBJAVLJENO', 'ZAKAZANO'].includes(r.status));
      await Promise.all(ok.map((r) => adminFetch(`/admin/posts/${r.id}/workflow`, { method: 'POST', body: JSON.stringify({ action, note }) })));
      toast.ok(action === 'publish' ? `Objavljeno: ${ok.length}` : `Povučeno s portala: ${ok.length}`);
      setPicked(new Set());
      load();
    } catch (e: any) { toast.err(e.message); }
  }
  async function removeMany(ids: string[]) {
    if (!ids.length || !confirm(`Trajno obrisati ${ids.length} objav${ids.length === 1 ? 'u' : 'e'}? Ova radnja se ne može poništiti.`)) return;
    try {
      await Promise.all(ids.map((id) => adminFetch(`/admin/posts/${id}`, { method: 'DELETE' })));
      toast.ok('Obrisano');
      setPicked(new Set());
      load();
    } catch (e: any) { toast.err(e.message); }
  }
  function exportCsv() {
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [['Naslov', 'Vrsta', 'Resor', 'Status', 'Objavljeno', 'Pregleda'].join(';'), ...rows.map((r) => [r.title, POST_TYPE[r.type], r.category, r.status, dateShort(r.publishedAt), r.views].map(esc).join(';'))];
    const url = URL.createObjectURL(new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' }));
    Object.assign(document.createElement('a'), { href: url, download: 'mtto-objave.csv' }).click();
    URL.revokeObjectURL(url);
  }
  const toggle = (id: string) => setPicked((s) => { const x = new Set(s); x.has(id) ? x.delete(id) : x.add(id); return x; });
  const allPicked = shown.length > 0 && shown.every((r) => picked.has(r.id));

  return (
    <>
      <PageTitle list title="Objave i vijesti" kicker={`${(all?.length ?? 0)} zapisa · ${views.toLocaleString('bs-BA')} pregleda ukupno · vijesti, javni pozivi i saopćenja`} />

      <Toolbar search={<SearchInput value={q} onChange={setQ} />} mobileAction={canPost ? <Link href="/admin/objave/nova" className={btnPrimary}><Plus />Nova objava</Link> : undefined} tabs={<Tabs<St> value={status} onChange={setStatus} items={[{ value: '', label: 'Sve', count: all?.length ?? 0 }, { value: 'NA_ODOBRENJU', label: 'Na odobrenju', count: n('NA_ODOBRENJU') }, { value: 'OBJAVLJENO', label: 'Objavljeno', count: n('OBJAVLJENO') }, { value: 'NACRT', label: 'Nacrti', count: n('NACRT') + n('VRACENO') }, { value: 'ZAKAZANO', label: 'Zakazano', count: n('ZAKAZANO') }, { value: 'POVUCENO', label: 'Povučeno', count: n('POVUCENO') }]} />}>
        <select className={input} value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Resor"><option value="">Svi resori</option>{CATS.map((c) => <option key={c}>{c}</option>)}</select>
        <button type="button" onClick={exportCsv} className={btnSecondary}><Download01 />Izvoz CSV</button>
        {canPost && <Link href="/admin/objave/nova" className={btnPrimary}><Plus />Nova objava</Link>}
      </Toolbar>

      {(q || mySectors.length > 0) && (
        <div className="-mt-2 mb-[var(--cm-razmak-sekcija)] flex flex-wrap items-center gap-3 text-[14px] text-cm-t2">
          {q && <span className="inline-flex items-center gap-1.5 rounded-full bg-cm-akt py-1 pl-3 pr-1.5 font-medium text-cm-tb">Pretraga: „{q}“<button type="button" onClick={() => setQ('')} className="rounded-full p-0.5 hover:bg-cm-brb" aria-label="Ukloni pretragu"><XClose size={14} /></button></span>}
          {mySectors.length > 0 && <label className="flex items-center gap-2 font-medium"><input type="checkbox" className={checkbox} checked={mineOnly} onChange={(e) => setMineOnly(e.target.checked)} />Samo moji resori</label>}
        </div>
      )}

      {picked.size > 0 && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-cm-c border border-cm-ob bg-cm-akt px-4 py-2.5">
          <span className="text-[14px] font-semibold text-cm-tb">Odabrano: {picked.size}</span>
          <div className="flex flex-wrap gap-2">
            {canPublish && <button type="button" onClick={() => setStatusOf([...picked], 'publish')} className={btnPrimary}><UploadCloud02 />Objavi</button>}
            {canPublish && <button type="button" onClick={() => setStatusOf([...picked], 'withdraw')} className={btnSecondary}><Archive />Povuci s portala</button>}
            <button type="button" onClick={() => removeMany([...picked])} className={`${btnSecondary} !text-cm-er [&_svg]:!text-cm-er`}><Trash01 />Obriši</button>
          </div>
        </div>
      )}

      <TableCard mobile={<>
        {all === null && <div className="h-32 animate-pulse rounded-cm-c bg-cm-hover" />}
        {all && rows.length === 0 && <EmptyState icon={Announcement01} title="Nema objava">Nijedna objava ne odgovara filterima.</EmptyState>}
        {shown.map((r) => (
          <MobileCard key={r.id} href={`/admin/objave/${r.id}`} top={<><StatusChip status={r.status} /><span>{POST_TYPE[r.type]} · {r.category}{r.isDemo && ' · Demo'}</span></>} title={r.title}
            meta={<><span className="tabular-nums">{dateShort(r.publishedAt)}</span><span className="inline-flex items-center gap-1"><Eye size={16} />{r.views.toLocaleString('bs-BA')}</span></>} />
        ))}
        {pages > 1 && <Pagination page={page} pages={pages} onPage={setPage} />}
      </>} footer={<Pagination page={page} pages={pages} onPage={setPage} perPage={per} onPerPage={(v) => { setPer(v); setPage(1); }} />}>
        <table className="w-full min-w-[900px]">
          <thead><tr>
            <th className={`${th} w-[42px]`}><input type="checkbox" className={checkbox} checked={allPicked} onChange={() => setPicked(allPicked ? new Set() : new Set(shown.map((r) => r.id)))} aria-label="Označi sve" /></th>
            <th className={th}>Naslov</th><th className={`${th} w-[140px]`}>Resor</th><th className={`${th} w-[110px]`}>Vrsta</th><th className={`${th} w-[130px]`}>Status</th><th className={`${th} w-[120px]`}>Objavljeno</th><th className={`${th} w-[80px]`}>Pregledi</th><th className={`${th} w-[64px]`}><span className="sr-only">Radnje</span></th>
          </tr></thead>
          <tbody>
            {all === null && <tr><td colSpan={8} className={td}><div className="h-24 animate-pulse rounded-[8px] bg-cm-hover" /></td></tr>}
            {all && rows.length === 0 && <tr><td colSpan={8}><EmptyState icon={Announcement01} title="Nema objava" action={canPost ? <Link href="/admin/objave/nova" className={btnPrimary}><Plus />Nova objava</Link> : undefined}>Nijedna objava ne odgovara filterima.</EmptyState></td></tr>}
            {shown.map((r) => (
              <tr key={r.id} className={`${tr} ${picked.has(r.id) ? 'bg-cm-akt' : ''}`}>
                <td className={td}><input type="checkbox" className={checkbox} checked={picked.has(r.id)} onChange={() => toggle(r.id)} aria-label={`Označi ${r.title}`} /></td>
                <td className={`${td} max-w-0`}><Link href={`/admin/objave/${r.id}`} className="block truncate font-medium text-cm-t1 hover:text-cm-tb">{r.title}</Link></td>
                <td className={`${td} whitespace-nowrap`}>{r.category}{r.isDemo && ' · Demo'}</td>
                <td className={`${td} whitespace-nowrap`}>{POST_TYPE[r.type]}</td>
                <td className={td}><StatusChip status={r.status} /></td>
                <td className={`${td} whitespace-nowrap tabular-nums`}>{dateShort(r.publishedAt)}</td>
                <td className={`${td} tabular-nums`}>{r.views.toLocaleString('bs-BA')}</td>
                <td className={`${td} text-right`}>
                  <RowMenu label={`Radnje: ${r.title}`} items={[
                    { label: 'Uredi', icon: Edit01, href: `/admin/objave/${r.id}` },
                    { label: 'Pregledaj na portalu', icon: Eye, href: `/vijesti/${r.slug}`, external: true, hidden: r.status !== 'OBJAVLJENO' },
                    { label: 'Objavi', icon: UploadCloud02, onClick: () => setStatusOf([r.id], 'publish'), hidden: !canPublish || r.status === 'OBJAVLJENO' },
                    { label: 'Povuci s portala', icon: XClose, danger: true, onClick: () => setStatusOf([r.id], 'withdraw'), hidden: !canPublish || !['OBJAVLJENO', 'ZAKAZANO'].includes(r.status) },
                    { label: 'Obriši', icon: Trash01, danger: true, onClick: () => removeMany([r.id]) },
                  ]} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableCard>
      {toast.node}
    </>
  );
}
