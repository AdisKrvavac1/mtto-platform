import { Container, PageHero } from '@/components/uui';
import TokenAction from '@/components/subscribe/TokenAction';

export const metadata = { title: 'Potvrda pretplate', robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams;
  return (
    <>
      <PageHero crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Obavijesti', href: '/obavijesti' }, { label: 'Potvrda pretplate' }]} title="Potvrda pretplate" />
      <section className="bg-white pb-16 pt-10 md:py-24">
        <Container><div className="max-w-[640px] lg:px-8"><TokenAction mode="potvrda" token={String(t ?? '')} /></div></Container>
      </section>
    </>
  );
}
