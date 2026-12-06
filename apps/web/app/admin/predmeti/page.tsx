'use client';
// F2-05: e-pisarnica – predmeti iz elektronskih obrazaca.
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { adminFetch, useCan } from '@/lib/adminApi';
import { Due } from '@/components/admin/CaseBits';
import { CASE_STATUS, type CaseStatus, type CmsForm, daysLeft } from '@/lib/cases';
import { dateShort } from '@/lib/format';
import { Badge, EmptyState, MetricCard, MobileCard, PageTitle, Pagination, RowMenu, SearchInput, TableCard, Tabs, Toolbar, btnSecondary, input, td, th, tr, useToast } from '@/components/admin/ui';
import { Eye, File06, Inbox01 } from '@untitledui/icons';

type Item = { id: string; number: string; status: CaseStatus; applicantName: string; routedTo: string | null; anonymous: boolean; protectIdentity: boolean; receivedAt: string; dueAt: string; closedAt: string | null; formTitle: string; assigneeName: string | null; isDemo: boolean; lastSupplementAt: string | null; updatedAt: string };
type Res = { items: Item[]; total: number; counts: Partial<Record<CaseStatus, number>>; overdue: number };
type Tab = 'OTVORENI' | 'MOJI' | 'ROK' | 'ZATVORENI' | 'SVI';

