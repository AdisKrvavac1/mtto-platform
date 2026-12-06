import Link from 'next/link';
import { PageHero } from '@/components/uui';
import { Note, NumList, RegTable, SectorCard, ServiceCard, Sub, SubHead } from '@/components/home/D';
import { FileCheck02, Package, Phone, Trash01, Truck01 } from '@untitledui/icons';

export const metadata = { title: 'Registar dozvola za upravljanje otpadom' };

const KINDS = [
  [Truck01, 'Sakupljanje i prijevoz', 'Komunalni i industrijski otpad, uključujući posebne tokove (gume, ambalaža, ulja).'],
  [Package, 'Privremeno skladištenje', 'Skladišta i pretovarne stanice do predaje ovlaštenom obrađivaču.'],
  [FileCheck02, 'Obrada i reciklaža', 'Postrojenja za oporabu materijala i pripremu za ponovnu upotrebu.'],
  [Trash01, 'Zbrinjavanje', 'Regionalne i općinske deponije te postrojenja za konačno zbrinjavanje.'],
] as const;

/** 08a Upravljanje otpadom (Figma 326:90516 / 326:91141). */
export default function Page() {
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Zaštita okoliša', href: '/zastita-okolisa' }, { label: 'Upravljanje otpadom' }]}
        eyebrow="Službeni registar operatera · Faza 2"
        title="Registar dozvola za upravljanje otpadom"
        search={{ action: '/pretraga', placeholder: 'Pretraži operatere' }}
        actions={<Link href="/eko-rizik/prijava?vrsta=DEPONIJA">Prijavi divlju deponiju</Link>}
      >
        Javna evidencija pravnih lica s dozvolom za sakupljanje, skladištenje, obradu i zbrinjavanje opasnog i neopasnog otpada na području Hercegovačko-neretvanskog kantona.
      </PageHero>

      {/* 04 · Vrste dozvola */}
      <Sub eyebrow="Vrste dozvola" title="Šta registar obuhvata" text="Dozvole se izdaju po djelatnosti. Svaki operater u registru imat će dosje s rješenjem, rokom važenja i lokacijom.">
        <div className="grid gap-4 lg:grid-cols-4 lg:gap-6">
          {KINDS.map(([I, t, s]) => <SectorCard key={t} icon={<I size={22} />} title={t} text={s} cta="Propisi" href="/propisi?q=otpad" />)}
        </div>
      </Sub>

      {/* 05 · Operateri (Faza 2) */}
      <Sub bg="bg-[var(--br-900)]" dark gap="gap-6" eyebrow="Faza 2" title="Operateri s važećom dozvolom">
        <div className="flex flex-col gap-6 overflow-hidden rounded-[20px] bg-white pb-6">
          <RegTable head={['Broj dozvole · operater', 'Djelatnost · općina', 'Važi do', 'Status']} rows={[]} empty="" />
          <div className="px-4 lg:px-6"><Note>Registar se puni u Fazi 2. Do objave podataka informacije o operaterima dobijate od Sektora za zaštitu okoliša.</Note></div>
        </div>
      </Sub>

      {/* 06 · Postupak */}
      <Sub bg="bg-[var(--br-25)]">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-16">
          <div className="flex flex-col gap-3 lg:flex-1">
            <SubHead eyebrow="Postupak" title="Kako do dozvole za upravljanje otpadom" />
            <NumList items={[['Zahtjev i plan upravljanja otpadom', 'podnosi se Ministarstvu s opisom djelatnosti, lokacije, vrsta i količina otpada.'], ['Provjera i očevid', 'stručna služba provjerava dokumentaciju i, po potrebi, obilazi lokaciju.'], ['Rješenje i upis u registar', 'izdano rješenje objavljuje se u registru s rokom važenja i uslovima.']]} />
          </div>
          <div className="lg:w-[400px] lg:shrink-0"><ServiceCard icon={<Phone size={22} />} tag="Kontakt" tagTone="brand" title="Sektor za zaštitu okoliša" text="dr. sc. Zejnil Trešnjo, pomoćnik ministra · 036 551 324 · info@mtto.gov.ba" meta={<a href="tel:+38736551324" className="hover:underline">036 551 324</a>} cta="Obrasci za zahtjev" href="/propisi?q=otpad" /></div>
        </div>
      </Sub>
    </>
  );
}
