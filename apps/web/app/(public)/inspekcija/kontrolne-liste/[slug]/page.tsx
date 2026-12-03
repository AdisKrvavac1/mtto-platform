import Link from 'next/link';
import { notFound } from 'next/navigation';
import { api } from '@/lib/api';
import type { Checklist } from '@/lib/trade';
import { dateLong } from '@/lib/format';
import { Container, PageHero } from '@/components/uui';
import PrintButton from '@/components/trade/PrintButton';
import { AlertCircle, ClipboardCheck } from '@untitledui/icons';

export const dynamic = 'force-dynamic';
type CL = Checklist & { usage: string[]; inspection: string | null };
async function load(slug: string) {
  try { const c = await api<CL>(`/checklists/${encodeURIComponent(slug)}`); if (!c.usage?.includes('INSPEKCIJA')) notFound(); return c; }
  catch (e: any) { if (e.status === 404) notFound(); throw e; }
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const c = await load((await params).slug);
  return { title: `Kontrolna lista: ${c.title}`, description: c.description };
}

export default async function InspectionChecklist({ params }: { params: Promise<{ slug: string }> }) {
  const c = await load((await params).slug);
  return (
    <>
      <PageHero crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Inspekcija', href: '/inspekcija' }, { label: 'Kontrolne liste', href: '/inspekcija/kontrolne-liste' }, { label: c.title }]}
        eyebrow={c.inspection ? `${c.inspection} inspekcija` : 'Kontrolna lista'} title={c.title}>
        {c.description}
      </PageHero>
      <section className="bg-white pb-20 pt-12 md:pt-16">
        <Container>
          {!c.verified && <p className="mb-8 flex items-start gap-3 rounded-[12px] bg-[#fffaeb] p-4 text-[14px] text-[#93370d] ring-1 ring-inset ring-[#fedf89]"><AlertCircle size={20} className="mt-0.5 shrink-0" /><span>Lista je u pripremi: pitanja i propise još potvrđuje Ministarstvo. {c.legalNote}</span></p>}
          <div className="mb-8 flex flex-wrap gap-3 print:hidden">
            {c.usage.includes('SAMOPROCJENA') && <Link href={`/trgovina/samoprocjena/${c.slug}`} className="inline-flex h-11 items-center gap-1.5 rounded-[8px] bg-[var(--br-600)] px-4 text-[16px] font-semibold text-white hover:bg-[var(--br-700)]"><ClipboardCheck size={20} />Provjerite se sami</Link>}
            <PrintButton />
          </div>
          <div className="flex max-w-[880px] flex-col gap-8">
            {c.sections.map((s, si) => (
              <section key={s.title} className="rounded-[12px] ring-1 ring-inset ring-[#e5e5e5]">
                <h2 className="border-b border-[#e5e5e5] px-6 py-4 text-[18px] leading-7 font-semibold text-[#171717]">{si + 1}. {s.title}</h2>
                <ol className="divide-y divide-[#e5e5e5]">
                  {s.items.map((it, ii) => (
                    <li key={it.id} className="flex gap-4 px-6 py-4">
                      <span className="w-8 shrink-0 text-[14px] font-semibold text-[#737373]">{si + 1}.{ii + 1}</span>
                      <div><p className="text-[16px] leading-6 text-[#171717]">{it.text}</p>{it.hint && <p className="mt-1 text-[14px] text-[#525252]">{it.hint}</p>}{it.legal && <p className="mt-1 text-[12px] text-[#737373]">{it.legal}</p>}</div>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </div>
          <p className="mt-10 text-[12px] text-[#737373]">Ažurirano {dateLong(c.updatedAt)} Lista pokazuje šta se provjerava; ne zamjenjuje propis.</p>
        </Container>
      </section>
    </>
  );
}