export default function CasesInbox() {
  const toast = useToast();
  const canForms = useCan('predmeti', 'publish');
  const [tab, setTab] = useState<Tab>('OTVORENI');
  const [q, setQ] = useState('');
  const [form, setForm] = useState('');
  const [forms, setForms] = useState<CmsForm[]>([]);
  const [res, setRes] = useState<Res | null>(null);

  useEffect(() => { adminFetch<CmsForm[]>('/admin/forms').then(setForms).catch(() => {}); }, []);
  useEffect(() => {
    const p = new URLSearchParams({ limit: '100' });
    p.set('status', tab === 'MOJI' || tab === 'ROK' ? 'OTVORENI' : tab);
    if (tab === 'MOJI') p.set('mine', '1');
    if (tab === 'ROK') p.set('overdue', '1');
    if (q) p.set('q', q);
    if (form) p.set('form', form);
    const t = setTimeout(() => adminFetch<Res>(`/admin/cases?${p}`).then(setRes).catch((e) => toast.err(e.message)), q ? 250 : 0);
    return () => clearTimeout(t);
  }, [tab, q, form]); // eslint-disable-line react-hooks/exhaustive-deps

  const c = res?.counts ?? {};
  const open = (c.ZAPRIMLJEN ?? 0) + (c.U_OBRADI ?? 0) + (c.DOPUNA ?? 0);
  const [page, setPage] = useState(1);
  const [per, setPer] = useState(10);
  useEffect(() => setPage(1), [tab, q, form]);
  const items = res?.items ?? [];
  const pages = Math.max(1, Math.ceil(items.length / per));
  const shown = items.slice((page - 1) * per, page * per);
  const status = (i: (typeof items)[number]) => <><Badge tone={CASE_STATUS[i.status].tone} dot>{CASE_STATUS[i.status].label}</Badge>{i.status === 'DOPUNA' && i.lastSupplementAt && <p className="mt-1 text-[12px] font-medium text-cm-ok">Dopuna stigla {dateShort(i.lastSupplementAt)}</p>}</>;
  const empty = <EmptyState icon={Inbox01} title={tab === 'MOJI' ? 'Nemate dodijeljenih otvorenih predmeta' : tab === 'ROK' ? 'Nema predmeta s isteklim rokom' : 'Nema predmeta'}>{tab === 'OTVORENI' && !q ? 'Predmeti nastaju kad građanin podnese obrazac na portalu (E-usluge → Elektronski zahtjevi).' : null}</EmptyState>;

  return (
    <>
      <PageTitle list title="E-pisarnica" kicker="Zahtjevi podneseni elektronskim obrascima: prijem, obrada, dopune i rješenja, s rokovima i historijom." />
      <div className="mb-[var(--cm-razmak-sekcija)] flex justify-end max-lg:hidden"><Link href="/admin/predmeti/obrasci" className={btnSecondary}><File06 />{canForms ? 'Obrasci' : 'Pregled obrazaca'}</Link></div>

      <div className="mb-[var(--cm-razmak-sekcija)] grid grid-cols-2 gap-[var(--cm-razmak-kartica)] lg:grid-cols-4">
        <MetricCard title="Novi (zaprimljeni)" value={c.ZAPRIMLJEN ?? 0} footer={c.ZAPRIMLJEN ? <span className="text-cm-up">Čekaju referenta</span> : 'Nema novih'} />
        <MetricCard title="U obradi" value={c.U_OBRADI ?? 0} footer={`${c.DOPUNA ?? 0} čeka dopunu`} />
        <MetricCard title="Rok istekao" value={res?.overdue ?? 0} footer={res?.overdue ? <span className="text-cm-er">Potrebna hitna obrada</span> : <span className="text-cm-ok">Svi u roku</span>} />
        <MetricCard title="Zatvoreno" value={(c.RIJESEN ?? 0) + (c.ODBIJEN ?? 0) + (c.PROSLIJEDJEN ?? 0)} footer={`${c.ODBIJEN ?? 0} odbijeno · ${c.PROSLIJEDJEN ?? 0} proslijeđeno`} />
      </div>

      <Toolbar search={<SearchInput value={q} onChange={setQ} placeholder="Broj predmeta, podnosilac ili sadržaj" />} mobileAction={<Link href="/admin/predmeti/obrasci" className={btnSecondary}><File06 />{canForms ? 'Obrasci' : 'Pregled obrazaca'}</Link>}
        tabs={<Tabs<Tab> value={tab} onChange={setTab} items={[
          { value: 'OTVORENI', label: 'Otvoreni', count: open },
          { value: 'MOJI', label: 'Moji' },
          { value: 'ROK', label: 'Rok istekao', count: res?.overdue },
          { value: 'ZATVORENI', label: 'Zatvoreni' },
          { value: 'SVI', label: 'Svi' },
        ]} />}>
        <div className="w-[260px]"><SearchInput value={q} onChange={setQ} placeholder="Broj predmeta, podnosilac…" /></div>
        <select aria-label="Obrazac" className={`${input} max-w-[240px]`} value={form} onChange={(e) => setForm(e.target.value)}>
          <option value="">Svi obrasci</option>{forms.map((f) => <option key={f.id} value={f.id}>{f.title}</option>)}
        </select>
      </Toolbar>

      <TableCard footer={items.length ? <Pagination page={page} pages={pages} onPage={setPage} perPage={per} onPerPage={(v) => { setPer(v); setPage(1); }} /> : undefined}
        mobile={<>{!res && <div className="h-32 animate-pulse rounded-cm-c bg-cm-hover" />}{res && items.length === 0 && empty}
          {shown.map((i) => <MobileCard key={i.id} href={`/admin/predmeti/${i.id}`} top={<>{status(i)}<span>{i.number}</span></>} title={i.formTitle} meta={<><span>{i.applicantName}</span><Due c={i} /></>} />)}
          {pages > 1 && <Pagination page={page} pages={pages} onPage={setPage} />}</>}>
        {!res ? <div className="m-6 h-40 animate-pulse rounded-[12px] bg-cm-hover" /> : items.length === 0 ? empty : (
          <table className="w-full min-w-[960px]">
            <thead><tr><th className={th}>Predmet</th><th className={`${th} w-[190px]`}>Podnosilac</th><th className={`${th} w-[130px]`}>Status</th><th className={`${th} w-[180px]`}>Rok</th><th className={`${th} w-[150px]`}>Referent</th><th className={`${th} w-[120px]`}>Zaprimljen</th><th className={`${th} w-[64px]`}><span className="sr-only">Radnje</span></th></tr></thead>
            <tbody>
              {shown.map((i) => (
                <tr key={i.id} className={tr}>
                  <td className={`${td} max-w-0`}>
                    <Link href={`/admin/predmeti/${i.id}`} className="block truncate font-medium text-cm-t1 hover:text-cm-tb">{i.formTitle}{i.routedTo ? ` · ${i.routedTo}` : ''}</Link>
                    <span className="text-[12px] leading-[18px] text-cm-t3">{i.number}{i.isDemo ? ' · Demo' : ''}</span>
                  </td>
                  <td className={`${td} max-w-0 truncate ${i.anonymous || i.protectIdentity ? 'italic text-cm-t3' : ''}`}>{i.applicantName}</td>
                  <td className={td}>{status(i)}</td>
                  <td className={`${td} whitespace-nowrap`}><Due c={i} /></td>
                  <td className={`${td} max-w-0 truncate`}>{i.assigneeName ?? <span className="text-cm-t3">Nije dodijeljen</span>}</td>
                  <td className={`${td} whitespace-nowrap tabular-nums`}>{dateShort(i.receivedAt)}</td>
                  <td className={`${td} text-right`}><RowMenu label={`Radnje: ${i.number}`} items={[{ label: 'Otvori predmet', icon: Eye, href: `/admin/predmeti/${i.id}` }]} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </TableCard>
      {toast.node}
    </>
  );
}
