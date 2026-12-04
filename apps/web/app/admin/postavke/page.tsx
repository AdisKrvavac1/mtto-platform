'use client';
// Postavke (po uzoru na Untitled UI Settings): moji podaci, interne obavijesti, sigurnost, zaposleni, radne grupe.
import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { getUser, useCan } from '@/lib/adminApi';
import { ButtonGroup, PageTitle, useToast } from '@/components/admin/ui';
import MyDetails from '@/components/admin/settings/MyDetails';
import Notices from '@/components/admin/settings/Notices';
import NotifyPrefs from '@/components/admin/settings/NotifyPrefs';
import Staff from '@/components/admin/settings/Staff';
import Groups from '@/components/admin/settings/Groups';
import Appearance from '@/components/admin/settings/Appearance';
import Sessions from '@/components/admin/settings/Sessions';
import Integrations from '@/components/admin/settings/Integrations';
import PortalLook from '@/components/admin/settings/PortalLook';

type Tab = 'podaci' | 'obavjestenja' | 'obavijesti' | 'sigurnost' | 'zaposleni' | 'grupe' | 'izgled' | 'portal' | 'integracije';

function Settings() {
  const toast = useToast();
  const sp = useSearchParams(); const router = useRouter();
  const me = getUser();
  const portal = useCan('portal', 'read');
  const manager = me?.role === 'ADMIN' || (me?.headOf?.length ?? 0) > 0;
  const tabs: { value: Tab; label: string }[] = [{ value: 'podaci', label: 'Moji podaci' }, { value: 'obavjestenja', label: 'Obavještenja' }, { value: 'obavijesti', label: 'Interne obavijesti' }, { value: 'grupe', label: 'Radne grupe' }, ...(manager ? [{ value: 'zaposleni' as Tab, label: 'Zaposleni' }] : []), { value: 'izgled', label: 'Izgled CMS-a' }, ...(portal ? [{ value: 'portal' as Tab, label: 'Izgled portala' }] : []), { value: 'sigurnost', label: 'Lozinka i prijave' }, ...(me?.role === 'ADMIN' ? [{ value: 'integracije' as Tab, label: 'Integracije' }] : [])];
  const tab = (tabs.find((t) => t.value === sp.get('tab'))?.value ?? 'podaci') as Tab;
  return (
    <>
      <PageTitle kicker="Vaši podaci, obavijesti, radne grupe, zaposleni i izgled portala." crumbs={['Postavke']} title="Postavke" />
      <div className="mb-8"><ButtonGroup items={tabs} value={tab} onChange={(v) => router.replace(`/admin/postavke?tab=${v}`)} /></div>
      {tab === 'podaci' && <MyDetails toast={toast} />}
      {tab === 'obavjestenja' && <NotifyPrefs toast={toast} />}
      {tab === 'obavijesti' && <Notices toast={toast} />}
      {tab === 'zaposleni' && <Staff toast={toast} />}
      {tab === 'grupe' && <Groups toast={toast} />}
      {tab === 'izgled' && <Appearance toast={toast} />}
      {tab === 'sigurnost' && <Sessions toast={toast} />}
      {tab === 'portal' && <PortalLook />}
      {tab === 'integracije' && <Integrations />}
      {toast.node}
    </>
  );
}

export default function PostavkePage() {
  return <Suspense fallback={<div className="h-64 animate-pulse rounded-[12px] bg-[#f5f5f5]" />}><Settings /></Suspense>;
}
