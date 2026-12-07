import Link from 'next/link';
import { upcoming } from '@/lib/nonworking';
import { apiSafe } from '@/lib/api';
import { dateLong } from '@/lib/format';
import { EMPTY_PRICES, km, pct, type Prices } from '@/lib/trade';
import BasketChart from '@/components/trade/BasketChart';
import { BlogTag, CountUp, PageHero } from '@/components/uui';
import { BottomActs, Btn, Bullets, Note, PlaceCard, SectorCard, ServiceCard, Stats, Sub, cx } from '@/components/home/D';
import { AlertTriangle, Building07, CheckCircle, Clock, FileCheck02, Minus, Package, Plus, Receipt, Scales02, ShieldTick, ShoppingBag01, Sun, Tag01 } from '@untitledui/icons';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Trgovina i zaštita potrošača' };

const DAYS = ['nedjelja', 'ponedjeljak', 'utorak', 'srijeda', 'četvrtak', 'petak', 'subota'];
const fmt = (d: Date) => `${d.getDate()}. ${d.getMonth() + 1}. ${d.getFullYear()}.`;

/** Neradni dani: naredne nedjelje (zakon) i državni praznici (kalendar potvrđuje Ministarstvo). */
function calendar(now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const sundays: Date[] = [];
  const d = new Date(today);
  d.setDate(d.getDate() + ((7 - d.getDay()) % 7 || 7));
  if (today.getDay() === 0) sundays.push(new Date(today));
  while (sundays.length < 6) { sundays.push(new Date(d)); d.setDate(d.getDate() + 7); }
  const y = today.getFullYear();
  const holidays = [
    [new Date(y, 10, 25), 'Dan državnosti BiH'], [new Date(y + 1, 0, 1), 'Nova godina'], [new Date(y + 1, 0, 2), 'Nova godina, drugi dan'],
    [new Date(y + 1, 2, 1), 'Dan nezavisnosti BiH'], [new Date(y + 1, 4, 1), 'Praznik rada'],
  ].filter(([dt]) => (dt as Date) >= today).slice(0, 4) as [Date, string][];
  const endOfYear = new Date(y, 11, 31);
  let left = 0;
  for (const s = new Date(sundays[0]); s <= endOfYear; s.setDate(s.getDate() + 7)) left++;
  return { sundays, holidays, left };
}


const STEPS: [typeof Building07, string, string, string][] = [
  [Building07, 'Registracija subjekta', 'Obrt se registruje u općini, a privredno društvo kod nadležnog suda.', 'Općina / općinski sud'],
  [Receipt, 'Porezni i ID broj', 'Upis u registar poreznih obveznika i, po potrebi, PDV registracija.', 'Porezna uprava FBiH / UIO BiH'],
  [FileCheck02, 'Uslovi prodajnog objekta', 'Provjera minimalnih tehničkih uslova i namjene prostora prije otvaranja.', 'Općina / Ministarstvo'],
  [Tag01, 'Fiskalni uređaj', 'Svaka prodaja evidentira se fiskalnim računom.', 'Porezna uprava FBiH'],
  [Clock, 'Cijene i radno vrijeme', 'Cijene se ističu na proizvodu ili polici, a radno vrijeme na ulazu u objekat.', 'Trgovac'],
  [ShieldTick, 'Nadzor', 'Tržišna inspekcija provjerava uslove, cijene, račune i radno vrijeme.', 'Inspekcija'],
];

const RIGHTS = [
  { q: 'Kupio sam neispravan proizvod. Šta mogu uraditi?', a: 'Vratite se trgovcu s računom i podnesite reklamaciju. Sačuvajte račun i ambalažu dok se reklamacija ne riješi. Ako je trgovac odbije bez obrazloženja, obratite se inspekciji.' },
  { q: 'Cijena na kasi veća je nego na polici.', a: 'Istaknuta cijena je ponuda trgovca. Upozorite blagajnika i zatražite ispravku. Ako se odstupanje ponavlja, prijavite trgovca inspekciji, po mogućnosti s fotografijom police i računom.' },
  { q: 'Trgovac mi nije izdao fiskalni račun.', a: 'Zatražite fiskalni račun za svaku kupovinu. Račun je dokaz kupovine i osnova za reklamaciju.' },
  { q: 'Prodajni objekat radi u nedjelju.', a: 'Neki objekti po zakonu smiju raditi nedjeljom. Ako sumnjate da objekat radi protivno propisima, prijavite to tržišnoj inspekciji s adresom i vremenom.' },
];

