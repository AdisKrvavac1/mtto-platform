import Link from 'next/link';
import EcoReportForm from '@/components/risk/EcoReportForm';
import { KINDS } from '@/lib/reportKinds';
import { PageHero } from '@/components/uui';
import { Bullets, Sub, SubHead } from '@/components/home/D';

export const metadata = { title: 'Prijava incidenta – Eko-rizik HNK', description: 'Prijavite požar, divlju deponiju, zagađenje, klizište ili bujicu na području Hercegovačko-neretvanskog kantona.' };


export default async function PrijavaIncidentaPage({ searchParams }: { searchParams: Promise<{ vrsta?: string }> }) {
  const { vrsta } = await searchParams;
  const initialKind = KINDS.some(([k]) => k === vrsta) ? vrsta! : '';
  return (
    <>
      <PageHero crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Eko-rizik HNK', href: '/eko-rizik' }, { label: 'Prijava incidenta' }]} eyebrow="Eko-alarm · prijava građana" title="Prijavite ekološki incident">
        Požar, divlja deponija, zagađenje vode ili zraka, klizište ili bujica. Prijava stiže direktno službenicima Ministarstva i, nakon provjere, na kartu Eko-rizik HNK.
      </PageHero>

      {/* 04 · Obrazac prijave (Figma 329:94555) */}
      <Sub bg="bg-[var(--br-25)]">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-12">
          <div className="min-w-0 lg:flex-1"><EcoReportForm initialKind={initialKind} /></div>
          <aside className="flex flex-col gap-4 lg:sticky lg:top-[112px] lg:w-[360px] lg:shrink-0">
            <div className="flex flex-col gap-3 rounded-[20px] bg-[var(--br-900)] p-6">
              <SubHead dark eyebrow="Hitno" title="Opasnost po život? Prvo pozovite" />
              {[['123', 'Vatrogasci'], ['121', 'Civilna zaštita'], ['124', 'Hitna pomoć'], ['122', 'Policija']].map(([n, l]) => <a key={n} href={`tel:${n}`} className="flex flex-col gap-1 rounded-[16px] bg-[var(--br-800)] px-6 py-5 hover:bg-[var(--br-700)]"><b className="text-[30px] leading-[38px] font-semibold text-white">{n}</b><span className="text-[14px] leading-5 font-medium text-[var(--br-200)]">{l}</span></a>)}
            </div>
            <Bullets items={['Nakon slanja dobijate broj prijave (npr. EKO-2026-0002).', <>Potvrđene prijave prikazuju se na <Link href="/eko-rizik" className="font-semibold text-[var(--br-700)] underline">karti Eko-rizik HNK</Link>, bez ličnih podataka.</>]} />
          </aside>
        </div>
      </Sub>
    </>
  );
}
