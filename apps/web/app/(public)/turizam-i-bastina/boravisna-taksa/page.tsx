// F2-15: boravišna taksa i prijava gostiju. MTTO ne gradi prijavu gostiju: upućuje na prijava.ba
// i na turističke zajednice. Iznosi takse se ne navode dok ih Ministarstvo ne potvrdi.
import Link from 'next/link';
import { apiSafe } from '@/lib/api';
import type { RegEntry } from '@/lib/registry';
import { BlogTag, PageHero } from '@/components/uui';
import { Accordion, BottomActs, Bullets, RegTable, ServiceCard, Stats, Sub } from '@/components/home/D';
import { BookOpen01, Building07, Receipt } from '@untitledui/icons';

export const metadata = { title: 'Boravišna taksa i prijava gostiju', description: 'Kako se prijavljuju gosti i plaća boravišna taksa u kantonu: prijava.ba, turističke zajednice, obaveze smještaja.' };
export const dynamic = 'force-dynamic';

const STEPS: [string, string][] = [
  ['Registrujte objekat u sistemu', 'pristup prijava.ba dobijate preko turističke zajednice na čijem je području objekat.'],
  ['Prijavite gosta pri dolasku', 'podatke o gostu unosite u prijava.ba.'],
  ['Naplatite boravišnu taksu', 'plaća je gost uz cijenu smještaja, prema propisanom iznosu za mjesto boravka.'],
  ['Odjavite gosta i uplatite taksu', 'na propisani račun u propisanom roku.'],
];
const GUIDE = 'https://hercegovina.ba/wp-content/uploads/2024/09/Korisnicko-uputstvo-HNZ_K.pdf';

