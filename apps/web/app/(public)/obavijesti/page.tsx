import Link from 'next/link';
import { Container, PageHero } from '@/components/uui';
import SubscribeForm from '@/components/subscribe/SubscribeForm';
import PushToggle from '@/components/subscribe/PushToggle';
import { TOPICS } from '@/lib/subscribeTopics';
import { Rss01 } from '@untitledui/icons';

export const metadata = { title: 'Obavijesti na e-mail i RSS' };
const CONSENT = 'Saglasan/na sam da mi Ministarstvo trgovine, turizma i zaštite okoliša HNK šalje obavijesti o novim objavama na ovu e-mail adresu. Pretplatu mogu otkazati u svakom trenutku linkom iz svake poruke.';

export default async function Page({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email } = await searchParams;
  return (
    <>
      <PageHero crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Obavijesti' }]} eyebrow="Pretplata" title="Obavijesti">
        Nove vijesti, javni pozivi i saopćenja Ministarstva na e-mail, u pregledniku ili kroz RSS.
      </PageHero>
      <section className="bg-white pb-16 pt-10 md:py-24">
        <Container>
          <div className="grid gap-12 lg:grid-cols-[minmax(0,640px)_1fr] lg:gap-16 lg:px-8">
            <SubscribeForm email={String(email ?? '').slice(0, 200)} consent={CONSENT} />
            <aside className="flex flex-col gap-6">
              <PushToggle />
              <div className="rounded-[12px] bg-[#fafafa] p-6 ring-1 ring-inset ring-[#e5e5e5]">
                <h2 className="flex items-center gap-2 text-[18px] leading-7 font-semibold text-[#171717]"><Rss01 size={20} className="text-[#f79009]" />RSS feedovi</h2>
                <p className="mt-2 text-[14px] leading-5 text-[#525252]">Bez e-maila i bez prijave, u bilo kojem čitaču feedova.</p>
                <ul className="mt-4 flex flex-col gap-2 text-[14px] font-semibold">
                  <li><Link href="/rss.xml" className="text-[var(--br-700)] hover:underline">Sve objave</Link></li>
                  {TOPICS.map(([k, l]) => <li key={k}><Link href={`/rss.xml?type=${k}`} className="text-[var(--br-700)] hover:underline">{l}</Link></li>)}
                </ul>
              </div>
              <div className="text-[14px] leading-5 text-[#525252]">
                <h2 className="text-[16px] font-semibold text-[#171717]">Kako koristimo vašu adresu</h2>
                <p className="mt-2">Adresu koristimo samo za ove obavijesti i ne dijelimo je. Pretplata počinje tek kad je potvrdite linkom iz e-maila; nepotvrđeni zahtjevi brišu se nakon 7 dana. Odjava je u svakoj poruci, jednim klikom.</p>
              </div>
            </aside>
          </div>
        </Container>
      </section>
    </>
  );
}
