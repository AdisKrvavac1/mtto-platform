'use client';
// F4-07: javne konsultacije u CMS-u.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { adminFetch, useCan } from '@/lib/adminApi';
import { dateShort } from '@/lib/format';
import { KINDS, PHASE, type Phase } from '@/lib/consultations';
import { Badge, Card, EmptyState, PageTitle, btnPrimary, td, th, tr, useToast } from '@/components/admin/ui';
import { MessageChatSquare, Plus } from '@untitledui/icons';

type Row = { id: string; slug: string; title: string; kind: string; opensAt: string; closesAt: string; published: boolean; reportPublishedAt: string | null; isDemo: boolean; commentCount: number; openCount: number; phase: Phase };

export default function ConsultationsAdmin() {
  const toast = useToast();
  const router = useRouter();
  const canWrite = useCan('objave', 'write');
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => { adminFetch<Row[]>('/admin/consultations').then(setRows).catch((e) => toast.err(e.message)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  async function create() {
    try { const c = await adminFetch<{ id: string }>('/admin/consultations', { method: 'POST', body: JSON.stringify({ title: 'Nove javne konsultacije' }) }); router.push(`/admin/konsultacije/${c.id}`); }
    catch (e: any) { toast.err(e.message); }
  }
  return (
    <>
      <PageTitle kicker="Nacrti na javnom uvidu, primjedbe građana i izvještaj s odgovorom na svaku primjedbu." crumbs={['Javne konsultacije']} title="Javne konsultacije">
        {canWrite && <button type="button" className={btnPrimary} onClick={create}><Plus />Nove konsultacije</button>}
      </PageTitle>
      <Card className="overflow-hidden">
        {!rows ? <div className="m-6 h-40 animate-pulse rounded-[12px] bg-[#f5f5f5]" /> : rows.length === 0 ? <EmptyState icon={MessageChatSquare} title="Još nema konsultacija" /> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[820px]">
            <thead><tr><th className={th}>Konsultacije</th><th className={th}>Rok</th><th className={th}>Primjedbe</th><th className={th}>Stanje</th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.id} className={tr}>
                <td className={td}><Link href={`/admin/konsultacije/${r.id}`} className="font-medium text-[#171717] hover:underline">{r.title}</Link><span className="block text-[12px] text-[#737373]">{KINDS[r.kind]}</span></td>
                <td className={`${td} whitespace-nowrap`}>{dateShort(r.opensAt)} – {dateShort(r.closesAt)}</td>
                <td className={`${td} tabular-nums`}>{r.commentCount}{r.openCount > 0 && r.phase === 'ZATVORENA' && <Badge tone="warning" className="ml-2">{r.openCount} bez odgovora</Badge>}</td>
                <td className={td}><span className="flex flex-wrap gap-1.5">{r.published ? <Badge tone={PHASE[r.phase].tone} dot>{PHASE[r.phase].label}</Badge> : <Badge tone="gray" dot>Skriveno</Badge>}{r.isDemo && <Badge tone="warning">Demo</Badge>}</span></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </Card>
      {toast.node}
    </>
  );
}
