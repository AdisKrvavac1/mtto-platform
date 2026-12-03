'use client';
// F4-03: kontrolne liste za samoprocjenu trgovaca (kasnije i za inspekciju, F4-09).
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { adminFetch, useCan } from '@/lib/adminApi';
import { dateShort } from '@/lib/format';
import { Badge, Card, EmptyState, PageTitle, btnPrimary, td, th, tr, useToast } from '@/components/admin/ui';
import { ClipboardCheck, Plus } from '@untitledui/icons';

type Row = { id: string; slug: string; title: string; sector: string | null; audience: string; published: boolean; verified: boolean; updatedAt: string; itemCount: number };

export default function ChecklistsAdmin() {
  const toast = useToast();
  const router = useRouter();
  const canWrite = useCan('registri', 'write');
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => { adminFetch<Row[]>('/admin/checklists').then(setRows).catch((e) => toast.err(e.message)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  async function create() {
    try { const c = await adminFetch<{ id: string }>('/admin/checklists', { method: 'POST', body: JSON.stringify({ title: 'Nova kontrolna lista' }) }); router.push(`/admin/kontrolne-liste/${c.id}`); }
    catch (e: any) { toast.err(e.message); }
  }
  return (
    <>
      <PageTitle kicker="Pitanja koja trgovci prolaze na portalu prije inspekcije. Odgovori se ne čuvaju; neprovjerene liste na portalu nose oznaku „u pripremi“." crumbs={['Kontrolne liste']} title="Kontrolne liste">
        {canWrite && <button type="button" className={btnPrimary} onClick={create}><Plus />Nova lista</button>}
      </PageTitle>
      <Card className="overflow-hidden">
        {!rows ? <div className="m-6 h-40 animate-pulse rounded-[12px] bg-[#f5f5f5]" /> : rows.length === 0 ? <EmptyState icon={ClipboardCheck} title="Još nema kontrolnih lista" /> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[720px]">
            <thead><tr><th className={th}>Lista</th><th className={th}>Za</th><th className={th}>Pitanja</th><th className={th}>Stanje</th><th className={th}>Izmijenjeno</th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.id} className={tr}>
                <td className={td}><Link href={`/admin/kontrolne-liste/${r.id}`} className="font-medium text-[#171717] hover:underline">{r.title}</Link>{r.sector && <span className="block text-[12px] text-[#737373]">{r.sector}</span>}</td>
                <td className={td}>{r.audience}</td>
                <td className={`${td} tabular-nums`}>{r.itemCount ?? 0}</td>
                <td className={td}><span className="flex flex-wrap gap-1.5">{r.published ? <Badge tone="success" dot>Na portalu</Badge> : <Badge tone="gray" dot>Skriveno</Badge>}{r.verified ? <Badge tone="brand">Provjereno</Badge> : <Badge tone="warning">U pripremi</Badge>}</span></td>
                <td className={`${td} whitespace-nowrap`}>{dateShort(r.updatedAt)}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </Card>
      {toast.node}
    </>
  );
}
