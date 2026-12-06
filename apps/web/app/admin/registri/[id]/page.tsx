'use client';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { adminFetch, getUser, inMySectors, useCan } from '@/lib/adminApi';
import type { Registry } from '@/lib/registry';
import { Badge, PageTitle, Tabs, btnDanger, btnPrimary, btnSecondary, useToast } from '@/components/admin/ui';
import RegistryEntries from '@/components/admin/RegistryEntries';
import RegistryImport from '@/components/admin/RegistryImport';
import RegistrySettings from '@/components/admin/RegistrySettings';
import { Download01, Plus, Trash01 } from '@untitledui/icons';

type Tab = 'zapisi' | 'uvoz' | 'postavke';

export default function RegistryPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const [reg, setReg] = useState<Registry | null>(null);
  const [tab, setTab] = useState<Tab>('zapisi');
  const [count, setCount] = useState<number | undefined>();
  const [newKey, setNewKey] = useState(0);
  const canPublish = useCan('registri', 'publish');
  const canWrite = useCan('registri', 'write');
  const canDelete = useCan('registri', 'delete');
  const inScope = reg ? inMySectors(getUser(), reg.sector) : true;

  const load = () => adminFetch<Registry>(`/admin/registries/${id}`).then(setReg).catch((e) => toast.err(e.message));
  const loadCount = () => adminFetch<{ total: number }>(`/admin/registries/${id}/entries?limit=1&status=AKTIVAN`).then((r) => setCount(r.total)).catch(() => {});
  useEffect(() => { load(); loadCount(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function remove() {
    if (!reg || !confirm(`Obrisati registar „${reg.name}“? Moguće samo kad nema zapisa.`)) return;
    try { await adminFetch(`/admin/registries/${reg.id}`, { method: 'DELETE' }); toast.ok('Registar obrisan'); router.push('/admin/registri'); } catch (e: any) { toast.err(e.message); }
  }

  if (!reg) return <div className="h-64 animate-pulse rounded-[12px] bg-cm-hover" />;
  const editable = canWrite && inScope;
  const tabs = <Tabs<Tab> value={tab} onChange={setTab} items={[
    { value: 'zapisi', label: 'Zapisi', count },
    ...(editable ? [{ value: 'uvoz' as Tab, label: 'Uvoz CSV' }] : []),
    { value: 'postavke', label: canPublish ? 'Polja i postavke' : 'Polja' },
  ]} />;
  return (
    <>
      <PageTitle kicker={`Javni registri › ${reg.description || 'registar bez opisa'}`} title={reg.name} />
      <div className="mb-[var(--cm-razmak-sekcija)] flex flex-wrap items-center gap-3">
        <span className="flex flex-1 flex-wrap items-center gap-2">{reg.public ? <a href={`/registri/${reg.slug}`} target="_blank" rel="noopener"><Badge tone="success" dot>Objavljeno</Badge></a> : <Badge tone="gray" dot>Interni</Badge>}{reg.isDemo && <Badge tone="warning" dot>Demo podaci</Badge>}</span>
        <div className="btn-row flex flex-wrap gap-2.5">
          <a className={btnSecondary} href={`/api/admin/registries/${reg.id}/export.csv`}><Download01 />Izvoz CSV</a>
          {editable && <button type="button" className={btnSecondary} onClick={() => setTab('uvoz')}><Plus />Uvoz CSV</button>}
          {canPublish && count === 0 && <button type="button" className={btnDanger} onClick={remove}><Trash01 />Obriši</button>}
          {editable && <button type="button" className={btnPrimary} onClick={() => { setTab('zapisi'); setNewKey((k) => k + 1); }}><Plus />Novi zapis</button>}
        </div>
      </div>
      {!inScope && canWrite && <p className="mb-[var(--cm-razmak-sekcija)] rounded-cm-k border border-cm-ob bg-cm-pov2 p-3 text-[14px] text-cm-t2">Registar pripada sektoru „{reg.sector}“. Zapise možete pregledati, a mijenjaju ih korisnici tog sektora.</p>}
      {tab === 'zapisi' ? <RegistryEntries reg={reg} canEdit={editable} canDelete={canDelete && inScope} toast={toast} onChanged={loadCount} tabs={tabs} newKey={newKey} /> : <div className="mb-[var(--cm-razmak-sekcija)]">{tabs}</div>}
      {tab === 'uvoz' && editable && <RegistryImport reg={reg} toast={toast} onDone={loadCount} />}
      {tab === 'postavke' && <RegistrySettings key={reg.updatedAt} registry={reg} canPublish={canPublish} onSaved={setReg} />}
      {toast.node}
    </>
  );
}
