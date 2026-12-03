'use client';
import { useEffect, useState } from 'react';
import { adminFetch, useCan } from '@/lib/adminApi';
import { dateShort } from '@/lib/format';
import { Badge, Card, EmptyState, MetricCard, PageTitle, Tabs, btnSecondary, iconBtn, input, td, th, tr, useToast } from '@/components/admin/ui';
import { Mail01, Rss01, SearchLg, Trash01 } from '@untitledui/icons';

type Row = { id: string; email: string; topics: string[]; status: 'AKTIVNA' | 'CEKA_POTVRDU' | 'ODJAVLJENA'; createdAt: string; confirmedAt: string | null; unsubscribedAt: string | null; lastDigestAt: string | null };
type Res = { stats: Record<string, number>; items: Row[] };
const TOPIC: Record<string, string> = { VIJEST: 'Vijesti', JAVNI_POZIV: 'Javni pozivi', SAOPCENJE: 'Saopćenja' };
const STATUS: Record<Row['status'], [string, 'success' | 'warning' | 'gray']> = { AKTIVNA: ['Aktivna', 'success'], CEKA_POTVRDU: ['Čeka potvrdu', 'warning'], ODJAVLJENA: ['Odjavljena', 'gray'] };

/** F4-11: pregled pretplatnika. Adrese su djelomično skrivene; pretraga samo po tačnoj adresi (zahtjev za brisanje). */
export default function SubscribersAdmin() {
  const toast = useToast();
  const canDelete = useCan('pretplate', 'delete');
  const [status, setStatus] = useState<'' | Row['status']>('AKTIVNA');
  const [q, setQ] = useState('');
  const [data, setData] = useState<Res | null>(null);
  const load = (s = status, needle = q) => adminFetch<Res>(`/admin/subscriptions?status=${s}&q=${encodeURIComponent(needle.trim())}`).then(setData).catch((e) => toast.err(e.message));
  useEffect(() => { void load(); }, [status]); // eslint-disable-line react-hooks/exhaustive-deps
  async function remove(r: Row) {
    if (!confirm(`Trajno obrisati pretplatu ${r.email}? Ovo se ne može vratiti.`)) return;
    try { await adminFetch(`/admin/subscriptions/${r.id}`, { method: 'DELETE' }); toast.ok('Pretplata je obrisana.'); void load(); } catch (e: any) { toast.err(e.message); }
  }
  const s = data?.stats ?? {};
  return (
    <>
      <PageTitle crumbs={['Pretplatnici']} title="Pretplatnici na obavijesti" kicker="Dnevni pregled novih objava ide od 08:00, samo pretplatnicima koji su potvrdili adresu i samo kad ima novih objava izabranih vrsta. Adrese su djelomično skrivene.">
        <a href="/rss.xml" target="_blank" rel="noreferrer" className={btnSecondary}><Rss01 />RSS feed</a>
      </PageTitle>
      <div className="mb-6 grid grid-cols-2 gap-3 md:gap-6 lg:grid-cols-4">
        <MetricCard title="Aktivne pretplate" value={s.active ?? '—'} icon={Mail01} />
        <MetricCard title="Vijesti" value={s.VIJEST ?? '—'} />
        <MetricCard title="Javni pozivi" value={s.JAVNI_POZIV ?? '—'} />
        <MetricCard title="Saopćenja" value={s.SAOPCENJE ?? '—'} />
      </div>
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-[#e5e5e5] px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
          <Tabs value={status} onChange={setStatus} items={[{ value: 'AKTIVNA', label: 'Aktivne', count: s.active }, { value: 'CEKA_POTVRDU', label: 'Čekaju potvrdu', count: s.pending }, { value: 'ODJAVLJENA', label: 'Odjavljene', count: s.unsubscribed }, { value: '', label: 'Sve' }]} />
          <form onSubmit={(e) => { e.preventDefault(); void load(status, q); }} className="flex gap-2 lg:w-[360px]">
            <input className={input} type="email" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tačna e-mail adresa" aria-label="Pronađi po tačnoj e-mail adresi" />
            <button type="submit" className={btnSecondary} aria-label="Traži"><SearchLg /></button>
          </form>
        </div>
        {!data ? <div className="m-6 h-40 animate-pulse rounded-[12px] bg-[#f5f5f5]" /> : data.items.length === 0 ? <EmptyState icon={Mail01} title={q ? 'Nema pretplate s tom adresom' : 'Još nema pretplatnika'}>Prijava je na portalu, stranica Obavijesti i obrazac u podnožju.</EmptyState> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[760px]">
            <thead><tr><th className={th}>Adresa</th><th className={th}>Obavijesti</th><th className={th}>Stanje</th><th className={th}>Prijava</th><th className={th}>Zadnji pregled</th>{canDelete && <th className={th}><span className="sr-only">Radnje</span></th>}</tr></thead>
            <tbody>{data.items.map((r) => (
              <tr key={r.id} className={tr}>
                <td className={`${td} font-medium text-[#171717]`}>{r.email}</td>
                <td className={td}><span className="flex flex-wrap gap-1.5">{r.topics.map((t) => <Badge key={t} tone="gray">{TOPIC[t] ?? t}</Badge>)}</span></td>
                <td className={td}><Badge tone={STATUS[r.status][1]} dot>{STATUS[r.status][0]}</Badge></td>
                <td className={`${td} whitespace-nowrap`}>{dateShort(r.createdAt)}</td>
                <td className={`${td} whitespace-nowrap`}>{r.lastDigestAt ? dateShort(r.lastDigestAt) : '—'}</td>
                {canDelete && <td className={`${td} text-right`}><button type="button" className={iconBtn} aria-label="Obriši pretplatu" onClick={() => remove(r)}><Trash01 /></button></td>}
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </Card>
      {toast.node}
    </>
  );
}
