import Link from 'next/link';
import { apiSafe } from '@/lib/api';
import type { PublicForm } from '@/lib/cases';
import { PageHero } from '@/components/uui';
import { ServiceCard, Sub } from '@/components/home/D';
import { File06 } from '@untitledui/icons';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Elektronski zahtjevi', description: 'Podnesite zahtjev Ministarstvu elektronski i pratite status predmeta.' };

/** 03b Elektronski zahtjevi (Figma 312:78729 / 312:79343). */
export default async function FormsIndex() {
  const forms = await apiSafe<PublicForm[]>('/forms', []);
  return (
    <>
      <PageHero crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'E-usluge i registri', href: '/e-usluge' }, { label: 'Elektronski zahtjevi' }]} eyebrow="E-uprava" title="Elektronski zahtjevi"
        search={{ action: '/pretraga', placeholder: 'Pretraži obrasce' }}
        actions={<Link href="/e-usluge/status">Status predmeta</Link>}>
        Zahtjev podnosite bez dolaska u Ministarstvo. Odmah dobijate broj predmeta i kod kojim pratite status i dostavljate dopune.
      </PageHero>

      {/* 04 · Obrasci */}
      <Sub eyebrow="Dostupni obrasci" title="Podnesite zahtjev online" text="Uz svaki obrazac naveden je zakonski rok za odgovor.">
        {forms.length === 0 ? <p className="text-[16px] text-[#525252]">Trenutno nema aktivnih elektronskih obrazaca.</p> : (
          <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
            {forms.map((f) => <ServiceCard key={f.slug} icon={<File06 size={22} />} tag={f.isDemo ? 'Probni obrazac' : 'Online'} title={f.title} text={f.description} meta={`Rok: ${f.slaDays} dana`} cta="Popuni zahtjev" href={`/e-usluge/obrasci/${f.slug}`} />)}
          </div>
        )}
      </Sub>

      {/* 05 · Kako funkcioniše */}
      <Sub bg="bg-[var(--br-25)]">
        <div className="flex flex-col gap-6 lg:flex-row lg:gap-20">
          <div className="flex flex-col gap-3 lg:w-[520px] lg:shrink-0">
            <p className="text-[14px] leading-5 font-semibold text-[var(--br-600)]">Postupak</p>
            <h2 className="text-[30px] leading-[38px] font-semibold text-[#171717] lg:text-[36px] lg:leading-[44px]">Kako funkcioniše elektronski zahtjev</h2>
            <p className="text-[16px] leading-6 text-[#525252] lg:text-[18px] lg:leading-7">Prijava koja nije u nadležnosti Ministarstva prosljeđuje se nadležnom organu.</p>
          </div>
          <ol className="flex flex-col gap-3 lg:flex-1">
            {['Odaberite obrazac i podnesite zahtjev bez dolaska u Ministarstvo.', 'Odmah dobijate broj predmeta i kod za praćenje.', 'Brojem predmeta pratite status i dostavljate dopune.'].map((x, i) => <li key={x} className="flex gap-4 text-[18px] leading-[31px] text-[#404040]"><span className="mt-0.5 flex h-7 min-w-[27px] shrink-0 items-center justify-center rounded-[6px] bg-[var(--br-700)] text-[14px] leading-5 font-semibold text-white">{i + 1}</span>{x}</li>)}
          </ol>
        </div>
      </Sub>

      {/* 06 · Status predmeta (žuti banner) */}
      <section className="bg-[var(--mtto-institution-herzeg-gold)]">
        <form action="/e-usluge/status" className="mx-auto flex w-full max-w-[1440px] flex-col gap-4 px-3 py-8 lg:flex-row lg:items-center lg:justify-between lg:gap-8 lg:px-20 lg:py-10">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-5">
            <div className="flex items-center gap-3.5 lg:contents">
              <span aria-hidden className="flex size-[46px] shrink-0 items-center justify-center rounded-[12px] bg-[var(--br-900)] text-[var(--mtto-institution-herzeg-gold)] lg:size-[52px] lg:rounded-[16px]"><File06 size={24} /></span>
              <b className="text-[24px] leading-8 font-semibold text-[var(--br-900)] lg:hidden">Status predmeta</b>
            </div>
            <div className="flex flex-col gap-1"><b className="hidden text-[24px] leading-8 font-semibold text-[var(--br-900)] lg:block">Status predmeta</b><span className="text-[16px] leading-6 font-medium text-[var(--br-900)]">Unesite broj predmeta i pogledajte u kojoj je fazi vaš zahtjev<span className="max-lg:hidden"> — bez poziva i dolaska na šalter</span>.</span></div>
          </div>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-3">
            <input name="broj" aria-label="Broj predmeta" placeholder="Broj predmeta" className="h-12 w-full rounded-[6px] bg-white px-4 text-[16px] text-[#171717] placeholder:text-[#525252] focus:outline-none focus:ring-4 focus:ring-[var(--br-900)]/20 lg:w-[280px] lg:px-[18px]" />
            <button className="inline-flex h-[52px] shrink-0 items-center justify-center gap-2 rounded-[6px] bg-[var(--br-700)] px-[22px] text-[16px] font-semibold text-white hover:bg-[var(--br-600)] lg:h-10 lg:px-4 lg:text-[14px]">Provjeri status<svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M5 12h14M12 5l7 7-7 7" /></svg></button>
          </div>
        </form>
      </section>
    </>
  );
}
