'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { adminFetch, useCan } from '@/lib/adminApi';
import { PHASE, km, type CmsCall } from '@/lib/calls';
import { dateShort } from '@/lib/format';
import { Badge, EmptyState, MetricCard, MobileCard, PageTitle, RowMenu, SearchInput, TableCard, Toolbar, btnPrimary, td, th, tr, useToast } from '@/components/admin/ui';
import { Edit01, Plus, Ticket01 } from '@untitledui/icons';

export default function CallsAdmin() {
  const toast = useToast();
  const canWrite = useCan('pozivi', 'write');
  const [rows, setRows] = useState<CmsCall[] | null>(null);
  useEffect(() => { adminFetch<CmsCall[]>('/admin/calls').then(setRows).catch((e) => toast.err(e.message)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const open = (rows ?? []).filter((c) => c.phase === 'OTVOREN');
  const [q, setQ] = useState('');
  const list = (rows ?? []).filter((c) => !q || c.title.toLowerCase().includes(q.toLowerCase()));
  const action = canWrite ? <Link href="/admin/pozivi/novi" className={btnPrimary}><Plus />Novi poziv</Link> : undefined;
  return (
    <>
      <PageTitle list title="Javni pozivi" kicker="Javni pozivi za sufinansiranje: rok, online prijava kroz e-pisarnicu i objava liste korisnika." />
      <Toolbar search={<SearchInput value={q} onChange={setQ} placeholder="Pretraži pozive" />} mobileAction={action} tabs={<div className="hidden w-[260px] lg:block"><SearchInput value={q} onChange={setQ} placeholder="Pretraži pozive" /></div>}>{action}</Toolbar>
      <div className="mb-[var(--cm-razmak-sekcija)] grid grid-cols-2 gap-[var(--cm-razmak-kartica)] xl:grid-cols-4">
        <MetricCard title="Otvoreni pozivi" value={open.length} footer={<span className="text-cm-ok">{km(open.reduce((t, c) => t + (c.budget ?? 0), 0))}</span>} />
        <MetricCard title="Prijave u otvorenim" value={open.reduce((t, c) => t + (c.applications ?? 0), 0)} footer="kroz e-pisarnicu" />
        <MetricCard title="Čeka listu korisnika" value={(rows ?? []).filter((c) => c.phase === 'ZATVOREN').length} footer="zatvoreni, bez objavljene liste" />
        <MetricCard title="Dodijeljeno ukupno" value={km((rows ?? []).filter((c) => c.resultsPublished).reduce((t, c) => t + (c.awarded ?? 0), 0))} footer="objavljene liste" />
      </div>
      <TableCard mobile={<>{list.map((c) => <MobileCard key={c.id} href={`/admin/pozivi/${c.id}`} top={<><Badge tone={PHASE[c.phase].tone} dot>{PHASE[c.phase].label}</Badge><span>{c.sector ?? 'Bez sektora'}</span></>} title={c.title} meta={<><span>{dateShort(c.closesAt)}</span><span>{km(c.budget)}</span></>} />)}</>}>
        {!rows ? <div className="m-6 h-40 animate-pulse rounded-[12px] bg-cm-hover" /> : list.length === 0 ? <EmptyState icon={Ticket01} title="Nema poziva" /> : (
          <table className="w-full min-w-[900px]">
            <thead><tr><th className={th}>Poziv</th><th className={`${th} w-[170px]`}>Status</th><th className={`${th} w-[210px]`}>Rok</th><th className={`${th} w-[120px] !text-right`}>Sredstva</th><th className={`${th} w-[90px] !text-right`}>Prijava</th><th className={`${th} w-[100px] !text-right`}>Korisnika</th><th className={`${th} w-[64px]`}><span className="sr-only">Radnje</span></th></tr></thead>
            <tbody>{list.map((c) => (
              <tr key={c.id} className={tr}>
                <td className={`${td} max-w-0`}><Link href={`/admin/pozivi/${c.id}`} className="block truncate font-medium text-cm-t1 hover:text-cm-tb">{c.title}</Link><span className="text-[12px] leading-[18px] text-cm-t3">{c.sector ?? 'Bez sektora'}{c.formTitle ? ' · online prijava' : ''}{c.isDemo ? ' · primjer' : ''}</span></td>
                <td className={td}><Badge tone={PHASE[c.phase].tone} dot>{PHASE[c.phase].label}</Badge></td>
                <td className={`${td} whitespace-nowrap tabular-nums`}>{dateShort(c.opensAt)} – {dateShort(c.closesAt)}</td>
                <td className={`${td} text-right font-semibold tabular-nums text-cm-t1`}>{km(c.budget)}</td>
                <td className={`${td} text-right font-semibold tabular-nums text-cm-t1`}>{c.phase === 'OTVOREN' || c.applications ? c.applications ?? 0 : '—'}</td>
                <td className={`${td} text-right font-semibold tabular-nums text-cm-t1`}>{c.awards ?? 0}</td>
                <td className={`${td} text-right`}><RowMenu label={`Radnje: ${c.title}`} items={[{ label: 'Uredi poziv', icon: Edit01, href: `/admin/pozivi/${c.id}` }]} /></td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </TableCard>
      {toast.node}
    </>
  );
}
