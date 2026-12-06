'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { adminFetch, useCan, useSectors } from '@/lib/adminApi';
import type { Registry } from '@/lib/registry';
import { dateTime } from '@/lib/format';
import { Badge, EmptyState, MobileCard, PageTitle, Pagination, RowMenu, SearchInput, TableCard, Toolbar, btnPrimary, btnSecondary, td, th, tr, useToast } from '@/components/admin/ui';
import { Database01, Edit01, Eye, Link01, Plus } from '@untitledui/icons';

export default function RegistriesAdmin() {
  const canPublish = useCan('registri', 'publish');
  const sectors = useSectors();
  const [rows, setRows] = useState<Registry[] | null>(null);
  const toast = useToast();
  useEffect(() => { adminFetch<Registry[]>('/admin/registries').then(setRows).catch((e) => toast.err(e.message)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const sectorName = (k: string | null) => (k ? sectors.find((s) => s.key === k)?.name ?? k : 'Svi sektori');

  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [per, setPer] = useState(10);
  const list = (rows ?? []).filter((r) => !q || r.name.toLowerCase().includes(q.toLowerCase()));
  const all = [...list.map((r) => ({ ...r, permits: false })), ...(!q || 'okolišne dozvole'.includes(q.toLowerCase()) ? [{ permits: true } as any] : [])];
  const pages = Math.max(1, Math.ceil(all.length / per));
  const shown = all.slice((page - 1) * per, page * per);
  const portal = (pub: boolean, slug: string) => pub ? <a href={`/registri/${slug}`} target="_blank" rel="noopener"><Badge tone="success" dot>Objavljeno</Badge></a> : <Badge tone="gray" dot>Interni</Badge>;
  const action = canPublish ? <Link href="/admin/registri/novi" className={btnPrimary}><Plus />Novi registar</Link> : undefined;

  return (
    <>
      <PageTitle list title="Javni registri" kicker="Jedan alat za sve javne registre: polja, unos, uvoz iz Excela, javna pretraga, karta i API." />
      <Toolbar search={<SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Pretraži registre" />} mobileAction={action}
        tabs={<div className="hidden w-[260px] lg:block"><SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Pretraži registre" /></div>}>
        <a className={btnSecondary} href="/api/registries" target="_blank" rel="noopener"><Link01 />Javni API</a>
        {action}
      </Toolbar>
      <TableCard footer={<Pagination page={page} pages={pages} onPage={setPage} perPage={per} onPerPage={(v) => { setPer(v); setPage(1); }} />}
        mobile={<>{shown.map((r: any) => r.permits
          ? <MobileCard key="doz" href="/admin/registri/okolisne-dozvole" top={<><Badge tone="success" dot>Objavljeno</Badge><span>Zaštita okoliša</span></>} title="Okolišne dozvole" meta="Namjenski registar s dokumentima i rokovima obnove" />
          : <MobileCard key={r.id} href={`/admin/registri/${r.id}`} top={<>{r.public ? <Badge tone="success" dot>Objavljeno</Badge> : <Badge tone="gray" dot>Interni</Badge>}<span>{sectorName(r.sector)}</span></>} title={r.name} meta={<><span>{r.count ?? 0} zapisa</span><span>{r.fields.length} polja</span></>} />)}</>}>
        <table className="w-full min-w-[860px]">
          <thead><tr><th className={th}>Registar</th><th className={`${th} w-[200px]`}>Sektor</th><th className={`${th} w-[90px] !text-right`}>Zapisi</th><th className={`${th} w-[130px]`}>Portal</th><th className={`${th} w-[170px]`}>Posljednja izmjena</th><th className={`${th} w-[64px]`}><span className="sr-only">Radnje</span></th></tr></thead>
          <tbody>
            {!rows && <tr><td colSpan={6} className={td}><div className="h-24 animate-pulse rounded-[8px] bg-cm-hover" /></td></tr>}
            {rows && rows.length === 0 && !q && <tr><td colSpan={6}><EmptyState icon={Database01} title="Još nema registara">Registar se pravi bez programiranja: definišete polja, a portal dobija pretragu, filtere, CSV i API.</EmptyState></td></tr>}
            {shown.map((r: any) => r.permits ? (
              <tr key="doz" className={tr}>
                <td className={td}><Link href="/admin/registri/okolisne-dozvole" className="block font-medium text-cm-t1 hover:text-cm-tb">Okolišne dozvole</Link><span className="text-[12px] leading-[18px] text-cm-t3">Namjenski registar s dokumentima i rokovima obnove</span></td>
                <td className={td}>Zaštita okoliša</td><td className={`${td} text-right`}>—</td><td className={td}>{portal(true, 'okolisne-dozvole')}</td><td className={td}>—</td>
                <td className={`${td} text-right`}><RowMenu items={[{ label: 'Otvori registar', icon: Edit01, href: '/admin/registri/okolisne-dozvole' }, { label: 'Pregledaj na portalu', icon: Eye, href: '/registri/okolisne-dozvole', external: true }]} /></td>
              </tr>
            ) : (
              <tr key={r.id} className={tr}>
                <td className={td}><Link href={`/admin/registri/${r.id}`} className="block font-medium text-cm-t1 hover:text-cm-tb">{r.name}</Link><span className="text-[12px] leading-[18px] text-cm-t3">{r.fields.length} polja{r.geo ? ' · s lokacijom' : ''}{r.isDemo ? ' · Demo podaci' : ''}</span></td>
                <td className={td}>{sectorName(r.sector)}</td>
                <td className={`${td} text-right font-semibold tabular-nums text-cm-t1`}>{r.count ?? 0}</td>
                <td className={td}>{portal(r.public, r.slug)}</td>
                <td className={`${td} whitespace-nowrap tabular-nums`}>{r.lastEntryAt || r.updatedAt ? dateTime(r.lastEntryAt ?? r.updatedAt) : '—'}</td>
                <td className={`${td} text-right`}><RowMenu label={`Radnje: ${r.name}`} items={[{ label: 'Uredi zapise i polja', icon: Edit01, href: `/admin/registri/${r.id}` }, { label: 'Pregledaj na portalu', icon: Eye, href: `/registri/${r.slug}`, external: true, hidden: !r.public }]} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableCard>
      {toast.node}
    </>
  );
}
