import { notFound } from 'next/navigation';
import { api } from '@/lib/api';
import type { Checklist } from '@/lib/trade';
import { dateLong } from '@/lib/format';
import { Container, PageHero } from '@/components/uui';
import SelfAssessment from '@/components/trade/SelfAssessment';
import { AlertCircle } from '@untitledui/icons';

export const dynamic = 'force-dynamic';
async function load(slug: string) {
  try { return await api<Checklist>(`/checklists/${encodeURIComponent(slug)}`); } catch (e: any) { if (e.status === 404) notFound(); throw e; }
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const c = await load((await params).slug);
  return { title: `Samoprocjena: ${c.title}`, description: c.description };
}

export default async function ChecklistPage({ params }: { params: Promise<{ slug: string }> }) {
  const c = await load((await params).slug);
  return (
    <>
      <PageHero crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Trgovina', href: '/trgovina' }, { label: 'Samoprocjena', href: '/trgovina/samoprocjena' }, { label: c.title }]} eyebrow="Samoprocjena" title={c.title}>
        {c.description}
      </PageHero>
      <section className="bg-white pb-20 pt-12 md:pt-16">
        <Container>
          {!c.verified && (
            <p className="mb-8 flex items-start gap-3 rounded-[12px] bg-[#fffaeb] p-4 text-[14px] text-[#93370d] ring-1 ring-inset ring-[#fedf89]">
              <AlertCircle size={20} className="mt-0.5 shrink-0" />
              <span>Lista je u pripremi: pitanja i propise još potvrđuje Ministarstvo. {c.legalNote}</span>
            </p>
          )}
          <SelfAssessment list={c} />
          <p className="mt-10 text-[12px] text-[#737373]">Ažurirano {dateLong(c.updatedAt)} Samoprocjena ne zamjenjuje inspekcijski nadzor niti pravni savjet.</p>
        </Container>
      </section>
    </>
  );
}
