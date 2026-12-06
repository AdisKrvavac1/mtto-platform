'use client';
import { useCan } from '@/lib/adminApi';
import { PageTitle } from '@/components/admin/ui';
import FormSettings from '@/components/admin/FormSettings';

export default function NewForm() {
  const canPublish = useCan('predmeti', 'publish');
  return (
    <>
      <PageTitle kicker="Obrasci › Obrazac postaje dostupan na portalu kad ga označite kao aktivan." title="Novi obrazac" />
      {canPublish ? <FormSettings canPublish /> : <p className="text-[16px] text-cm-t2">Obrasce kreira administrator.</p>}
    </>
  );
}
