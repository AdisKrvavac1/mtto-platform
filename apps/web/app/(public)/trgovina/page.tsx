import Link from 'next/link';
import { upcoming } from '@/lib/nonworking';
import { apiSafe } from '@/lib/api';
import { dateLong } from '@/lib/format';
import { EMPTY_PRICES, km, pct, type Prices } from '@/lib/trade';
import BasketChart from '@/components/trade/BasketChart';
import { BlogTag, CountUp, PageHero } from '@/components/uui';
import { Arrow, DHead, cx, dbtn, dwrap } from '@/components/home/D';
import { AlertTriangle, ArrowUpRight, Building07, CheckCircle, Clock, FileCheck02, InfoCircle, Minus, Package, Phone, Plus, Receipt, Scales02, ShieldTick, ShoppingBag01, Sun, Tag01 } from '@untitledui/icons';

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

  const ghost = 'relative flex aspect-[16/9] items-center justify-center overflow-hidden rounded-[12px] border border-[var(--br-100)] bg-[var(--br-50)] text-[var(--br-600)]';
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

      {/* 1 RADNO VRIJEME (Figma 317:84353) */}
      <section id="radno-vrijeme" className="scroll-mt-24 bg-[var(--br-25)] py-16 md:py-20">
        <div className={cx(dwrap, 'grid gap-10 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-16')}>
          <div>
            <p className="text-[13px] font-semibold text-[var(--br-600)]">Radno vrijeme i neradni dani</p>
            <h2 className="mt-2 text-[30px] leading-[38px] font-semibold tracking-[-0.02em] text-[#171717] md:text-[36px] md:leading-[44px]">Rade li trgovine u nedjelju? Ne, uz izuzetke.</h2>
            <p className="mt-4 text-[16px] leading-6 text-[#525252]">Zakon o unutrašnjoj trgovini FBiH („Sl. novine FBiH”, br. 87/2024): prodajni objekti nedjeljom su zatvoreni, uz zakonom propisane izuzetke. Primjena od 17. 11. 2024.</p>
            <ul className="mt-5 flex flex-col gap-3 text-[15px] text-[#404040]">
              {[['Prodajni objekti', 'nedjeljom zatvoreni, osim izuzetaka propisanih zakonom.'], ['Zakonski izuzeci', 'popis izuzetaka i rad za praznike objavljuje Ministarstvo.'], ['Rad protivno propisu', 'otvoren objekt nedjeljom prijavite tržišnoj inspekciji.']].map(([b, x]) => <li key={b} className="flex gap-3"><span aria-hidden className="mt-2 size-[7px] shrink-0 bg-[var(--mtto-institution-herzeg-gold)]" /><span><b className="font-semibold text-[#171717]">{b}</b> — {x}</span></li>)}
            </ul>
            <div className="mt-5 flex flex-wrap gap-2"><BlogTag tone="outline">Federalni propis</BlogTag><BlogTag tone="outline">{left} neradnih nedjelja do kraja godine</BlogTag></div>
          </div>
          <div>
            <ul className="flex flex-col gap-2.5">
              {next.map((x) => [new Date(`${x.date}T12:00:00`), x.name, x.kind !== 'Nedjelja'] as const).map(([dt, n, hol]) => (
                <li key={dt.toISOString() + n} className="flex items-center gap-4 rounded-[12px] border border-[#e5e5e5] bg-white p-3">
                  <span className={cx('flex size-12 shrink-0 flex-col items-center justify-center rounded-[8px]', hol ? 'bg-[#dcfae6] text-[#067647]' : 'bg-[var(--br-50)] text-[var(--br-700)]')}><b className="text-[18px] leading-5">{dt.getDate()}</b><span className="text-[11px] leading-3 font-semibold">{dt.getMonth() + 1}.</span></span>
                  <span className="min-w-0"><b className="block text-[14px] font-semibold text-[#171717]">{n}</b><span className="text-[13px] text-[#525252]">{DAYS[dt.getDay()]}, {fmt(dt)}</span></span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-2"><Link href="/trgovina/neradni-dani#kalendar" className={cx(dbtn.sm, dbtn.primary)}>Cijeli kalendar<Arrow /></Link><a href="/trgovina/neradni-dani.ics" className={cx(dbtn.sm, dbtn.secondary)}>Dodaj u kalendar (.ics)</a></div>
          </div>
        </div>
      </section>

      {/* 2 CIJENE (F4-04) */}
      <section id="cijene" className="scroll-mt-24 bg-white py-16 md:py-20">
        <div className={dwrap}>
          <DHead eyebrow="Praćenje cijena" title="Potrošačka korpa" text={prices.lastDate ? `Osnovni proizvodi i kretanje ukupne cijene korpe. Zadnje praćenje: ${dateLong(prices.lastDate)}.` : 'Cijene i dostupnost osnovnih proizvoda u trgovinama kantona.'} actions={prices.demo ? <BlogTag tone="warning">Demo podaci</BlogTag> : undefined} />
          {!prices.lastDate ? (
            <p className="mt-8 flex items-center gap-3 rounded-[10px] border border-[var(--br-100)] bg-[var(--br-25)] px-4 py-3.5 text-[14px] text-[var(--br-800)]"><InfoCircle size={20} className="shrink-0 text-[var(--br-700)]" />Praćenje cijena još nije objavljeno. Rezultati se pojavljuju ovdje čim Ministarstvo objavi prvo praćenje.</p>
          ) : (
            <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_520px]">
              <div className="rounded-[16px] border border-[#e5e5e5] p-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div><p className="text-[14px] text-[#525252]">Ukupno, korpa od {prices.basket.products.length} proizvoda</p><p className="mt-1 text-[36px] leading-[44px] font-semibold text-[#171717]">{last ? <CountUp value={`${km(last.total)} KM`} /> : '—'}</p></div>
                  {change != null && <BlogTag tone={change > 0 ? 'pink' : 'success'}>{pct(change)} od {dateLong(series[0].datum)}</BlogTag>}
                </div>
                <div className="mt-6"><BasketChart series={series} /></div>
              </div>
              <div className="overflow-hidden rounded-[16px] border border-[#e5e5e5]">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[460px] text-[14px]">
                    <thead><tr className="bg-[var(--br-25)] text-left text-[11px] font-semibold uppercase tracking-[0.06em] text-[#737373]"><th className="px-5 py-3">Proizvod</th><th className="px-5 py-3 text-right">Prosjek</th><th className="px-5 py-3 text-right">Promjena</th></tr></thead>
                    <tbody>
                      {prices.products.slice(0, 10).map((x) => (
                        <tr key={x.proizvod + x.jedinica} className="border-t border-[#e5e5e5]">
                          <td className="px-5 py-3"><b className="font-semibold text-[#171717]">{x.proizvod}</b> <span className="text-[#737373]">{x.jedinica}</span></td>
                          <td className="px-5 py-3 text-right font-semibold text-[#171717]">{km(x.avg)} KM</td>
                          <td className={`px-5 py-3 text-right font-semibold ${x.change == null ? 'text-[#737373]' : x.change > 0 ? 'text-[#d92d20]' : x.change < 0 ? 'text-[#067647]' : 'text-[#737373]'}`}>{pct(x.change)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
          <Link href="/trgovina/cijene" className={cx(dbtn.sm, dbtn.secondary, 'mt-6')}>Sve cijene i opskrbljenost<Arrow /></Link>
        </div>
      </section>

      {/* 3 OTVARAM TRGOVINU */}
      <section id="otvaram-trgovinu" className="scroll-mt-24 bg-[var(--br-50)] py-16 md:py-20">
        <div className={dwrap}>
          <DHead eyebrow="Vodič za trgovce" title="Otvaram trgovinu" text="Pregled koraka od registracije do otvaranja prodajnog objekta, s institucijom koja je nadležna za svaki korak." />
          <ol className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {STEPS.map(([I, t, x, who], i) => (
              <li key={t} className="flex flex-col rounded-[16px] border border-[#e5e5e5] bg-white p-6">
                <span className="flex items-center justify-between"><span className="flex size-10 items-center justify-center rounded-[8px] bg-[var(--br-50)] text-[var(--br-700)]"><I size={20} /></span><span className="flex size-7 items-center justify-center rounded-[4px] bg-[var(--br-700)] text-[12px] font-semibold text-white">{i + 1}</span></span>
                <h3 className="mt-5 text-[18px] leading-7 font-semibold text-[#171717]">{t}</h3>
                <p className="mt-1 flex-1 text-[14px] leading-5 text-[#525252]">{x} <span className="text-[#737373]">· {who}</span></p>
              </li>
            ))}
          </ol>
          <div className="mt-5"><BlogTag tone="warning">Nadležnosti: provjeriti s Ministarstvom</BlogTag></div>
          <div className="mt-6 flex flex-wrap gap-2"><Link href="/zivotne-situacije/otvaram-trgovacku-radnju" className={cx(dbtn.sm, dbtn.primary)}>Cijeli vodič<Arrow /></Link><Link href="/trgovina/samoprocjena" className={cx(dbtn.sm, dbtn.secondary)}>Samoprocjena prije inspekcije</Link><Link href="/propisi?q=trgovin" className={cx(dbtn.sm, dbtn.secondary)}>Propisi i obrasci za trgovinu</Link></div>
        </div>
      </section>

      {/* 4 PRAVA POTROŠAČA */}
      <section id="potrosaci" className="scroll-mt-24 bg-white py-16 md:py-20">
        <div className={cx(dwrap, 'grid gap-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-16')}>
          <div>
            <DHead eyebrow="Zaštita potrošača" title="Koja su moja prava?" text="Odgovori na najčešće situacije u kupovini. Tekst je informativan; službeno tumačenje daje nadležna inspekcija." />
            <div className="mt-8 border-t border-[#e5e5e5]">
              {RIGHTS.map((r, i) => (
                <details key={r.q} open={i === 0} className="group border-b border-[#e5e5e5] py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16px] font-semibold text-[#171717] group-open:text-[var(--br-700)] [&::-webkit-details-marker]:hidden">
                    {r.q}
                    <span aria-hidden className="flex size-6 shrink-0 items-center justify-center rounded-[4px] bg-[var(--br-50)] text-[var(--br-700)] group-open:bg-[var(--mtto-institution-herzeg-gold)] group-open:text-[var(--br-900)]"><Plus size={16} className="group-open:hidden" /><Minus size={16} className="hidden group-open:block" /></span>
                  </summary>
                  <p className="mt-2 pr-10 text-[14px] leading-[22px] text-[#525252]">{r.a}</p>
                </details>
              ))}
            </div>
          </div>
          <div className="flex flex-col rounded-[16px] border border-[#e5e5e5] bg-white p-6 lg:self-start">
            <span className="flex items-start justify-between"><span className="flex size-10 items-center justify-center rounded-[8px] bg-[var(--br-50)] text-[var(--br-700)]"><AlertTriangle size={20} /></span><BlogTag tone="success">I anonimno</BlogTag></span>
            <h3 className="mt-5 text-[18px] leading-7 font-semibold text-[#171717]">Prijava nepravilnosti</h3>
            <p className="mt-1 text-[14px] leading-5 text-[#525252]">Pogrešne cijene, račun koji nije izdan ili rad protivno propisima prijavite inspekciji. Božana Babić, inspekcija.</p>
            <span className="mt-5 flex items-center justify-between border-t border-[#e5e5e5] pt-4 text-[13px]"><a href="tel:+38736552103" className="flex items-center gap-1.5 text-[#404040] hover:text-[var(--br-700)]"><Phone size={16} />036 552 103</a><Link href="/e-usluge/prijava-inspekciji" className="inline-flex items-center gap-1 font-semibold text-[var(--br-700)]">Prijavi online<ArrowUpRight size={16} /></Link></span>
          </div>
        </div>
      </section>

      {/* 5 PROIZVEDENO U HERCEGOVINI */}
      <section id="proizvedeno" className="scroll-mt-24 bg-[var(--br-25)] py-16 md:py-20">
        <div className={dwrap}>
          <DHead eyebrow="Lokalna privreda" title="Proizvedeno u Hercegovini" text="Katalog domaćih proizvođača po kategorijama. Proizvođači se upisuju kroz CMS nakon provjere podataka." />
          <div className="mt-5"><BlogTag tone="warning">Demo · bez upisanih proizvođača</BlogTag></div>
          <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {LOCAL.map(([I, t, x]) => (
              <div key={t} className="flex flex-col gap-2">
                <div className={ghost}><img src="/portal/izohipse.svg" alt="" aria-hidden className="absolute inset-0 size-full object-cover opacity-40" /><I size={32} className="relative" /></div>
                <p className="mt-2 text-[12px] font-semibold text-[var(--br-600)]">0 proizvođača u katalogu</p>
                <h3 className="text-[18px] leading-7 font-semibold text-[#171717]">{t}</h3>
                <p className="text-[14px] text-[#525252]">{x}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6 STATISTIKA */}
      <section id="statistika" className="scroll-mt-24 bg-[#f5f5f5] py-16 md:py-20">
        <div className={dwrap}>
          <DHead eyebrow="Statistika" title="Trgovina u brojkama" text="Federalni pokazatelji iz javnih izvora i kantonalni pokazatelji koji se uvode s podacima Ministarstva." />
          <dl className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {([['1.377 KM', 'Prosječna neto plata u trgovini, FBiH · sept. 2026.'], ['6,51 %', 'Rast fiskalnog prometa, FBiH · I–VII 2025.'], ['Faza 2', 'Prodajni objekti u HNK'], ['Faza 2', 'Prijave potrošača']] as const).map(([v, l]) => (
              <div key={l} className="flex flex-col-reverse rounded-[12px] border border-[#e5e5e5] bg-white px-5 py-4"><dt className="text-[13px] text-[#525252]">{l}</dt><dd className="text-[26px] leading-[34px] font-semibold text-[#171717]">{v.startsWith('Faza') ? v : <CountUp value={v} />}</dd></div>
            ))}
          </dl>
          <div className="mt-4"><BlogTag tone="outline">Izvor: Federalno ministarstvo trgovine, Paragraf.ba</BlogTag></div>
        </div>
      </section>

      {/* 7 KONTAKT */}
      <section id="kontakt" className="scroll-mt-24 bg-white py-14 md:py-16">
        <div className={dwrap}>
          <DHead eyebrow="Sektor za trgovinu" title="Nazif Nezirić" text="Radnim danima 08:00–16:00" actions={<><a href="tel:+38736551823" className={cx(dbtn.sm, dbtn.primary)}>036 551 823<Arrow /></a><a href="mailto:info@mtto.gov.ba" className={cx(dbtn.sm, dbtn.secondary)}>info@mtto.gov.ba</a></>} />
        </div>
      </section>
    </>
  );
}
