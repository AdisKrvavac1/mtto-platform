// F2-11: neradna nedjelja i praznici – pravilo, izuzeci, kalendar, kontrole i kazne, pitanja.
import Link from 'next/link';
import { apiSafe } from '@/lib/api';
import { upcoming } from '@/lib/nonworking';
import type { RegEntry } from '@/lib/registry';
import { PageHero } from '@/components/uui';
import { Accordion, BottomActs, Bullets, DateItem, Note, RegTable, ServiceCard, Sub } from '@/components/home/D';
import { AlertTriangle } from '@untitledui/icons';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Neradna nedjelja i praznici', description: 'Kada trgovine ne rade, izuzeci, kontrole inspekcije i kalendar za preuzimanje.' };

const DAYS = ['nedjelja', 'ponedjeljak', 'utorak', 'srijeda', 'četvrtak', 'petak', 'subota'];
const km = (n: number) => n.toLocaleString('bs-BA');
const day = (iso: string) => new Date(`${iso}T12:00:00`);

export default async function NonWorkingDays() {
  const [days, exc, report] = await Promise.all([
    upcoming(365),
    apiSafe<{ items: RegEntry[] }>('/registries/izuzeci-neradne-nedjelje/entries?limit=200', { items: [] }),
    apiSafe<{ items: RegEntry[] }>(`/registries/izvjestaj-nadzora/entries?limit=50&f.podrucje=${encodeURIComponent('Neradna nedjelja i praznici')}&sort=godina&dir=desc`, { items: [] }),
  ]);
  const special = days.filter((d) => d.kind !== 'Nedjelja');
  const nextOff = days[0];
  const totals = report.items.reduce((a, e) => ({ naloga: a.naloga + (e.data.prekrsajnihNaloga ?? 0), kazne: a.kazne + (e.data.iznosKazni ?? 0), subjekata: a.subjekata + (e.data.subjekataNepravilnosti ?? 0) }), { naloga: 0, kazne: 0, subjekata: 0 });

  const sundays = days.filter((d) => d.kind === 'Nedjelja').slice(0, 4);
  const fmtD = (d: Date) => `${DAYS[d.getDay()]}, ${d.getDate()}. ${d.getMonth() + 1}. ${d.getFullYear()}.`;
  const ctl = report.items[0];
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Trgovina', href: '/trgovina' }, { label: 'Neradni dani' }]}
        eyebrow="Radno vrijeme u trgovini" title="Neradna nedjelja i praznici"
        search={{ action: '/pretraga', placeholder: 'Pretraži datume' }}
        actions={<Link href="/e-usluge/prijava-inspekciji">Prijavi kršenje</Link>}
        stats={[
          { label: 'Sljedeći neradni dan', value: nextOff ? `${day(nextOff.date).getDate()}. ${day(nextOff.date).getMonth() + 1}.` : '—' },
          { label: 'Neradnih dana u 12 mjeseci', value: String(days.length) },
          ...(totals.naloga ? [{ label: 'Prekršajnih naloga u kontrolama', value: km(totals.naloga) }] : []),
        ]}
      >
        Prodajni objekti nedjeljom i u dane državnih praznika ne rade, osim zakonom propisanih izuzetaka. Ovdje su kalendar, izuzeci i rezultati kontrola.
      </PageHero>

      {/* 05 · Pravilo (Figma 317:86106) */}
      <Sub bg="bg-[var(--br-25)]">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-16">
          <div className="flex flex-col gap-4 lg:flex-1">
            <div className="flex flex-col gap-3">
              <p className="text-[14px] leading-5 font-semibold text-[var(--br-600)]">Pravilo</p>
              <h2 className="text-[30px] leading-[38px] font-semibold text-[#171717] lg:text-[36px] lg:leading-[44px]">Ko i kada ne radi</h2>
              <p className="text-[16px] leading-6 text-[#525252] lg:text-[18px] lg:leading-7">Zakon o unutrašnjoj trgovini Federacije BiH („Sl. novine FBiH”, br. 87/2024) uređuje rad prodajnih objekata nedjeljom i u dane državnih praznika. Na području kantona primjenjuje se od 17. novembra 2024.</p>
            </div>
            <Bullets items={['Prodajni objekti tih dana su zatvoreni. Izuzeci su objekti i djelatnosti koje propisuje zakon.', 'Popis izuzetaka s uslovima vodi Ministarstvo.', 'Nadzor provodi tržišna inspekcija. Rad protivno propisu prijavite online, i anonimno, ili telefonom inspekciji.']} />
          </div>
          <div className="lg:w-[400px] lg:shrink-0"><ServiceCard icon={<AlertTriangle size={22} />} tag="I anonimno" title="Trgovina radi u nedjelju?" text="Zapišite naziv, adresu i vrijeme. Fotografija ulaza ili računa pomaže inspekciji." meta="Rok: 30 dana" cta="Prijavi inspekciji" href="/e-usluge/prijava-inspekciji" /></div>
        </div>
      </Sub>

      {/* 06 · Kalendar */}
      <Sub id="kalendar" eyebrow="Kalendar" title="Narednih 12 mjeseci" text="Plavo su neradne nedjelje, zeleno državni praznici. Kalendar možete dodati u Outlook, Google ili Apple kalendar i automatski se osvježava." acts={[{ label: 'Preuzmi .ics', href: '/trgovina/neradni-dani.ics', v: 'primary', arrow: true }]}>
        <div className="grid gap-3 lg:grid-cols-2 lg:items-start lg:gap-6">
          <div className="flex flex-col gap-3">{sundays.map((s) => <DateItem key={s.date} date={day(s.date)} title={s.name || 'Neradna nedjelja'} text={fmtD(day(s.date))} />)}</div>
          <div className="flex flex-col gap-3">
            {special.length === 0 ? <Note>Ministarstvo još nije upisalo praznike za ovaj period.</Note> : special.map((s) => <DateItem key={s.date + s.name} green date={day(s.date)} title={s.name} text={<>{fmtD(day(s.date))}{!s.confirmed && ' · provjeriti s Ministarstvom'}{s.note && <span className="block">{s.note}</span>}</>} />)}
          </div>
        </div>
      </Sub>

      {/* 07 · Izuzeci */}
      <Sub id="izuzeci" bg="bg-[var(--br-50)]" gap="gap-6" eyebrow="Izuzeci" title="Ko smije raditi nedjeljom" text="Objekti i djelatnosti kojima je rad nedjeljom i praznikom dozvoljen, s uslovima.">
        {exc.items.length === 0 ? <Note>Ministarstvo priprema službeni popis izuzetaka s uslovima. Do objave, za konkretan objekat obratite se tržišnoj inspekciji.</Note> : (
          <RegTable head={['Objekat ili djelatnost', 'Uslov', 'Osnov', '']} bordered rows={exc.items.map((e) => ({ key: e.id, title: e.data.vrstaObjekta, c2: e.data.uslov ?? '—', c3: e.data.osnov ?? '—' }))} />
        )}
      </Sub>

      {/* 08 · Kontrole */}
      {report.items.length > 0 && (
        <Sub id="kontrole" bg="bg-[var(--br-900)]" dark eyebrow="Kontrole" title="Šta je inspekcija utvrdila" text={`Objavljeni rezultati nadzora nad radom nedjeljom i praznikom.${ctl?.data.mjere ? ` ${ctl.data.period ?? ctl.data.godina} — ${ctl.data.mjere}` : ''}`}>
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-6">
            {[['Subjekata s nepravilnostima', km(totals.subjekata)], ['Prekršajnih naloga', km(totals.naloga)], ['Iznos kazni', `${km(totals.kazne)} KM`]].map(([l, v]) => <div key={l} className="flex flex-col-reverse justify-end gap-1 rounded-[16px] bg-[var(--br-800)] px-6 py-5"><dt className="text-[14px] leading-5 font-medium text-[var(--br-200)]">{l}</dt><dd className="whitespace-nowrap text-[30px] leading-[38px] font-semibold text-white">{v}</dd></div>)}
          </dl>
          <BottomActs acts={[{ label: 'Plan i izvještaj nadzora', href: '/inspekcija', v: 'gold', arrow: true }, ...(ctl?.data.izvor ? [{ label: 'Izvor objave', href: String(ctl.data.izvor), v: 'outlineDark' as const, external: true }] : [])]} />
        </Sub>
      )}

      {/* 09 · Pitanja */}
      <Sub eyebrow="Pitanja" title="Najčešća pitanja">
        <div className="max-w-[840px]">
          <Accordion items={[
            { q: 'Da li zabrana važi za sve trgovine?', a: 'Važi za prodajne objekte, uz izuzetke koje propisuje zakon. Popis izuzetaka s uslovima je na ovoj stranici, a za konkretan slučaj obratite se tržišnoj inspekciji.' },
            { q: 'Šta je s praznicima?', a: 'Pravilo važi i u dane državnih praznika. Praznike i eventualno izmijenjeno radno vrijeme Ministarstvo upisuje u kalendar na ovoj stranici.' },
            { q: 'Kako prijaviti trgovinu koja radi u nedjelju?', a: <>Online preko <Link className="font-medium text-[var(--br-700)] underline" href="/e-usluge/prijava-inspekciji">prijave inspekciji</Link>, s imenom ili anonimno. Dobijate broj predmeta i kod za praćenje ishoda.</> },
            { q: 'Koja je kazna za rad nedjeljom?', a: 'Visinu prekršajnih kazni propisuje zakon; inspektor izdaje prekršajni nalog. Objavljeni rezultati kontrola su u odjeljku iznad.' },
            { q: 'Kako dodati kalendar u telefon?', a: 'Kliknite „Preuzmi .ics“. Na Androidu ga otvorite u Google kalendaru, na iPhoneu potvrdite pretplatu. Kalendar se osvježava kad Ministarstvo upiše novi praznik.' },
          ]} />
        </div>
      </Sub>
    </>
  );
}
