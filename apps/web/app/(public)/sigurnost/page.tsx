import Link from 'next/link';
import { HB1, HB2, PageHero } from '@/components/uui';
import { Bullets, Note, NumList, Sub, SubHead } from '@/components/home/D';
import SecurityReportForm from '@/components/site/SecurityReportForm';

export const metadata = {
  title: 'Prijava sigurnosnog propusta',
  description: 'Kako odgovorno prijaviti sigurnosni propust na portalu Ministarstva trgovine, turizma i zaštite okoliša HNK: šta prijaviti, pravila i obrazac.',
};

const IN: string[] = [
  'portal i sve njegove stranice na ovoj domeni, uključujući obrasce i e-usluge,',
  'sistem za uređivanje sadržaja (/admin) i prijavu službenika,',
  'javni API i otvorene podatke (/api), uključujući izvoz CSV i JSON,',
  'npr. izvršavanje skripte u pregledniku, zaobilaženje prijave ili dvofaktorske provjere, pristup tuđim podacima ili prilozima, otkrivene ključeve i pogrešne postavke.',
];
const OUT: string[] = [
  'napadi na dostupnost i testovi opterećenja,',
  'obmanjivanje službenika (phishing, pozivi) i fizički pristup,',
  'izvještaji automatskih skenera bez dokazanog uticaja,',
  'servisi drugih pružalaca koje portal samo prikazuje (karte, podaci o zraku i rijekama).',
];
const RULES: [string, string][] = [
  ['Najmanje moguće', 'pristupite tuđim podacima samo onoliko koliko je potrebno da pokažete propust; ništa ne mijenjajte i ne brišite.'],
  ['Bez ometanja', 'ne opterećujte server i ne koristite alate koji šalju velik broj zahtjeva.'],
  ['Bez čuvanja podataka', 'ako ste vidjeli lične podatke, ne čuvajte ih i ne dijelite; u prijavi samo navedite gdje su bili dostupni.'],
  ['Objava nakon otklanjanja', 'detalje ne objavljujte dok propust ne otklonimo, a najkasnije 90 dana od prijave ako se drugačije ne dogovorimo.'],
];
const OURS: [string, string][] = [
  ['Potvrda prijema', 'prijava dobija broj; s e-mailom vam potvrdu šaljemo odmah.'],
  ['Procjena', 'administratori platforme provjeravaju propust i procjenjuju rizik.'],
  ['Otklanjanje', 'kritične propuste otklanjamo prioritetno, prije svakog drugog rada na portalu.'],
  ['Povratna informacija', 'javljamo vam se kad je propust otklonjen, ako ste ostavili kontakt.'],
];

/** F3-05: pravila odgovornog prijavljivanja propusta i obrazac (Policy u security.txt). */
export default function SecurityPage() {
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Prijava sigurnosnog propusta' }]}
        eyebrow="Sigurnost portala"
        title="Prijava sigurnosnog propusta"
        actions={<><Link href="#prijava" className={HB1}>Prijavi propust</Link><a href="/.well-known/security.txt" className={HB2}>security.txt</a></>}
      >
        Ako ste na portalu pronašli sigurnosni propust, javite nam ga prije nego što ga objavite. Prijavu vide samo administratori platforme.
      </PageHero>

      <Sub id="sta-prijaviti" eyebrow="Opseg" title="Šta prijaviti" text="Propusti koji mogu ugroziti podatke građana, rad službenika ili tačnost objavljenih informacija.">
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
          <div className="flex flex-col gap-4"><h3 className="text-[20px] leading-[30px] font-semibold text-[#171717]">Obuhvaćeno</h3><Bullets items={IN} /></div>
          <div className="flex flex-col gap-4"><h3 className="text-[20px] leading-[30px] font-semibold text-[#171717]">Nije obuhvaćeno</h3><Bullets items={OUT} /></div>
        </div>
      </Sub>

      <Sub id="pravila" bg="bg-[var(--br-25)]">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-12">
          <div className="flex flex-col gap-6"><SubHead eyebrow="Pravila" title="Kako ispitujete" /><NumList items={RULES} /></div>
          <div className="flex flex-col gap-6"><SubHead eyebrow="Postupak" title="Šta radimo s prijavom" /><NumList items={OURS} /></div>
        </div>
      </Sub>

      <Sub id="prijava" bg="bg-[var(--br-50)]">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-12">
          <div className="flex flex-1 flex-col gap-6 rounded-[20px] bg-white p-5 lg:p-8">
            <SubHead eyebrow="Obrazac" title="Prijavite propust" text="Opišite propust tako da ga možemo ponoviti. Što je opis tačniji, brže ga otklanjamo." />
            <SecurityReportForm />
          </div>
          <div className="flex flex-col gap-4 lg:w-[400px] lg:shrink-0">
            <Note>Za greške u sadržaju, pristupačnosti ili rad portala koje nisu sigurnosne koristite <Link href="/kontakt#upit" className="font-semibold underline underline-offset-2">obrazac upita</Link>. Okolišni incident prijavljuje se na <Link href="/e-usluge/eko-prijava" className="font-semibold underline underline-offset-2">eko-prijavi</Link>.</Note>
            <Note>Ova pravila su objavljena i u mašinski čitljivom obliku: <a href="/.well-known/security.txt" className="font-semibold underline underline-offset-2">security.txt</a>.</Note>
          </div>
        </div>
      </Sub>
    </>
  );
}
