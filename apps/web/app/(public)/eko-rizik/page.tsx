import Link from 'next/link';
import type { ReactNode } from 'react';
import { apiSafe } from '@/lib/api';
import { EMPTY, LEVEL, LS_STATUS, REPORT_STATUS, WARN_COLOR, fireConfidence, fireTime, fmtTime, type RiskSummary, down } from '@/lib/risk';
import RiverChart from '@/components/risk/RiverChart';
import RiverFlow from '@/components/risk/RiverFlow';
import RiskMap from '@/components/risk/RiskMapLazy';
import { PageHero, HB1, HB2, Badge, Button, Card, Container, FeaturedIcon, Section, SectionHeader } from '@/components/uui';
import { Activity, AlertTriangle, CheckCircle, CloudOff, ThermometerWarm, MarkerPin04, LayersThree01, Phone01, RefreshCw01, Waves } from '@untitledui/icons';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Eko-rizik HNK – požari, poplave i klizišta', description: 'Pregled rizika od požara, poplava i klizišta na području Hercegovačko-neretvanskog kantona: satelitska žarišta, meteo upozorenja, protok Neretve i prijave građana.' };


const SourceNote = ({ err, at, src, stale }: { err: string | null; at: string; src: string; stale?: boolean }) => (
  <p className="flex items-center gap-1.5 text-[14px] leading-5 text-[#737373]">
    {err || stale ? <CloudOff size={16} className={err ? 'text-[#d92d20]' : 'text-[#dc6803]'} /> : <RefreshCw01 size={16} className="text-[#079455]" />}
    {err && stale ? `${src}: izvor trenutno ne odgovara${at ? `, zadnji podaci ${fmtTime(at)}` : ''}` : err ? `${src} · podaci od ${fmtTime(at)}, osvježavanje u toku` : stale ? `${src} · podaci od ${fmtTime(at)} (zastarjeli)` : `${src} · osvježeno ${fmtTime(at)}`}
  </p>
);

function Warn({ w }: { w: RiskSummary['warnings']['items'][number] }) {
  return (
    <article className="relative overflow-hidden rounded-[12px] bg-white p-4 pl-5 ring-1 ring-inset ring-[#e5e5e5] shadow-[0_1px_2px_rgba(10,13,18,0.05)]">
      <span aria-hidden className="absolute inset-y-0 left-0 w-1" style={{ background: WARN_COLOR[w.color] ?? '#fadc12' }} />
      <p className="text-[16px] leading-6 font-semibold text-[#171717]">{w.event}</p>
      <p className="mt-0.5 text-[14px] leading-5 text-[#737373]">Regija {w.region} · {fmtTime(w.onset)} – {fmtTime(w.expires)}</p>
      {w.description && <p className="mt-2 text-[14px] leading-5 text-[#525252]">{w.description}</p>}
      {w.instruction && <p className="mt-1 text-[14px] leading-5 text-[var(--br-700)]">{w.instruction}</p>}
    </article>
  );
}


