import Link from 'next/link';
import { apiSafe, type PostListItem, type Facility } from '@/lib/api';
import { EMPTY, type RiskSummary } from '@/lib/risk';
import { dateShort, daysUntil } from '@/lib/format';
import EkoStrip from '@/components/home/EkoStrip';
import { Btn, Note, PlaceCard, ServiceCard, Sub, type Act } from '@/components/home/D';
import { BlogTag, PageHero } from '@/components/uui';
import { ArrowUpRight, Building07, ChevronRight, Home02, Route, Ticket01, Users01 } from '@untitledui/icons';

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

  const rows = facilities.slice(0, 3);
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

      {/* 04 · Brzi pristup (Figma 318:86963) */}
      <Sub>
        <div className="grid gap-4 lg:grid-cols-4 lg:gap-6">
          <ServiceCard icon={<Ticket01 size={22} />} tag={call ? (open ? 'Otvoren' : 'Zatvoren') : 'Nema poziva'} tagTone={open ? 'success' : 'gray'} title="Javni natječaj" text={call ? 'Sufinansiranje festivala i manifestacija od značaja za turizam.' : 'Trenutno nema objavljenih poziva iz oblasti turizma.'} meta={call?.deadline ? `Rok: ${dateShort(call.deadline).replace(/\.$/, '.')}` : '—'} cta="Javni pozivi" href="/javni-pozivi" />
          <ServiceCard icon={<Building07 size={22} />} tag="Online" title="Zahtjev za kategorizaciju" text="Podnesite zahtjev elektronski i pratite ga brojem predmeta." meta="Rok: 30 dana" cta="Podnesi zahtjev" href="/e-usluge/obrasci/zahtjev-za-kategorizaciju" />
          <ServiceCard icon={<Users01 size={22} />} tag="Registar" title="Turističke zajednice" text="Upisnik i kontakti turističkih zajednica kantona, gradova i općina." meta="3 zapisa" cta="Upisnik" href="/registri/turisticke-zajednice" />
          <ServiceCard icon={<Home02 size={22} />} tag="Vodič" title="Boravišna taksa" text="Prijava gostiju na prijava.ba i obaveze iznajmljivača." meta="prijava.ba" cta="Saznaj više" href="/turizam-i-bastina/boravisna-taksa" />
        </div>
      </Sub>

      {/* 05 · Tematske cjeline */}
      <Sub bg="bg-[var(--br-25)]" eyebrow="Razvojni prioriteti" title="Tematske cjeline i strateški pravci turizma" text="Plan poticanja diverzifikacije turističkih proizvoda u ruralnim i urbanim područjima kantona.">
        <div className="grid gap-4 lg:grid-cols-4 lg:gap-6">
          {[['Baština i UNESCO', 'Kultura i UNESCO baština', 'Stari most u Mostaru, Počitelj, Blagaj i nekropola Radimlja kod Stoca.', '/hero/pocitelj-m.jpg'], ['Outdoor i aktivni', 'Cikloturizam i aktivni odmor', 'Ćiro trasa, planinarenje na Prenju i rafting Neretvom.', '/fig/tile-prenj.jpg'], ['Enogastronomija', 'Vinski turizam i agroturizam', 'Vinske ceste Hercegovine, žilavka i blatina, lokalna gastronomija.', '/hero/neretva-m.jpg'], ['Jadran i more', 'Primorski turizam i marikultura', 'Neum, jedini izlaz Bosne i Hercegovine na Jadransko more.', '/hero/neum-m.jpg']].map(([k, t, d, img]) => <PlaceCard key={t} href="/mapa" img={img} kicker={k} title={t} text={d} />)}
        </div>
      </Sub>

      {/* 06 · Eko-monitoring uživo */}
      <EkoStrip risk={risk} intro="Kvalitet zraka i stanje voda važni su za turističku ponudu kanjona Neretve, Bune i obale u Neumu." />

      {/* 07 · Registar objekata */}
      <Sub id="registri" gap="gap-6" eyebrow="Javni popisi i evidencije" title="Službeni registri u sektoru turizma i ugostiteljstva" text="Centralna baza kategoriziranih objekata, licenciranih vodiča i turističkih agencija u nadležnosti Ministarstva." acts={[{ label: `Cijeli registar (${facilities.length})`, href: '/registri/ugostiteljski-objekti', v: 'secondary', arrow: true }]}>
        <div className="overflow-hidden rounded-[20px] border border-[#d4d4d4] bg-white px-4 lg:px-0">
          <div className="hidden grid-cols-[594px_minmax(0,1fr)_120px_120px_20px] gap-6 border-b border-[#d4d4d4] bg-[var(--br-25)] px-6 py-3 text-[11px] leading-[14px] font-semibold uppercase tracking-[0.06em] text-[#737373] lg:grid"><span>Objekat</span><span>Vrsta · Općina</span><span>Kategorija</span><span>Status</span><span /></div>
          <ul>
            {rows.map((f) => (
              <li key={f.id} className="border-b border-[#d4d4d4] last:border-0"><Link href={`/registri/ugostiteljski-objekti?q=${encodeURIComponent(f.name)}`} className="group flex flex-col gap-1.5 py-4 lg:grid lg:grid-cols-[594px_minmax(0,1fr)_120px_120px_20px] lg:items-center lg:gap-6 lg:px-6 lg:py-[18px] lg:hover:bg-[var(--br-25)]">
                <span className="lg:hidden"><BlogTag tone="success">Aktivno</BlogTag></span>
                <span className="flex flex-col gap-0.5"><b className="text-[16px] leading-6 font-semibold text-[#171717]">{f.name}</b><span className="text-[14px] leading-5 text-[#525252]">{[f.decisionNumber, f.decisionDate && dateShort(f.decisionDate)].filter(Boolean).join(' · ')}</span></span>
                <span className="flex gap-3 text-[14px] leading-5 text-[#404040] lg:contents"><span>{f.kind} · {f.municipality}</span><span aria-label={f.stars ? `${f.stars} zvjezdice` : 'bez kategorije'}>{f.stars ? '★'.repeat(f.stars) : '—'}</span></span>
                <span className="hidden lg:block"><BlogTag tone="success">Aktivno</BlogTag></span>
                <ChevronRight size={20} className="hidden text-[#a3a3a3] group-hover:text-[var(--br-700)] lg:block" />
              </Link></li>
            ))}
            {rows.length === 0 && <li className="px-6 py-10 text-center text-[15px] text-[#525252]">Registar je trenutno prazan.</li>}
          </ul>
        </div>
      </Sub>

      {/* 08 · Ispitni ciklus (D / CTA) */}
      <section className="bg-[var(--mtto-institution-herzeg-gold)]">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-8 px-5 py-14 lg:flex-row lg:items-center lg:justify-between lg:px-20 lg:py-24">
          <div className="flex max-w-[720px] flex-col gap-3"><p className="text-[14px] leading-5 font-semibold text-[var(--br-900)]">Ispitni ciklus 2026</p><h2 className="text-[30px] leading-[38px] font-semibold text-[#020d1a] lg:text-[36px] lg:leading-[44px]">Stručni ispiti za turističke vodiče i voditelje poslovnica</h2><p className="text-[16px] leading-6 text-[var(--br-800)] lg:text-[18px] lg:leading-7">Uslovi, prijava i literatura za polaganje općeg i posebnog dijela ispita.</p></div>
          <div className="flex flex-col gap-3 lg:flex-row">{([{ label: 'Uvjeti i prijava', href: '/turisticki-vodici', v: 'primary', arrow: true }, { label: 'Katalog pitanja', href: '/propisi', v: 'secondary' }] as Act[]).map((x) => <Btn key={x.label} a={x} size="lg" className="max-lg:w-full" />)}</div>
        </div>
      </section>

      {/* 09 · Javni pozivi */}
      <Sub bg="bg-[var(--br-25)]">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between lg:gap-12">
          <div className="flex max-w-[840px] flex-col gap-3">
            <p className="text-[14px] leading-5 font-semibold text-[var(--br-600)]">Bespovratna sredstva i transferi</p>
            <h2 className="text-[30px] leading-[38px] font-semibold text-[#171717] lg:text-[36px] lg:leading-[44px]">Javni pozivi i sufinanciranje</h2>
            <p className="text-[16px] leading-6 text-[#525252] lg:text-[18px] lg:leading-7">Programi podrške udruženjima i privredi za razvoj turističke ponude i manifestacija.</p>
          </div>
          {call ? (
            <div className="group relative flex flex-col gap-[18px] rounded-[20px] border border-[#e5e5e5] bg-white p-7 lg:w-[392px] lg:shrink-0">
              <div className="flex flex-wrap gap-2"><BlogTag tone="navy">Javni poziv</BlogTag><BlogTag tone={open ? 'success' : 'gray'}>{open ? 'Otvoren' : 'Zatvoren'}</BlogTag>{call.isDemo && <BlogTag tone="warning">Demo</BlogTag>}</div>
              <Link href={`/vijesti/${call.slug}`} className="text-[20px] leading-[30px] font-semibold text-[#171717] after:absolute after:inset-0 group-hover:text-[var(--br-700)]">{call.title}</Link>
              <dl className="flex flex-col gap-2 border-t border-[#e5e5e5] pt-3.5 text-[14px] leading-5">
                {call.deadline && <div className="flex justify-between gap-4"><dt className="font-medium text-[#737373]">Rok prijave</dt><dd className="font-semibold text-[#171717]">{dateShort(call.deadline)}</dd></div>}
                <div className="flex justify-between gap-4"><dt className="font-medium text-[#737373]">Status</dt><dd className="text-right font-semibold text-[#171717]">{open ? (left !== null ? `Otvoren · još ${left} dana` : 'Otvoren') : 'Zatvoren poziv'}</dd></div>
              </dl>
              <span className="inline-flex items-center gap-1.5 pt-1 text-[14px] leading-5 font-semibold text-[var(--br-700)]">Tekst javnog poziva<ArrowUpRight size={16} /></span>
            </div>
          ) : <div className="lg:w-[392px] lg:shrink-0"><Note>Trenutno nema objavljenih poziva iz oblasti turizma.</Note></div>}
        </div>
      </Sub>

      {/* 10 · Vodič za iznajmljivače */}
      <Sub bg="bg-[var(--br-50)]">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-16">
          <div className="flex flex-col gap-3 lg:flex-1">
            <div className="flex flex-col gap-3 pb-0">
              <p className="text-[14px] leading-5 font-semibold text-[var(--br-600)]">Vodič za iznajmljivače</p>
              <h2 className="text-[30px] leading-[38px] font-semibold text-[#171717] lg:text-[36px] lg:leading-[44px]">Kako legalno registrirati smještajni objekat</h2>
              <p className="text-[16px] leading-6 text-[#525252] lg:text-[18px] lg:leading-7">Jedinstveni postupak sufinanciranja i kategorizacije objekata kroz tri koraka.</p>
            </div>
            <ol className="flex flex-col gap-3">
              {[['Priprema dokumentacije', 'dokaz o vlasništvu, urbanistička saglasnost i upotrebna dozvola za objekat.'], ['Podnošenje zahtjeva', 'obrazac za kategorizaciju predaje se u pisarnici MTTO ili elektronski na portalu.'], ['Očevid i izdavanje rješenja', 'komisija utvrđuje kategoriju; rješenje se upisuje u javni registar.']].map(([t, d], i) => (
                <li key={t} className="flex gap-4 text-[18px] leading-[31px] text-[#404040]"><span className="mt-0.5 flex h-7 min-w-[27px] shrink-0 items-center justify-center rounded-[6px] bg-[var(--br-700)] text-[14px] leading-5 font-semibold text-white">{i + 1}</span><span><b className="font-semibold text-[#171717]">{t}</b> — {d}</span></li>
              ))}
            </ol>
            <span className="pt-3"><Btn a={{ label: 'Propisi o kategorizaciji', href: '/propisi?q=kategorizacij', v: 'secondary' }} /></span>
          </div>
          <div className="lg:w-[400px] lg:shrink-0"><ServiceCard icon={<Route size={22} />} tag="Faza 2" title="Digitalni vodiči i GPX staze" text="Besplatne interaktivne GPX rute (Ćiro staza, Via Dinarica, kanjon Neretve) za planinare i bicikliste." meta="GPX" cta="Otvori kartu" href="/mapa" /></div>
        </div>
      </Sub>

      {/* 11 · Nadležna služba */}
      <Sub gap="gap-6" eyebrow="Nadležna služba · Edina Jogunović" title="Sektor za turizam i ugostiteljstvo" text={<>Prijem stranaka ponedjeljak – petak 08:00 – 16:00, Braće Fejića bb, Mostar. <a href="mailto:turizam@mtto.gov.ba" className="hover:underline">turizam@mtto.gov.ba</a></>} acts={[{ label: 'Pošalji upit sektoru', href: '/kontakt#upit', v: 'primary', arrow: true }, { label: '+387 36 552 498', href: 'tel:+38736552498', v: 'secondary' }]} />
    </>
  );
}
