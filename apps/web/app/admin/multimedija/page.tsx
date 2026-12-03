'use client';
// Multimedija: foto albumi za portal (/foto-albumi). Fotografije s autorom, licencom i opisom za čitače ekrana.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { adminFetch, useCan } from '@/lib/adminApi';
import { dateShort } from '@/lib/format';
import { Badge, Card, EmptyState, PageTitle, btnPrimary, btnSecondary, useToast } from '@/components/admin/ui';
import { Image01, LinkExternal01, Plus } from '@untitledui/icons';

type Album = { id: string; slug: string; title: string; place: string; published: boolean; photoCount: number; cover: string | null; updatedAt: string };

export default function Multimedija() {
  const toast = useToast();
  const router = useRouter();
  const canWrite = useCan('mediji', 'write');
  const [rows, setRows] = useState<Album[] | null>(null);
  useEffect(() => { adminFetch<Album[]>('/admin/albums').then(setRows).catch((e) => toast.err(e.message)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  async function create() {
    try { const a = await adminFetch<{ id: string }>('/admin/albums', { method: 'POST', body: JSON.stringify({ title: 'Novi album' }) }); router.push(`/admin/multimedija/${a.id}`); } catch (e: any) { toast.err(e.message); }
  }
  return (
    <>
      <PageTitle kicker="Foto albumi na portalu: destinacije, zaštićena područja, događaji. Svaka fotografija ima autora, licencu i opis." crumbs={['Multimedija']} title="Multimedija">
        <a href="/foto-albumi" target="_blank" className={btnSecondary}><LinkExternal01 />Foto albumi</a>
        {canWrite && <button type="button" className={btnPrimary} onClick={create}><Plus />Novi album</button>}
      </PageTitle>
      {!rows ? <div className="h-64 animate-pulse rounded-[12px] bg-[#f5f5f5]" /> : rows.length === 0 ? <Card><EmptyState icon={Image01} title="Još nema albuma">Napravite album i učitajte fotografije. Objavljuju se samo fotografije s poznatim autorom.</EmptyState></Card> : (
        <ul className="grid grid-cols-2 gap-3 md:gap-6 xl:grid-cols-4">
          {rows.map((a) => (
            <li key={a.id}>
              <Link href={`/admin/multimedija/${a.id}`} className="group block overflow-hidden rounded-[12px] bg-white ring-1 ring-inset ring-[#e5e5e5] hover:ring-[var(--br-300)]">
                <span className="flex aspect-[4/3] items-center justify-center overflow-hidden bg-[#fafafa]">{a.cover ? <img src={`/api/media/${a.cover}`} alt="" className="size-full object-cover" /> : <Image01 className="size-8 text-[#d4d4d4]" />}</span>
                <span className="block p-4">
                  <span className="block truncate text-[16px] font-semibold text-[#171717] group-hover:text-[var(--br-700)]">{a.title}</span>
                  <span className="mt-1 flex items-center justify-between text-[12px] text-[#737373]"><span>{a.photoCount} fotografija · {dateShort(a.updatedAt)}</span>{a.published ? <Badge tone="success" dot>Na portalu</Badge> : <Badge tone="gray" dot>Skriveno</Badge>}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {toast.node}
    </>
  );
}
