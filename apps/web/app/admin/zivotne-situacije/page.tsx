'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { adminFetch, useCan } from '@/lib/adminApi';
import { AUDIENCE } from '@/lib/lifeEvents';
import { dateShort } from '@/lib/format';
import { Badge, EmptyState, MobileCard, PageTitle, Pagination, RowMenu, SearchInput, TableCard, Tabs, Toolbar, btnPrimary, td, th, tr, useToast } from '@/components/admin/ui';
import { Compass03, Edit01, Eye, Plus, Trash01 } from '@untitledui/icons';

type Row = { id: string; slug: string; audience: 'GRADJANI' | 'PRIVREDA'; title: string; icon: string; sector: string | null; published: boolean; verified: boolean; position: number; updatedAt: string; stepCount: number };
type Aud = '' | 'PRIVREDA' | 'GRADJANI';

export default function LifeEventsAdmin() {
  const toast = useToast();
  const router = useRouter();
  const canWrite = useCan('objave', 'write');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [aud, setAud] = useState<Aud>('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [per, setPer] = useState(10);
  const load = () => adminFetch<Row[]>('/admin/life-events').then(setRows).catch((e) => toast.err(e.message));
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setPage(1), [aud, q]);
  const list = useMemo(() => (rows ?? []).filter((r) => (!aud || r.audience === aud) && (!q || r.title.toLowerCase().includes(q.toLowerCase()))), [rows, aud, q]);
  const pages = Math.max(1, Math.ceil(list.length / per));
  const shown = list.slice((page - 1) * per, page * per);
  const n = (a: Aud) => (rows ?? []).filter((r) => r.audience === a).length;

  async function create() {
    try { const e = await adminFetch<{ id: string }>('/admin/life-events', { method: 'POST', body: JSON.stringify({ title: 'Nova životna situacija', audience: 'GRADJANI', icon: 'help' }) }); router.push(`/admin/zivotne-situacije/${e.id}`); }
    catch (e: any) { toast.err(e.message); }
  }
  async function remove(r: Row) {
    if (!confirm(`Obrisati situaciju „${r.title}“? Ova radnja se ne može poništiti.`)) return;
    try { await adminFetch(`/admin/life-events/${r.id}`, { method: 'DELETE' }); toast.ok('Obrisano'); load(); } catch (e: any) { toast.err(e.message); }
  }
  const state = (r: Row) => r.verified ? <Badge tone="success" dot>Provjereno</Badge> : <Badge tone="warning" dot>U pripremi</Badge>;
  const sub = (r: Row) => `${r.published ? 'Na portalu' : 'Skriveno'} · ikona: ${r.icon}`;
  const menu = (r: Row) => [
    { label: 'Uredi', icon: Edit01, href: `/admin/zivotne-situacije/${r.id}` },
    { label: 'Pregledaj na portalu', icon: Eye, href: `/zivotne-situacije/${r.slug}`, external: true, hidden: !r.published },
    { label: 'Obriši', icon: Trash01, danger: true, onClick: () => remove(r), hidden: !canWrite },
  ];
  const action = canWrite ? <button type="button" className={btnPrimary} onClick={create}><Plus />Nova situacija</button> : undefined;

  return (
    <>
      <PageTitle list title="Životne situacije" kicker="Vodiči „korak po korak“ za građane i privredu: povezuju obrasce, propise, registre i kontakte. Neprovjereni sadržaj na portalu nosi oznaku „u pripremi“." />
      <Toolbar search={<SearchInput value={q} onChange={setQ} placeholder="Pretraži situacije" />} mobileAction={action}
        tabs={<Tabs<Aud> value={aud} onChange={setAud} items={[{ value: '', label: 'Sve', count: rows?.length ?? 0 }, { value: 'PRIVREDA', label: 'Za privredu', count: n('PRIVREDA') }, { value: 'GRADJANI', label: 'Za građane', count: n('GRADJANI') }]} />}>
        <div className="w-[260px]"><SearchInput value={q} onChange={setQ} placeholder="Pretraži situacije" /></div>
        {action}
      </Toolbar>
      <TableCard footer={<Pagination page={page} pages={pages} onPage={setPage} perPage={per} onPerPage={(v) => { setPer(v); setPage(1); }} />}
        mobile={<>{!rows && <div className="h-32 animate-pulse rounded-cm-c bg-cm-hover" />}{rows && list.length === 0 && <EmptyState icon={Compass03} title="Nema situacija" />}
          {shown.map((r) => <MobileCard key={r.id} href={`/admin/zivotne-situacije/${r.id}`} top={<>{state(r)}<span>{AUDIENCE[r.audience]}</span></>} title={r.title} meta={<><span>{r.stepCount} koraka</span><span>{dateShort(r.updatedAt)}</span></>} />)}
          {pages > 1 && <Pagination page={page} pages={pages} onPage={setPage} />}</>}>
        <table className="w-full min-w-[820px]">
          <thead><tr><th className={th}>Situacija</th><th className={`${th} w-[140px]`}>Za</th><th className={`${th} w-[90px] !text-right`}>Koraka</th><th className={`${th} w-[150px]`}>Stanje</th><th className={`${th} w-[130px]`}>Izmijenjeno</th><th className={`${th} w-[64px]`}><span className="sr-only">Radnje</span></th></tr></thead>
          <tbody>
            {!rows && <tr><td colSpan={6} className={td}><div className="h-24 animate-pulse rounded-[8px] bg-cm-hover" /></td></tr>}
            {rows && list.length === 0 && <tr><td colSpan={6}><EmptyState icon={Compass03} title="Nema situacija">Nijedna situacija ne odgovara pretrazi.</EmptyState></td></tr>}
            {shown.map((r) => (
              <tr key={r.id} className={tr}>
                <td className={td}><Link href={`/admin/zivotne-situacije/${r.id}`} className="block font-medium text-cm-t1 hover:text-cm-tb">{r.title}</Link><span className="text-[12px] leading-[18px] text-cm-t3">{sub(r)}</span></td>
                <td className={td}>{AUDIENCE[r.audience]}</td>
                <td className={`${td} text-right font-semibold tabular-nums text-cm-t1`}>{r.stepCount}</td>
                <td className={td}>{state(r)}</td>
                <td className={`${td} whitespace-nowrap tabular-nums`}>{dateShort(r.updatedAt)}</td>
                <td className={`${td} text-right`}><RowMenu label={`Radnje: ${r.title}`} items={menu(r)} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableCard>
      {toast.node}
    </>
  );
}
