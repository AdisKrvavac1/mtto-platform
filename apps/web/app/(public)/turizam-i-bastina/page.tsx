import Link from 'next/link';
import { apiSafe, type PostListItem, type Facility } from '@/lib/api';
import { EMPTY, type RiskSummary } from '@/lib/risk';
import { dateShort, daysUntil } from '@/lib/format';
import EkoStrip from '@/components/home/EkoStrip';
import { Arrow, DHead, InfoNote, LinkCard, cx, dbtn, dwrap } from '@/components/home/D';
import { BlogTag, PageHero } from '@/components/uui';
import { ArrowUpRight, Building07, ChevronRight, Clock, Home02, Route, Ticket01, Users01 } from '@untitledui/icons';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Turizam i baština' };

type Stats = { facilities: number };
type List = { items: PostListItem[] };

export default async function TurizamPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const [stats, calls, facilities, risk] = await Promise.all([
    apiSafe<Stats>('/stats', { facilities: 0 }),
    apiSafe<List>(`/posts?type=JAVNI_POZIV&category=Turizam&limit=1`, { items: [] }),
    apiSafe<Facility[]>(`/facilities${sp.q ? `?q=${encodeURIComponent(sp.q)}` : ''}`, []),
    apiSafe<RiskSummary>('/risk/summary', EMPTY),
  ]);
  const call = calls.items[0];
  const left = call ? daysUntil(call.deadline) : null;
  const open = call && (left === null || left >= 0);

  const rows = facilities.slice(0, 5);
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Resori' }, { label: 'Turizam i baština' }]}
        eyebrow="Sektor za turizam i ugostiteljstvo"
        title="Održivi turizam i baština"
        search={{ action: '/pretraga', placeholder: 'Pretraži turizam i baštinu' }}
        actions={<Link href="/registri/ugostiteljski-objekti">Istraži kategorizirane objekte</Link>}
      >
        Službeni informacijski sustav za turističku privredu: kategorizacija objekata, licenciranje vodiča i poticaji za razvoj turističke ponude kantona.
      </PageHero>

      {/* BRZE VEZE (Figma 318:86963) */}
      <section className="bg-white py-12 md:py-16">
        <div className={cx(dwrap, 'grid gap-5 sm:grid-cols-2 lg:grid-cols-4')}>
          <LinkCard icon={<Ticket01 size={20} />} tag={call ? (open ? 'Otvoren' : 'Zatvoren') : 'Nema poziva'} tagTone={open ? 'success' : 'gray'} title="Javni natječaj" text={call ? call.title : 'Trenutno nema objavljenih poziva iz oblasti turizma.'} meta={call?.deadline ? <><Clock size={16} />Rok: {dateShort(call.deadline)}</> : undefined} cta="Javni pozivi" href="/javni-pozivi" />
          <LinkCard icon={<Building07 size={20} />} tag="Online" title="Zahtjev za kategorizaciju" text="Podnesite zahtjev elektronski i pratite ga brojem predmeta." meta={<><Clock size={16} />Rok: 30 dana</>} cta="Podnesi zahtjev" href="/e-usluge/obrasci/zahtjev-za-kategorizaciju" />
          <LinkCard icon={<Users01 size={20} />} tag="Registar" title="Turističke zajednice" text="Upisnik i kontakti turističkih zajednica kantona, gradova i općina." cta="Upisnik" href="/registri/turisticke-zajednice" />
          <LinkCard icon={<Home02 size={20} />} tag="Vodič" title="Boravišna taksa" text="Prijava gostiju na prijava.ba i obaveze iznajmljivača." meta="prijava.ba" cta="Saznaj više" href="/turizam-i-bastina/boravisna-taksa" />
        </div>
      </section>

      {/* TEMATSKE CJELINE */}
      <section className="bg-[var(--br-25)] py-16 md:py-20">
        <div className={dwrap}>
          <DHead eyebrow="Razvojni prioriteti" title="Tematske cjeline i strateški pravci turizma" text="Plan poticanja diverzifikacije turističkih proizvoda u ruralnim i urbanim područjima kantona." />
          <div className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {[['Baština i UNESCO', 'Kultura i UNESCO baština', 'Stari most u Mostaru, Počitelj, Blagaj i nekropola Radimlja kod Stoca.', '/hero/pocitelj-m.jpg'], ['Outdoor i aktivni', 'Cikloturizam i aktivni odmor', 'Ćiro trasa, planinarenje na Prenju i rafting Neretvom.', '/fig/tile-prenj.jpg'], ['Enogastronomija', 'Vinski turizam i agroturizam', 'Vinske ceste Hercegovine, žilavka i blatina, lokalna gastronomija.', '/hero/neretva-m.jpg'], ['Jadran i more', 'Primorski turizam i marikultura', 'Neum, jedini izlaz Bosne i Hercegovine na Jadransko more.', '/hero/neum-m.jpg']].map(([k, t, d, img]) => (
              <Link key={t} href="/mapa" className="group flex flex-col gap-2">
                <span className="block aspect-[4/3] overflow-hidden rounded-[12px] border border-[var(--br-100)] bg-[var(--br-50)]"><img src={img} alt="" className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" /></span>
                <span className="mt-2 text-[12px] font-semibold text-[var(--br-600)]">{k}</span>
                <span className="text-[18px] leading-7 font-semibold text-[#171717] group-hover:text-[var(--br-700)]">{t}</span>
                <span className="text-[14px] text-[#525252]">{d}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <EkoStrip risk={risk} intro="Kvalitet zraka i stanje voda važni su za turističku ponudu kanjona Neretve, Bune i obale u Neumu." />

      {/* REGISTAR OBJEKATA */}
      <section id="registri" className="scroll-mt-24 bg-white py-16 md:py-20">
        <div className={dwrap}>
          <DHead eyebrow="Javni popisi i evidencije" title="Službeni registri u sektoru turizma i ugostiteljstva" text="Centralna baza kategoriziranih objekata, licenciranih vodiča i turističkih agencija u nadležnosti Ministarstva." actions={<Link href="/registri/ugostiteljski-objekti" className={cx(dbtn.sm, dbtn.secondary)}>Cijeli registar ({facilities.length})<Arrow /></Link>} />
          <div className="mt-8 overflow-hidden rounded-[16px] border border-[#e5e5e5]">
            <div className="hidden grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_120px_120px_24px] gap-4 border-b border-[#e5e5e5] bg-[var(--br-25)] px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#737373] md:grid"><span>Objekat</span><span>Vrsta · Općina</span><span>Kategorija</span><span>Status</span><span /></div>
            <ul className="divide-y divide-[#e5e5e5]">
              {rows.map((f) => (
                <li key={f.id}><Link href={`/registri/ugostiteljski-objekti?q=${encodeURIComponent(f.name)}`} className="group grid gap-1 px-6 py-4 hover:bg-[var(--br-25)] md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_120px_120px_24px] md:items-center md:gap-4">
                  <span><b className="block text-[15px] font-semibold text-[#171717]">{f.name}</b><span className="text-[13px] text-[#737373]">{[f.decisionNumber, f.decisionDate && dateShort(f.decisionDate)].filter(Boolean).join(' · ')}</span></span>
                  <span className="text-[14px] text-[#525252]">{f.kind} · {f.municipality}</span>
                  <span className="text-[14px] tracking-[2px] text-[#171717]" aria-label={f.stars ? `${f.stars} zvjezdice` : 'bez kategorije'}>{f.stars ? '★'.repeat(f.stars) : '—'}</span>
                  <span><BlogTag tone="success">Aktivno</BlogTag></span>
                  <ChevronRight size={18} className="hidden text-[#a3a3a3] group-hover:text-[var(--br-700)] md:block" />
                </Link></li>
              ))}
              {rows.length === 0 && <li className="px-6 py-10 text-center text-[15px] text-[#525252]">Registar je trenutno prazan.</li>}
            </ul>
          </div>
        </div>
      </section>

      {/* ISPITI ZA VODIČE */}
      <section className="bg-[var(--mtto-institution-herzeg-gold)] py-14 md:py-16">
        <div className={cx(dwrap, 'flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between')}>
          <div className="max-w-[640px]"><p className="text-[13px] font-semibold text-[var(--br-800)]">Ispitni ciklus 2026</p><h2 className="mt-2 text-[28px] leading-9 font-semibold tracking-[-0.02em] text-[var(--br-900)] md:text-[32px] md:leading-10">Stručni ispiti za turističke vodiče i voditelje poslovnica</h2><p className="mt-3 text-[16px] text-[var(--br-900)]">Uslovi, prijava i literatura za polaganje općeg i posebnog dijela ispita.</p></div>
          <div className="flex flex-wrap gap-3"><Link href="/turisticki-vodici" className={cx(dbtn.md, dbtn.primary)}>Uvjeti i prijava<Arrow /></Link><Link href="/propisi" className={cx(dbtn.md, 'bg-white text-[var(--br-700)] hover:bg-[var(--br-25)]')}>Katalog pitanja</Link></div>
        </div>
      </section>

      {/* JAVNI POZIVI */}
      <section className="bg-[var(--br-25)] py-16 md:py-20">
        <div className={cx(dwrap, 'grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start')}>
          <DHead eyebrow="Bespovratna sredstva i transferi" title="Javni pozivi i sufinanciranje" text="Programi podrške udruženjima i privredi za razvoj turističke ponude i manifestacija." />
          {call ? (
            <div className="relative flex flex-col rounded-[16px] border border-[#e5e5e5] bg-white p-6">
              <div className="flex flex-wrap gap-2"><BlogTag tone="navy">Javni poziv</BlogTag><BlogTag tone={open ? 'success' : 'gray'}>{open ? 'Otvoren' : 'Zatvoren'}</BlogTag>{call.isDemo && <BlogTag tone="warning">Demo</BlogTag>}</div>
              <Link href={`/vijesti/${call.slug}`} className="mt-4 text-[18px] leading-7 font-semibold text-[#171717] after:absolute after:inset-0 hover:text-[var(--br-700)]">{call.title}</Link>
              <dl className="mt-4 flex flex-col gap-1.5 border-t border-[#e5e5e5] pt-4 text-[13px]">
                {call.deadline && <div className="flex justify-between"><dt className="text-[#737373]">Rok prijave</dt><dd className="font-semibold text-[#171717]">{dateShort(call.deadline)}</dd></div>}
                <div className="flex justify-between"><dt className="text-[#737373]">Status</dt><dd className="font-semibold text-[#171717]">{open ? (left !== null ? `Otvoren · još ${left} dana` : 'Otvoren') : 'Zatvoren poziv'}</dd></div>
              </dl>
              <span className="mt-5 inline-flex items-center gap-1 text-[14px] font-semibold text-[var(--br-700)]">Tekst javnog poziva<ArrowUpRight size={16} /></span>
            </div>
          ) : <InfoNote>Trenutno nema objavljenih poziva iz oblasti turizma.</InfoNote>}
        </div>
      </section>

      {/* KAKO REGISTRIRATI OBJEKAT */}
      <section className="bg-[var(--br-50)] py-16 md:py-20">
        <div className={cx(dwrap, 'grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start')}>
          <div>
            <DHead eyebrow="Vodič za iznajmljivače" title="Kako legalno registrirati smještajni objekat" text="Jedinstveni postupak sufinanciranja i kategorizacije objekata kroz tri koraka." />
            <ol className="mt-6 flex flex-col gap-3 text-[15px] leading-6 text-[#404040]">
              {[['Priprema dokumentacije', 'dokaz o vlasništvu, urbanistička saglasnost i upotrebna dozvola za objekat.'], ['Podnošenje zahtjeva', 'obrazac za kategorizaciju predaje se u pisarnici MTTO ili elektronski na portalu.'], ['Očevid i izdavanje rješenja', 'komisija utvrđuje kategoriju; rješenje se upisuje u javni registar.']].map(([t, d], i) => (
                <li key={t} className="flex gap-3"><span className="flex size-[22px] shrink-0 items-center justify-center rounded-[4px] bg-[var(--br-700)] text-[12px] font-semibold text-white">{i + 1}</span><span><b className="font-semibold text-[#171717]">{t}</b> — {d}</span></li>
              ))}
            </ol>
            <Link href="/propisi?q=kategorizacij" className={cx(dbtn.sm, dbtn.secondary, 'mt-6')}>Propisi o kategorizaciji</Link>
          </div>
          <LinkCard icon={<Route size={20} />} tag="Faza 2" tagTone="success" title="Digitalni vodiči i GPX staze" text="Besplatne interaktivne GPX rute (Ćiro staza, Via Dinarica, kanjon Neretve) za planinare i bicikliste." meta={<><Clock size={16} />GPX</>} cta="Otvori kartu" href="/mapa" />
        </div>
      </section>

      {/* KONTAKT SEKTORA */}
      <section className="bg-white py-14 md:py-16">
        <div className={dwrap}>
          <DHead eyebrow="Nadležna služba · Edina Jogunović" title="Sektor za turizam i ugostiteljstvo" text={<>Prijem stranaka ponedjeljak – petak 08:00 – 16:00, Braće Fejića bb, Mostar. <a href="tel:+38736552498" className="hover:underline">+387 36 552 498</a> · <a href="mailto:turizam@mtto.gov.ba" className="hover:underline">turizam@mtto.gov.ba</a></>} actions={<><Link href="/kontakt#upit" className={cx(dbtn.sm, dbtn.primary)}>Pošalji upit sektoru<Arrow /></Link><a href="tel:+38736552498" className={cx(dbtn.sm, dbtn.secondary)}>+387 36 552 498</a></>} />
        </div>
      </section>
    </>
  );
}