const LOCAL = [
  [Sun, 'Vina', 'Žilavka i Blatina, vinarije i vinske ceste'], [Package, 'Med i pčelinji proizvodi', 'Kadulja, vrijesak i livadski med'],
  [ShoppingBag01, 'Suho voće', 'Smokve, šipak i sušeno voće'], [Scales02, 'Sirevi', 'Tradicionalni hercegovački sirevi'],
  [Tag01, 'Maslinovo ulje', 'Južna Hercegovina i Neum'], [CheckCircle, 'Ljekovito bilje', 'Kadulja, smilje i vrisak'],
] as const;

export default async function TrgovinaPage() {
  const { left } = calendar();
  // F2-11: praznici iz registra „neradni-dani“ (CMS), nedjelje po zakonu
  const next = (await upcoming(120)).slice(0, 6);
  // F4-04: cijene iz registra „pracenje-cijena“
  const prices = await apiSafe<Prices>('/market/prices', EMPTY_PRICES);
  const series = prices.basket.series;
  const last = series[series.length - 1];
  const change = series.length > 1 ? ((last.total - series[0].total) / series[0].total) * 100 : null;

  return (
    <>
      <PageHero
        crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Resori' }, { label: 'Trgovina' }]}
        eyebrow="Sektor za trgovinu"
        title="Trgovina i zaštita potrošača"
        search={{ action: '/pretraga', placeholder: 'Pretraži trgovinu i propise' }}
        actions={<Link href="/e-usluge/prijava-inspekciji">Prijavi nepravilnost</Link>}
      >
        Radno vrijeme i neradni dani, cijene osnovnih proizvoda, prava potrošača i vodič za trgovce na jednom mjestu.
      </PageHero>

      {/* 04 · Neradni dani (Figma 317:84353) */}
      <Sub id="radno-vrijeme" bg="bg-[var(--br-25)]">
        <div className="flex flex-col gap-6 lg:flex-row lg:gap-16">
          <div className="flex flex-col gap-4 lg:flex-1">
            <div className="flex flex-col gap-3">
              <p className="text-[14px] leading-5 font-semibold text-[var(--br-600)]">Radno vrijeme i neradni dani</p>
              <h2 className="text-[30px] leading-[38px] font-semibold text-[#171717] lg:text-[36px] lg:leading-[44px]">Rade li trgovine u nedjelju? Ne, uz izuzetke.</h2>
              <p className="text-[16px] leading-6 text-[#525252] lg:text-[18px] lg:leading-7">Zakon o unutrašnjoj trgovini FBiH („Sl. novine FBiH”, br. 87/2024): prodajni objekti nedjeljom su zatvoreni, uz zakonom propisane izuzetke. Primjena od 17. 11. 2024.</p>
            </div>
            <Bullets items={[['Prodajni objekti', 'nedjeljom zatvoreni, osim izuzetaka propisanih zakonom.'], ['Zakonski izuzeci', 'popis izuzetaka i rad za praznike objavljuje Ministarstvo.'], ['Rad protivno propisu', 'otvoren objekt nedjeljom prijavite tržišnoj inspekciji.']].map(([b, x]) => <><b className="font-semibold text-[#171717]">{b}</b> — {x}</>)} />
            <div className="flex flex-wrap gap-2"><BlogTag tone="outline">Federalni propis</BlogTag><BlogTag tone="outline">{left} neradnih nedjelja do kraja godine</BlogTag></div>
          </div>
          <div className="flex flex-col gap-3 lg:w-[460px] lg:shrink-0">
            {next.map((x) => [new Date(`${x.date}T12:00:00`), x.name, x.kind !== 'Nedjelja'] as const).map(([dt, n, hol]) => (
              <div key={dt.toISOString() + n} className="flex items-center gap-4 rounded-[16px] border border-[#d4d4d4] bg-white p-3">
                <span className={cx('flex size-14 shrink-0 flex-col items-center justify-center rounded-[12px]', hol ? 'bg-[#c7e6d3] text-[#0f5533]' : 'bg-[var(--br-50)] text-[var(--br-700)]')}><b className="text-[20px] leading-[30px] font-semibold">{dt.getDate()}</b><span className="text-[12px] leading-[18px] font-medium">{dt.getMonth() + 1}.</span></span>
                <span className="flex min-w-0 flex-col gap-0.5"><b className="text-[16px] leading-6 font-semibold text-[#171717]">{n}</b><span className="text-[14px] leading-5 text-[#525252]">{DAYS[dt.getDay()]}, {fmt(dt)}</span></span>
              </div>
            ))}
            <BottomActs acts={[{ label: 'Cijeli kalendar', href: '/trgovina/neradni-dani#kalendar', v: 'primary', arrow: true }, { label: 'Dodaj u kalendar (.ics)', href: '/trgovina/neradni-dani.ics', v: 'secondary', external: true }]} />
          </div>
        </div>
      </Sub>

      {/* 05 · Potrošačka korpa (F4-04) */}
      <Sub id="cijene" gap="gap-6" eyebrow="Praćenje cijena" title="Potrošačka korpa" text={prices.lastDate ? `Osnovni proizvodi i kretanje ukupne cijene korpe. Zadnje praćenje: ${dateLong(prices.lastDate)}.` : 'Cijene i dostupnost osnovnih proizvoda u trgovinama kantona.'}>
        {prices.demo && <span className="self-start"><BlogTag tone="warning">Demo podaci</BlogTag></span>}
        {!prices.lastDate ? (
          <Note>Praćenje cijena još nije objavljeno. Rezultati se pojavljuju ovdje čim Ministarstvo objavi prvo praćenje.</Note>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[1fr_520px]">
            <div className="rounded-[16px] border border-[#e5e5e5] p-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div><p className="text-[14px] text-[#525252]">Ukupno, korpa od {prices.basket.products.length} proizvoda</p><p className="mt-1 text-[36px] leading-[44px] font-semibold text-[#171717]">{last ? <CountUp value={`${km(last.total)} KM`} /> : '—'}</p></div>
                {change != null && <BlogTag tone={change > 0 ? 'pink' : 'success'}>{pct(change)} od {dateLong(series[0].datum)}</BlogTag>}
              </div>
              <div className="mt-6"><BasketChart series={series} /></div>
            </div>
            <div className="overflow-hidden rounded-[16px] border border-[#e5e5e5]">
              <div tabIndex={0} role="region" aria-label="Tabela, može se pomjerati vodoravno" className="overflow-x-auto">
                <table className="w-full min-w-[460px] text-[14px]">
                  <thead><tr className="bg-[var(--br-25)] text-left text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6b6b6b]"><th className="px-5 py-3">Proizvod</th><th className="px-5 py-3 text-right">Prosjek</th><th className="px-5 py-3 text-right">Promjena</th></tr></thead>
                  <tbody>
                    {prices.products.slice(0, 10).map((x) => (
                      <tr key={x.proizvod + x.jedinica} className="border-t border-[#e5e5e5]">
                        <td className="px-5 py-3"><b className="font-semibold text-[#171717]">{x.proizvod}</b> <span className="text-[#6b6b6b]">{x.jedinica}</span></td>
                        <td className="px-5 py-3 text-right font-semibold text-[#171717]">{km(x.avg)} KM</td>
                        <td className={`px-5 py-3 text-right font-semibold ${x.change == null ? 'text-[#6b6b6b]' : x.change > 0 ? 'text-[#d92d20]' : x.change < 0 ? 'text-[#067647]' : 'text-[#6b6b6b]'}`}>{pct(x.change)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
        <span><Btn a={{ label: 'Sve cijene i opskrbljenost', href: '/trgovina/cijene', v: 'secondary', arrow: true }} /></span>
      </Sub>

      {/* 06 · Otvaram trgovinu */}
      <Sub id="otvaram-trgovinu" bg="bg-[var(--br-50)]" eyebrow="Vodič za trgovce" title="Otvaram trgovinu" text="Pregled koraka od registracije do otvaranja prodajnog objekta, s institucijom koja je nadležna za svaki korak.">
        <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
          {STEPS.map(([I, t, x, who], i) => <SectorCard key={t} icon={<I size={22} />} title={t} text={<>{x} · {who}</>} href="/zivotne-situacije/otvaram-trgovacku-radnju" photo={i < 3 ? null : false} />)}
        </div>
        <span className="self-start"><BlogTag tone="warning">Nadležnosti: provjeriti s Ministarstvom</BlogTag></span>
        <BottomActs acts={[{ label: 'Cijeli vodič', href: '/zivotne-situacije/otvaram-trgovacku-radnju', v: 'primary', arrow: true }, { label: 'Samoprocjena prije inspekcije', href: '/trgovina/samoprocjena', v: 'secondary' }]} />
      </Sub>

      {/* 07 · Prava potrošača */}
      <Sub id="potrosaci" eyebrow="Zaštita potrošača" title="Koja su moja prava?" text="Odgovori na najčešće situacije u kupovini. Tekst je informativan; službeno tumačenje daje nadležna inspekcija.">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-12">
          <div className="flex flex-col lg:flex-1">
            {RIGHTS.map((r, i) => (
              <details key={r.q} open={i === 0} className="group border-b border-[#e5e5e5] py-5">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-[18px] leading-7 font-semibold text-[#171717] group-open:text-[var(--br-700)] [&::-webkit-details-marker]:hidden">
                  {r.q}
                  <span aria-hidden className="flex size-[30px] shrink-0 items-center justify-center rounded-[6px] bg-[var(--br-50)] text-[var(--br-700)] group-open:bg-[var(--mtto-institution-herzeg-gold)] group-open:text-[var(--br-900)]"><Plus size={18} className="group-open:hidden" /><Minus size={18} className="hidden group-open:block" /></span>
                </summary>
                <p className="mt-3 text-[16px] leading-6 text-[#525252]">{r.a}</p>
              </details>
            ))}
          </div>
          <div className="lg:w-[400px] lg:shrink-0">
            <ServiceCard icon={<AlertTriangle size={22} />} tag="I anonimno" title="Prijava nepravilnosti" text="Pogrešne cijene, račun koji nije izdan ili rad protivno propisima prijavite inspekciji. Božana Babić, inspekcija." meta={<a href="tel:+38736552103" className="hover:text-[var(--br-700)]">036 552 103</a>} cta="Prijavi online" href="/e-usluge/prijava-inspekciji" />
          </div>
        </div>
      </Sub>

      {/* 08 · Proizvedeno u Hercegovini */}
      <Sub id="proizvedeno" bg="bg-[var(--br-25)]" eyebrow="Lokalna privreda" title="Proizvedeno u Hercegovini" text="Katalog domaćih proizvođača po kategorijama. Proizvođači se upisuju kroz CMS nakon provjere podataka.">
        <span className="-mt-2 self-start lg:-mt-4"><BlogTag tone="gold">Demo · bez upisanih proizvođača</BlogTag></span>
        <div className="grid gap-4 lg:grid-cols-3 lg:gap-x-6 lg:gap-y-10">
          {LOCAL.map(([, t, x]) => <PlaceCard key={t} kicker="0 proizvođača u katalogu" title={t} text={x} />)}
        </div>
      </Sub>

      {/* 09 · Trgovina u brojkama */}
      <Sub id="statistika" bg="bg-[#f5f5f5]" eyebrow="Statistika" title="Trgovina u brojkama" text="Federalni pokazatelji iz javnih izvora i kantonalni pokazatelji koji se uvode s podacima Ministarstva.">
        <Stats items={[[<CountUp key="a" value="1.377 KM" />, 'Prosječna neto plata u trgovini, FBiH · sept. 2026.'], [<CountUp key="b" value="6,51 %" />, 'Rast fiskalnog prometa, FBiH · I–VII 2025.'], ['Faza 2', 'Prodajni objekti u HNK'], ['Faza 2', 'Prijave potrošača']]} />
        <span className="self-start"><BlogTag tone="neutral">Izvor: Federalno ministarstvo trgovine, Paragraf.ba</BlogTag></span>
      </Sub>

      {/* 10 · Kontakt sektora */}
      <Sub id="kontakt" gap="gap-6" eyebrow="Sektor za trgovinu" title="Nazif Nezirić" text="Radnim danima 08:00–16:00" acts={[{ label: '036 551 823', href: 'tel:+38736551823', v: 'primary', arrow: true }, { label: 'info@mtto.gov.ba', href: 'mailto:info@mtto.gov.ba', v: 'secondary' }]} />
    </>
  );
}
