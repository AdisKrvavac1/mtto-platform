'use client';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { adminFetch, useCan } from '@/lib/adminApi';
import type { CmsForm } from '@/lib/cases';
import { PageTitle, useToast } from '@/components/admin/ui';
import FormSettings from '@/components/admin/FormSettings';

export default function FormPage() {
  const { id } = useParams<{ id: string }>();
  const canPublish = useCan('predmeti', 'publish');
  const toast = useToast();
  const [f, setF] = useState<CmsForm | null>(null);
  useEffect(() => { adminFetch<CmsForm>(`/admin/forms/${id}`).then(setF).catch((e) => toast.err(e.message)); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!f) return <><div className="h-64 animate-pulse rounded-[12px] bg-cm-hover" />{toast.node}</>;
  return (
    <>
      <PageTitle kicker={`Obrasci › Rok ${f.slaDays} dana · adresa /e-usluge/obrasci/${f.slug}`} title={f.title} />
      <FormSettings key={f.updatedAt} form={f} canPublish={canPublish} onSaved={setF} />
    </>
  );
}
