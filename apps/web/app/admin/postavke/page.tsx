'use client';
// Postavke (po uzoru na Untitled UI Settings): moji podaci, interne obavijesti, sigurnost, zaposleni, radne grupe.
import Link from 'next/link';
import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { getUser } from '@/lib/adminApi';
import { ButtonGroup, Card, PageTitle, btnPrimary, useToast } from '@/components/admin/ui';
import { ShieldTick } from '@untitledui/icons';
import MyDetails from '@/components/admin/settings/MyDetails';
import Notices from '@/components/admin/settings/Notices';
import NotifyPrefs from '@/components/admin/settings/NotifyPrefs';
import Staff from '@/components/admin/settings/Staff';
import Groups from '@/components/admin/settings/Groups';

type Tab = 'podaci' | 'obavjestenja' | 'obavijesti' | 'sigurnost' | 'zaposleni' | 'grupe';

function Settings() {
  const toast = useToast();
  const sp = useSearchParams(); const router = useRouter();
  const me = getUser();
  const manager = me?.role === 'ADMIN' || (me?.headOf?.length ?? 0) > 0;
  const tabs: { value: Tab; label: string }[] = [{ value: 'podaci', label: 'Moji podaci' }, { value: 'obavjestenja', label: 'Obavještenja' }, { value: 'obavijesti', label: 'Interne obavijesti' }, { value: 'grupe', label: 'Radne grupe' }, ...(manager ? [{ value: 'zaposleni' as Tab, label: 'Zaposleni' }] : []), { value: 'sigurnost', label: 'Lozinka i 2FA' }];
  const tab = (tabs.find((t) => t.value === sp.get('tab'))?.value ?? 'podaci') as Tab;
  return (
    <>
      <PageTitle kicker="Vaši podaci, obavijesti, radne grupe i evidencija zaposlenih." crumbs={['Postavke']} title="Postavke" />
      <div className="mb-8"><ButtonGroup items={tabs} value={tab} onChange={(v) => router.replace(`/admin/postavke?tab=${v}`)} /></div>
      {tab === 'podaci' && <MyDetails toast={toast} />}
      {tab === 'obavjestenja' && <NotifyPrefs toast={toast} />}
      {tab === 'obavijesti' && <Notices toast={toast} />}
      {tab === 'zaposleni' && <Staff toast={toast} />}
      {tab === 'grupe' && <Groups toast={toast} />}
      {tab === 'sigurnost' && (
        <Card className="max-w-[720px] p-6">
          <ShieldTick size={24} className="text-[#7f56d9]" />
          <h2 className="mt-4 text-[18px] font-semibold text-[#171717]">Lozinka i dvofaktorska prijava</h2>
          <p className="mt-1 text-[14px] text-[#525252]">Promjena lozinke, aplikacija za autentifikaciju i rezervni kodovi.</p>
          <Link href="/admin/sigurnost" className={`${btnPrimary} mt-5 w-fit`}>Otvori sigurnost naloga</Link>
        </Card>
      )}
      {toast.node}
    </>
  );
}

export default function PostavkePage() {
  return <Suspense fallback={<div className="h-64 animate-pulse rounded-[12px] bg-[#f5f5f5]" />}><Settings /></Suspense>;
}
