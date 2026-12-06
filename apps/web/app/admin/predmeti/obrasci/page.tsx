'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { adminFetch, useCan } from '@/lib/adminApi';
import type { CmsForm } from '@/lib/cases';
import { Badge, EmptyState, MobileCard, PageTitle, RowMenu, SearchInput, TableCard, Toolbar, btnPrimary, btnSecondary, td, th, tr, useToast } from '@/components/admin/ui';
import { Edit01, Eye, File06, Mail01, Plus } from '@untitledui/icons';

export default function FormsAdmin() {
  const canPublish = useCan('predmeti', 'publish');
  const toast = useToast();
  const [rows, setRows] = useState<CmsForm[] | null>(null);
  useEffect(() => { adminFetch<CmsForm[]>('/admin/forms').then(setRows).catch((e) => toast.err(e.message)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [q, setQ] = useState('');
  const list = (rows ?? []).filter((f) => !q || f.title.toLowerCase().includes(q.toLowerCase()));
  const action = canPublish ? <Link href="/admin/predmeti/obrasci/novi" className={btnPrimary}><Plus />Novi obrazac</Link> : undefined;
  return (
    <>
      <PageTitle title="Elektronski obrasci" kicker="E-pisarnica › Elektronski zahtjevi koje građani podnose na portalu. Svaki podneseni obrazac postaje predmet u e-pisarnici." />
      <Toolbar search={<SearchInput value={q} onChange={setQ} placeholder="Pretraži obrasce" />} mobileAction={action} tabs={<div className="hidden w-[260px] lg:block"><SearchInput value={q} onChange={setQ} placeholder="Pretraži obrasce" /></div>}>
        <Link href="/admin/predmeti" className={btnSecondary}><Mail01 />E-pisarnica</Link>
        {action}
      </Toolbar>
      <TableCard mobile={<>{list.map((f) => <MobileCard key={f.id} href={`/admin/predmeti/obrasci/${f.id}`} top={<>{f.isDemo ? <Badge tone="warning" dot>Probni</Badge> : f.active ? <Badge tone="success" dot>Aktivan</Badge> : <Badge tone="gray" dot>Isključen</Badge>}<span>{f.slaDays} dana</span></>} title={f.title} meta={<><span>{f.caseCount ?? 0} predmeta</span><span>{f.openCount ?? 0} otvorenih</span></>} />)}</>}>
        {!rows ? <div className="m-6 h-40 animate-pulse rounded-[12px] bg-cm-hover" /> : list.length === 0 ? <EmptyState icon={File06} title="Nema obrazaca" /> : (
          <table className="w-full min-w-[820px]">
            <thead><tr><th className={th}>Obrazac</th><th className={`${th} w-[110px]`}>Rok</th><th className={`${th} w-[100px] !text-right`}>Predmeta</th><th className={`${th} w-[100px] !text-right`}>Otvorenih</th><th className={`${th} w-[130px]`}>Portal</th><th className={`${th} w-[64px]`}><span className="sr-only">Radnje</span></th></tr></thead>
            <tbody>{list.map((f) => (
              <tr key={f.id} className={tr}>
                <td className={td}><Link href={`/admin/predmeti/obrasci/${f.id}`} className="block font-medium text-cm-t1 hover:text-cm-tb">{f.title}</Link><span className="text-[12px] leading-[18px] text-cm-t3">{f.fields.length} polja · prilozi: {f.attachments === 'NE' ? 'ne' : f.attachments === 'OBAVEZNO' ? 'obavezni' : 'neobavezni'}</span></td>
                <td className={`${td} whitespace-nowrap`}>{f.slaDays} dana</td>
                <td className={`${td} text-right font-semibold tabular-nums text-cm-t1`}>{f.caseCount ?? 0}</td>
                <td className={`${td} text-right font-semibold tabular-nums text-cm-t1`}>{f.openCount ?? 0}</td>
                <td className={td}>{f.isDemo ? <Badge tone="warning" dot>Probni</Badge> : f.active ? <Badge tone="success" dot>Aktivan</Badge> : <Badge tone="gray" dot>Isključen</Badge>}</td>
                <td className={`${td} text-right`}><RowMenu label={`Radnje: ${f.title}`} items={[{ label: 'Uredi obrazac', icon: Edit01, href: `/admin/predmeti/obrasci/${f.id}` }, { label: 'Otvori na portalu', icon: Eye, href: `/e-usluge/obrasci/${f.slug}`, external: true, hidden: !f.active }]} /></td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </TableCard>
      {toast.node}
    </>
  );
}
