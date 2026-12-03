import Link from 'next/link';
import { apiSafe } from '@/lib/api';
import type { ChecklistSummary } from '@/lib/trade';
import { Badge, Card, Container, PageHero } from '@/components/uui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Kontrolne liste inspekcije', description: 'Šta tržišna i turističko-ugostiteljska inspekcija provjerava u nadzoru.' };

export default async function InspectionChecklists() {
  const lists = await apiSafe<(ChecklistSummary & { inspection: string | null; usage: string[] })[]>('/checklists?usage=INSPEKCIJA', []);
  return (
    <>
      <PageHero crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Inspekcija', href: '/inspekcija' }, { label: 'Kontrolne liste' }]} eyebrow="Inspekcijski nadzor" title="Kontrolne liste inspekcije">
        Pitanja koja inspekcija provjerava u nadzoru, s propisom uz svako pitanje. Objavljujemo ih da svaki subjekt unaprijed zna šta se kontroliše.
      </PageHero>
      <section className="bg-white pb-20 pt-12 md:pt-16">
        <Container>
          {lists.length === 0 ? <p className="text-[16px] text-[#525252]">Kontrolne liste još nisu objavljene.</p> : (
            <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {lists.map((l) => (
                <li key={l.slug}>
                  <Link href={`/inspekcija/kontrolne-liste/${l.slug}`} className="group block h-full">
                    <Card className="uui-lift flex h-full flex-col p-6">
                      <div className="flex flex-wrap items-center gap-2">{l.inspection && <Badge tone="brand">{l.inspection} inspekcija</Badge>}{!l.verified && <Badge tone="warning">U pripremi</Badge>}</div>
                      <h2 className="mt-4 text-[18px] font-semibold text-[#171717] group-hover:text-[var(--br-700)]">{l.title}</h2>
                      <p className="mt-2 flex-1 text-[14px] text-[#525252]">{l.description}</p>
                      <p className="mt-5 border-t border-[#e5e5e5] pt-4 text-[14px] font-semibold text-[var(--br-700)]">{l.itemCount} pitanja</p>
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
