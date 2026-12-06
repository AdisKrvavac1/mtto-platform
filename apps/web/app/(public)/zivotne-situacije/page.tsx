// F2-08: ulaz po životnim situacijama: građanin bira šta mu treba, a ne koji sektor je nadležan.
// Raspored po Figmi 311:77418 (desktop) / 311:78141 (mobilni).
import Link from 'next/link';
import { apiSafe } from '@/lib/api';
import { type LifeEventItem } from '@/lib/lifeEvents';
import { PageHero } from '@/components/uui';
import { ServiceCard, Sub, Btn, type Act } from '@/components/home/D';
import { MsIcon } from '@/lib/msIcon';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Životne situacije', description: 'Šta trebate uraditi i kojim redom: koraci, obrasci, propisi i kontakti za građane i privredu.' };

const steps = (n: number) => `${n} ${n === 1 ? 'korak' : 'koraka'}`;

function Group({ id, bg, title, text, tag, items }: { id: string; bg?: string; title: string; text: string; tag: string; items: LifeEventItem[] }) {
  if (!items.length) return null;
  return (
    <Sub id={id} bg={bg} eyebrow="Životne situacije" title={title} text={text}>
      <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
        {items.map((e) => <ServiceCard key={e.slug} icon={<MsIcon name={e.icon} size={22} />} tag={tag} title={e.title} text={e.summary} meta={steps(e.stepCount)} cta="Pogledaj korake" href={`/zivotne-situacije/${e.slug}`} />)}
      </div>
    </Sub>
  );
}

export default async function LifeEvents() {
  const all = await apiSafe<LifeEventItem[]>('/life-events', []);
  const g = all.filter((e) => e.audience === 'GRADJANI'), p = all.filter((e) => e.audience === 'PRIVREDA');
  const help: Act[] = [{ label: 'Upit Ministarstvu', href: '/e-usluge/obrasci/upit-ministarstvu', v: 'gold', arrow: true }, { label: 'Pretraga', href: '/pretraga', v: 'outlineDark' }];
  return (
    <>
      <PageHero crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'E-usluge i registri', href: '/e-usluge' }, { label: 'Životne situacije' }]} eyebrow="Korak po korak" title="Šta vam treba?"
        search={{ action: '/pretraga', placeholder: 'Pretraži životne situacije' }}
        actions={<Link href="#privreda">Za privredu</Link>}>
        Odaberite situaciju u kojoj ste. Na jednom mjestu su koraci, obrasci, propisi i kontakti, bez traženja koji je sektor nadležan.
      </PageHero>

      <Group id="gradjani" title="Za građane" text="Prijave, praćenje stanja okoliša i pristup informacijama." tag="Za građane" items={g} />
      <Group id="privreda" bg="bg-[var(--br-25)]" title="Za privredu" text="Ugostiteljstvo, smještaj, trgovina, turistički vodiči, okolišne dozvole i sufinansiranje." tag="Za privredu" items={p} />

      {/* 06 · Niste pronašli situaciju (D / CTA, tamna, centrirana) */}
      <section className="bg-[var(--br-900)]">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col items-center gap-8 px-3 py-14 text-center lg:px-20 lg:py-24">
          <div className="flex max-w-[720px] flex-col items-center gap-3">
            <p className="text-[14px] leading-5 font-semibold text-[var(--mtto-institution-herzeg-gold)]">Pomoć</p>
            <h2 className="text-[30px] leading-[38px] font-semibold text-white lg:text-[36px] lg:leading-[44px]">Niste pronašli svoju situaciju?</h2>
            <p className="text-[16px] leading-6 text-[var(--br-200)] lg:text-[18px] lg:leading-7">Pretražite portal ili pošaljite upit Ministarstvu.</p>
          </div>
          <div className="flex w-full flex-col gap-3 lg:w-auto lg:flex-row">{help.map((a) => <Btn key={a.label} a={a} className="max-lg:h-[52px] max-lg:w-full max-lg:text-[16px]" />)}</div>
        </div>
      </section>
    </>
  );
}