export default async function TouristTax() {
  const tz = await apiSafe<{ items: RegEntry[] }>('/registries/turisticke-zajednice/entries?limit=50', { items: [] });
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Turizam i baština', href: '/turizam-i-bastina' }, { label: 'Boravišna taksa' }]}
        eyebrow="Za smještajne objekte" title="Boravišna taksa i prijava gostiju"
        search={{ action: '/pretraga', placeholder: 'Pretraži upute' }}
        actions={<Link href="/registri/turisticke-zajednice">Turističke zajednice</Link>}
      >
        Gosti se u kantonu prijavljuju elektronski, preko aplikacije prijava.ba. Prijavu i boravišnu taksu vode turističke zajednice; Ministarstvo ne prima prijave gostiju.
      </PageHero>

      {/* 04 · Prijava gostiju (Figma 320:86915) */}
      <Sub>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-16">
          <div className="flex flex-col gap-4 lg:flex-1">
            <div className="flex flex-col gap-3">
              <p className="text-[14px] leading-5 font-semibold text-[var(--br-600)]">Prijava gostiju</p>
              <h2 className="text-[30px] leading-[38px] font-semibold text-[#171717] lg:text-[36px] lg:leading-[44px]">Obavezna elektronska prijava</h2>
              <p className="text-[16px] leading-6 text-[#525252] lg:text-[18px] lg:leading-7">Prijava.ba je web aplikacija kojom smještajni objekti prijavljuju i odjavljuju goste u turističkim zajednicama, a strane goste po želji i službi za poslove sa strancima.</p>
            </div>
            <Stats cols="max-lg:!grid-cols-1 lg:grid-cols-1" items={[['704', 'subjekta evidentirano u sistemu do 15. 9. 2026. (izvor: Turistička zajednica HNK)']]} />
            <Bullets items={['Pristup i pomoć pri radu daje turistička zajednica na čijem je području objekat.']} />
          </div>
          <div className="flex flex-col gap-3 lg:w-[520px] lg:shrink-0">
            <ol className="flex flex-col gap-3">
              {STEPS.map(([t, x], i) => <li key={t} className="flex gap-4 text-[18px] leading-[31px] text-[#404040]"><span className="mt-0.5 flex h-7 min-w-[27px] shrink-0 items-center justify-center rounded-[6px] bg-[var(--br-700)] text-[14px] leading-5 font-semibold text-white">{i + 1}</span><span><b className="font-semibold text-[#171717]">{t}</b> — {x}</span></li>)}
            </ol>
            <div className="flex flex-col gap-3 pt-3"><BottomActs acts={[{ label: 'Otvori prijava.ba', href: 'https://www.prijava.ba', v: 'primary', arrow: true, external: true }, { label: 'Preuzmi uputstvo', href: GUIDE, v: 'secondary', external: true }]} /></div>
          </div>
        </div>
      </Sub>

      {/* 05 · Iznos i kategorizacija */}
      <Sub bg="bg-[var(--br-25)]">
        <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
          <ServiceCard icon={<BookOpen01 size={22} />} tag="Turistička zajednica" title="Korisničko uputstvo" text="Uputstvo za prijava.ba za smještajne objekte u kantonu (Turistička zajednica HNK)." meta="PDF" cta="Preuzmi uputstvo" href={GUIDE} />
          <ServiceCard icon={<Receipt size={22} />} tag="Iznose objavljuje Ministarstvo" tagTone="gray" title="Iznos boravišne takse" text="Iznos zavisi od mjesta i propisa koji ga utvrđuje. Tačan iznos za vaš objekat potvrđuje turistička zajednica." meta="provjeriti s Ministarstvom" cta="Turističke zajednice" href="/registri/turisticke-zajednice" />
          <ServiceCard icon={<Building07 size={22} />} tag="Online" title="Kategorizacija objekta" text="Prije prijave gostiju objekat mora imati rješenje o kategorizaciji." meta="Rok: 30 dana" cta="Zahtjev za kategorizaciju" href="/e-usluge/obrasci/zahtjev-za-kategorizaciju" />
        </div>
      </Sub>

      {/* 06 · Turističke zajednice */}
      <Sub bg="bg-[var(--br-900)]" dark gap="gap-6" eyebrow="Kontakt" title="Turističke zajednice" text="Za pristup prijava.ba, uplatu takse i pitanja o prijavi gostiju. Upisnik se dopunjava; kontakte i status potvrđuje Ministarstvo." acts={[{ label: 'Cijeli upisnik', href: '/registri/turisticke-zajednice', v: 'outlineDark', arrow: true }]}>
        <RegTable head={['Turistička zajednica', 'Područje', 'Kontakt', 'Status']} empty="Upisnik je trenutno prazan."
          rows={tz.items.map((e) => ({ key: e.id, href: `/registri/turisticke-zajednice/${e.id}`, title: e.data.naziv, meta: 'Upisnik turističkih zajednica', c2: e.data.opcina, c3: e.data.telefon || e.data.email || e.data.kontakt || '—', status: <BlogTag tone={e.data.status === 'Aktivna' ? 'success' : 'gray'}>{e.data.status ?? '—'}</BlogTag> }))} />
      </Sub>

      {/* 07 · Pitanja */}
      <Sub eyebrow="Pitanja" title="Najčešća pitanja">
        <div className="max-w-[840px]">
          <Accordion items={[
            { q: 'Da li Ministarstvo prima prijave gostiju?', a: 'Ne. Gosti se prijavljuju u prijava.ba, a sistem vode turističke zajednice. Ministarstvo vodi kategorizaciju objekata i nadzor.' },
            { q: 'Ko plaća boravišnu taksu?', a: 'Gost koji koristi smještaj izvan mjesta prebivališta, uz izuzetke i umanjenja koje propisuju važeći propisi. Smještajni objekat taksu naplaćuje i uplaćuje.' },
            { q: 'Koliko iznosi taksa?', a: 'Iznos zavisi od mjesta. Turistička zajednica na čijem je području objekat daje važeći iznos; Ministarstvo će ga objaviti i na ovoj stranici.' },
            { q: 'Kako dobiti pristup prijava.ba?', a: <>Obratite se turističkoj zajednici svog mjesta. Kontakti su u <Link className="font-medium text-[var(--br-700)] underline" href="/registri/turisticke-zajednice">upisniku turističkih zajednica</Link>.</> },
            { q: 'Šta ako objekat nema rješenje o kategorizaciji?', a: <>Prvo podnesite <Link className="font-medium text-[var(--br-700)] underline" href="/e-usluge/obrasci/zahtjev-za-kategorizaciju">zahtjev za kategorizaciju</Link>.</> },
          ]} />
        </div>
      </Sub>
    </>
  );
}
