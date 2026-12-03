import Link from 'next/link';
import { api } from '@/lib/api';
import type { ChecklistSummary } from '@/lib/trade';
import { Badge, Card, Container, FeaturedIcon, PageHero } from '@/components/uui';
import { ArrowRight, ClipboardCheck } from '@untitledui/icons';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Samoprocjena za trgovce', description: 'Kontrolne liste: provjerite svoj prodajni objekat prije inspekcije.' };

export default async function SelfAssessmentIndex() {
  const lists = await api<ChecklistSummary[]>('/checklists?usage=SAMOPROCJENA').catch(() => []);
  return (
    <>
      <PageHero crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Trgovina', href: '/trgovina' }, { label: 'Samoprocjena' }]} eyebrow="Za trgovce i ugostitelje" title="Samoprocjena prije inspekcije">
        Kontrolne liste s pitanjima koja provjerava tržišna inspekcija. Odgovorite za svoj objekat i odmah vidite šta treba ispraviti. Odgovori se nigdje ne šalju.
      </PageHero>
      <section className="bg-white pb-20 pt-12 md:pt-16">
        <Container>
          {lists.length === 0 ? <p className="text-[16px] text-[#525252]">Kontrolne liste još nisu objavljene.</p> : (
            <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {lists.map((l) => (
                <li key={l.slug}>
                  <Link href={`/trgovina/samoprocjena/${l.slug}`} className="group block h-full">
                    <Card className="uui-lift flex h-full flex-col p-6">
                      <div className="flex items-start justify-between gap-3"><FeaturedIcon icon={ClipboardCheck} tone="brand" size="md" ripple={false} />{!l.verified && <Badge tone="warning">U pripremi</Badge>}</div>
                      <h2 className="mt-5 text-[18px] font-semibold text-[#171717] group-hover:text-[var(--br-700)]">{l.title}</h2>
                      <p className="mt-2 flex-1 text-[14px] text-[#525252]">{l.description}</p>
                      <p className="mt-5 flex items-center justify-between border-t border-[#e5e5e5] pt-4 text-[14px] font-semibold text-[var(--br-700)]">{l.itemCount} pitanja<ArrowRight size={16} /></p>
                    </Card>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Container>
      </section>
    </>
  );
}
