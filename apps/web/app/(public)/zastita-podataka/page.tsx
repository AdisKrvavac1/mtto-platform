import Link from 'next/link';
import { apiSafe } from '@/lib/api';
import { Container, HB1, PageHero } from '@/components/uui';
import { FileCheck02 } from '@untitledui/icons';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Zaštita ličnih podataka' };

type Rule = { key: string; data: string; purpose: string; keep: string; action: string };

const H2 = 'text-[24px] leading-8 font-semibold text-[#171717] md:text-[30px] md:leading-[38px]';
const P = 'text-[16px] leading-6 text-[#525252]';

/** F4-13: obavještenje o obradi ličnih podataka. Rokovi čuvanja dolaze iz istih pravila po kojima sistem briše podatke. */
export default async function Privacy() {
  const rules = await apiSafe<Rule[]>('/privacy/rules', []);
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Zaštita podataka' }]}
        eyebrow="Privatnost"
        title="Zaštita ličnih podataka"
        actions={<Link href="/e-usluge/obrasci/zahtjev-licni-podaci" className={HB1}><FileCheck02 size={20} />Zahtjev u vezi s mojim podacima</Link>}
      >
        Koje lične podatke portal prikuplja, zašto, koliko dugo ih čuva i kako možete ostvariti svoja prava.
      </PageHero>
      <section className="bg-white pb-16 pt-10 md:py-24">
        <Container>
          <div className="flex max-w-[960px] flex-col gap-12 lg:px-8">
            <div className="flex flex-col gap-3">
              <h2 className={H2}>Ko obrađuje podatke</h2>
              <p className={P}>Kontrolor je Ministarstvo trgovine, turizma i zaštite okoliša Hercegovačko-neretvanskog kantona, Braće Fejića bb, 88000 Mostar. Kontakt službenika za zaštitu ličnih podataka bit će objavljen nakon imenovanja (provjeriti s Ministarstvom).</p>
              <p className={P}>Portal ne koristi kolačiće za praćenje ni oglašavanje i nema analitiku posjeta. Koristi samo dva neophodna kolačića: jedan pamti izabrani jezik (godinu dana), a drugi se postavlja službenicima kad se prijave u sistem za uređivanje.</p>
            </div>

            <div className="flex flex-col gap-4">
              <h2 className={H2}>Šta prikupljamo i koliko dugo čuvamo</h2>
              <p className={P}>Podatke prikupljamo samo kad ih sami unesete: u elektronskom zahtjevu, prijavi incidenta ili inspekciji, ili pri pretplati na obavijesti. Rokove ispod sistem provodi automatski, svake noći.</p>
              <div tabIndex={0} role="region" aria-label="Tabela, može se pomjerati vodoravno" className="overflow-x-auto rounded-[12px] border border-[#e5e5e5]">
                <table className="w-full min-w-[640px] text-left text-[14px] leading-5">
                  <thead className="bg-[#fafafa] text-[12px] leading-[18px] font-semibold text-[#525252]"><tr><th className="px-5 py-3">Podaci</th><th className="px-5 py-3">Svrha</th><th className="px-5 py-3">Rok čuvanja</th></tr></thead>
                  <tbody>{rules.map((r) => (
                    <tr key={r.key} className="border-t border-[#e5e5e5] align-top"><td className="px-5 py-3 font-medium text-[#171717]">{r.data}</td><td className="px-5 py-3 text-[#525252]">{r.purpose}</td><td className="px-5 py-3 text-[#525252]">{r.keep}{r.action === 'Anonimizacija' ? ', zatim se ime i e-mail brišu' : ''}</td></tr>
                  ))}</tbody>
                </table>
              </div>
              {rules.length === 0 && <p className={P}>Pregled rokova trenutno nije dostupan.</p>}
            </div>

            <div className="flex flex-col gap-3">
              <h2 className={H2}>Gdje su podaci</h2>
              <p className={P}>Portal i baza podataka su na serverima u Evropskoj uniji (Frankfurt), a datoteke i šifrirane rezervne kopije u skladištu u EU. Podatke ne prodajemo i ne dijelimo za marketing. Pristup imaju samo ovlašteni službenici, uz dvofaktorsku prijavu, a svaka izmjena se bilježi.</p>
              <p className={P}>Karte na portalu učitavaju podlogu s OpenFreeMap i CARTO servera, koji pritom vide vašu IP adresu kao i svaka web stranica.</p>
            </div>

            <div className="flex flex-col gap-3">
              <h2 className={H2}>Vaša prava</h2>
              <ul className="flex list-disc flex-col gap-1.5 pl-5 text-[16px] leading-6 text-[#525252]">
                <li>uvid u lične podatke koje Ministarstvo obrađuje o vama,</li>
                <li>ispravka netačnih podataka,</li>
                <li>brisanje podataka, kad ih Ministarstvo ne mora čuvati po zakonu,</li>
                <li>ograničenje obrade i prigovor na obradu,</li>
                <li>odjava s obavijesti u svakom trenutku, linkom iz svake poruke.</li>
              </ul>
              <p className={P}>Zahtjev podnesite <Link href="/e-usluge/obrasci/zahtjev-licni-podaci" className="font-semibold text-[var(--br-700)] hover:underline">elektronski</Link> ili poštom na adresu Ministarstva. Pravni osnov: Zakon o zaštiti ličnih podataka BiH (Službeni glasnik BiH 12/25). Ako niste zadovoljni odgovorom, možete se obratiti Agenciji za zaštitu ličnih podataka u BiH.</p>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