export default async function EkoRizikPage() {
  const d = await apiSafe<RiskSummary>('/risk/summary', EMPTY);
  const lvKey = (d.level in LEVEL ? d.level : 1) as 1 | 2 | 3;
  const lv = LEVEL[lvKey];
  const mostar = d.rivers.items.find((r) => r.key === 'mostar') ?? d.rivers.items[0];
  const warn = d.warnings.items;
  const fires = d.fires.items;

  return (
    <>
      <PageHero
        crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Eko-rizik HNK' }]}
        eyebrow={`${lv.short} · ažurirano ${fmtTime(d.generatedAt)}`}
        title="Eko-rizik HNK"
        stats={[
          { label: 'Satelitska žarišta (72 h)', value: down(d.fires) ? '—' : String(fires.length) },
          { label: 'Meteo upozorenja', value: down(d.warnings) ? '—' : String(warn.length) },
          { label: 'Neretva kod Mostara', value: mostar ? `${Math.round(mostar.discharge[mostar.todayIndex] ?? 0)} m³/s` : '—' },
          { label: 'Klizišta u registru', value: String(d.landslides.length) },
        ]}
        actions={<><Link href="/eko-rizik/krizni" className={HB2}><Activity size={20} />Krizni prikaz</Link><Link href="/eko-rizik/prijava" className={HB1}><MarkerPin04 size={20} />Prijavi incident</Link></>}
      >
        Požari, poplave i klizišta na jednom mjestu: satelitska žarišta, upozorenja Federalnog hidrometeorološkog zavoda, prognoza protoka Neretve i prijave građana.
      </PageHero>

      {/* Karta */}
      <Section>
        <SectionHeader eyebrow="Karta rizika" title="Šta se trenutno dešava na terenu">Uključite ili isključite slojeve iznad karte. Satelitska žarišta su toplotne anomalije i ne moraju biti potvrđeni požari.</SectionHeader>
        <div className="mt-10"><RiskMap data={d} /></div>
      </Section>

      {/* Upozorenja + rijeke */}
      <Section tone="gray">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-5">
            <SectionHeader eyebrow="Meteoalarm · FHMZ BiH" title="Meteorološka upozorenja" />
            <div className="mt-8 flex flex-col gap-3">
              {warn.length === 0 && (
                <Card className="flex items-center gap-3 p-4">
                  {down(d.warnings) ? <CloudOff size={20} className="text-[#a3a3a3]" /> : <CheckCircle size={20} className="text-[#079455]" />}
                  <p className="text-[14px] text-[#525252]">{down(d.warnings) ? 'Upozorenja trenutno nije moguće preuzeti. Provjerite meteoalarm.org.' : 'Za regije Mostar, Livno i Trebinje trenutno nema aktivnih upozorenja.'}</p>
                </Card>
              )}
              {warn.slice(0, 5).map((w, i) => <Warn key={i} w={w} />)}
              {warn.length > 5 && (
                <details>
                  <summary className="cursor-pointer py-1.5 text-[14px] font-semibold text-[var(--br-700)]">Prikaži još {warn.length - 5} upozorenja</summary>
                  <div className="flex flex-col gap-3 pt-2">{warn.slice(5).map((w, i) => <Warn key={i} w={w} />)}</div>
                </details>
              )}
              <SourceNote err={d.warnings.error} stale={d.warnings.stale} at={d.warnings.updatedAt} src="Meteoalarm" />
            </div>
          </div>
          <div className="lg:col-span-7">
            <SectionHeader eyebrow="Copernicus GloFAS · Open-Meteo" title="Protok Neretve i Bune" />
            <div className="mt-8 grid gap-4 md:grid-cols-2">
              {d.rivers.items.map((r) => <RiverFlow key={r.key} r={r} dark={false} />)}
              {d.rivers.items.length === 0 && <p className="text-[14px] text-[#525252]">Model protoka trenutno nije dostupan.</p>}
            </div>
            <p className="mt-4 text-[14px] leading-5 text-[#737373]">Vrijednosti su procjena hidrološkog modela GloFAS (rezolucija ~5 km), a ne mjerenja vodomjernih stanica. Status se računa u odnosu na protok iz zadnjih 60 dana. Službene informacije o vodostajima daju FHMZ i Agencija za vodno područje Jadranskog mora.</p>
            <div className="mt-2"><SourceNote err={d.rivers.error} stale={d.rivers.stale} at={d.rivers.updatedAt} src="GloFAS" /></div>
          </div>
        </div>
      </Section>

      {/* Žarišta + klizišta */}
      <Section>
        <div className="grid gap-6 lg:grid-cols-2">
          <ListCard icon={ThermometerWarm} title="Satelitska žarišta" meta="VIIRS 375 m" footer={<SourceNote err={d.fires.error} stale={d.fires.stale} at={d.fires.updatedAt} src="NASA FIRMS" />}>
            {fires.length === 0 ? (
              <p className="px-6 py-5 text-[14px] text-[#525252]">{down(d.fires) ? 'Podaci NASA FIRMS trenutno nisu dostupni.' : 'U posljednja 72 sata sateliti nisu zabilježili toplotne anomalije na području kantona.'}</p>
            ) : (
              <ul className="divide-y divide-[#e5e5e5]">
                {fires.slice(0, 8).map((f, i) => (
                  <li key={i} className="flex items-center justify-between gap-3 px-6 py-3 text-[14px]">
                    <span><b className="block font-medium text-[#171717]">{fireTime(f)}</b><span className="text-[#737373]">{f.lat.toFixed(3)}° N, {f.lng.toFixed(3)}° E</span></span>
                    <span className="text-right text-[#525252]">pouzdanost {fireConfidence(f.confidence)}{f.frp != null && <><br />{f.frp} MW</>}</span>
                  </li>
                ))}
              </ul>
            )}
          </ListCard>
          <ListCard icon={LayersThree01} title="Registar klizišta" meta="CMS · MTTO">
            {d.landslides.length === 0 && <p className="px-6 py-5 text-[14px] text-[#525252]">Registar je prazan.</p>}
            <ul className="divide-y divide-[#e5e5e5]">
              {d.landslides.map((l) => {
                const st = LS_STATUS[l.status] ?? LS_STATUS.PRACENJE;
                const tone = l.status === 'AKTIVNO' ? 'error' : l.status === 'SANIRANO' ? 'success' : 'warning';
                return (
                  <li key={l.id} className="flex items-start justify-between gap-3 px-6 py-3">
                    <span className="min-w-0"><b className="block text-[14px] font-medium text-[#171717]">{l.name}{l.isDemo && <Badge tone="warning" className="ml-2">Demo</Badge>}</b><span className="text-[14px] text-[#737373]">{l.municipality} · rizik {l.risk}/3</span></span>
                    <Badge tone={tone} dot>{st.label}</Badge>
                  </li>
                );
              })}
            </ul>
          </ListCard>
        </div>
      </Section>

      {/* Prijave građana */}
      <Section id="prijave" tone="gray">
        <SectionHeader eyebrow="Građani kao senzori" title="Potvrđene prijave građana" actions={<Button href="/eko-rizik/prijava" size="lg" icon={MarkerPin04}>Nova prijava</Button>}>Prijave se prikazuju nakon što ih službenik Ministarstva provjeri, bez ličnih podataka prijavitelja.</SectionHeader>
        {d.reports.length > 0 && (
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {d.reports.slice(0, 9).map((r) => (
              <Card key={r.id} className="flex flex-col overflow-hidden p-5">
                {r.photos?.[0] && <img src={r.photos[0]} alt={`Fotografija uz prijavu ${r.code}`} loading="lazy" className="-mx-5 -mt-5 mb-4 aspect-[16/9] w-[calc(100%+40px)] max-w-none object-cover" />}
                <div className="flex items-center justify-between gap-2"><span className="text-[12px] font-medium text-[#737373]">{r.code}</span><Badge tone="brand">{REPORT_STATUS[r.status] ?? r.status}</Badge></div>
                <p className="mt-3 text-[16px] leading-6 font-semibold text-[#171717]">{r.kindLabel}</p>
                <p className="text-[14px] text-[#737373]">{r.municipality}{r.location ? ` · ${r.location}` : ''} · {fmtTime(r.createdAt)}</p>
                <p className="mt-2 text-[14px] leading-5 text-[#525252] line-clamp-3">{r.description}</p>
                {r.publicNote && <p className="mt-3 rounded-[8px] bg-[var(--br-50)] px-3 py-2 text-[14px] leading-5 text-[var(--br-800)] ring-1 ring-inset ring-[var(--br-100)]"><b className="font-semibold">Ministarstvo: </b>{r.publicNote}</p>}
              </Card>
            ))}
          </div>
        )}
      </Section>

      {/* Šta raditi */}
      <Section>
        <SectionHeader eyebrow="Priprema i postupanje" title="Šta učiniti u slučaju opasnosti" align="center" />
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {[
            { icon: ThermometerWarm, tone: 'error' as const, t: 'Požar', items: ['Odmah pozovite vatrogasce na 123.', 'Ne palite vatru na otvorenom tokom sušnog perioda.', 'Udaljite se niz vjetar i ne vraćajte se po stvari.'] },
            { icon: Waves, tone: 'brand' as const, t: 'Poplava i bujica', items: ['Pratite upozorenja i ne prelazite preko poplavljenih puteva.', 'Isključite struju i plin ako voda ulazi u objekat.', 'Za pomoć pozovite Civilnu zaštitu na 121.'] },
            { icon: LayersThree01, tone: 'warning' as const, t: 'Klizište i odron', items: ['Uočene pukotine u tlu ili na zidovima prijavite općinskoj službi civilne zaštite.', 'Izbjegavajte kosine i puteve ispod njih nakon jakih kiša.', 'Prijavite lokaciju Ministarstvu putem Eko-prijave.'] },
          ].map((b) => (
            <Card key={b.t} className="p-6 md:p-8">
              <FeaturedIcon icon={b.icon} tone={b.tone} />
              <h3 className="mt-5 text-[20px] leading-[30px] font-semibold text-[#171717]">{b.t}</h3>
              <ul className="mt-4 flex flex-col gap-3">{b.items.map((it) => <li key={it} className="flex gap-3 text-[16px] leading-6 text-[#525252]"><CheckCircle size={20} className="mt-0.5 shrink-0 text-[var(--br-600)]" />{it}</li>)}</ul>
            </Card>
          ))}
        </div>
        <div className="mt-8 flex flex-col gap-4 rounded-[16px] bg-[#fafafa] p-6 ring-1 ring-inset ring-[#e5e5e5] md:flex-row md:items-center md:justify-between md:p-8">
          <p className="flex items-center gap-3 text-[18px] font-semibold text-[#171717]"><Phone01 size={24} className="text-[var(--br-600)]" />Hitni brojevi</p>
          <div className="flex flex-wrap gap-3">
            {[['121', 'Civilna zaštita'], ['123', 'Vatrogasci'], ['124', 'Hitna pomoć'], ['122', 'Policija']].map(([n, l]) => (
              <a key={n} href={`tel:${n}`} className="flex items-baseline gap-2 rounded-[8px] bg-white px-4 py-2.5 ring-1 ring-inset ring-[#d4d4d4] shadow-[0_1px_2px_rgba(10,13,18,0.05)] hover:bg-[#fafafa]"><span className="text-[20px] font-semibold text-[#171717]">{n}</span><span className="text-[14px] text-[#525252]">{l}</span></a>
            ))}
          </div>
        </div>
        <p className="mt-8 max-w-[900px] text-[14px] leading-5 text-[#737373]">Izvori: NASA FIRMS (VIIRS), EFFIS – Copernicus Emergency Management Service, Meteoalarm / Federalni hidrometeorološki zavod, Copernicus GloFAS putem Open-Meteo, registar klizišta i prijave građana MTTO. Stranica služi za informisanje i ne zamjenjuje službena upozorenja nadležnih službi.</p>
      </Section>
    </>
  );
}

function ListCard({ icon: I, title, meta, children, footer }: { icon: any; title: string; meta: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <Card className="flex flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-[#e5e5e5] px-6 py-5"><h2 className="flex items-center gap-2 text-[18px] leading-7 font-semibold text-[#171717]"><I size={20} className="text-[var(--br-600)]" />{title}</h2><Badge tone="gray">{meta}</Badge></div>
      <div className="flex-1">{children}</div>
      {footer && <div className="border-t border-[#e5e5e5] px-6 py-3">{footer}</div>}
    </Card>
  );
}
