import Link from 'next/link';
import { apiSafe } from '@/lib/api';
import { EMPTY, LEVEL, LS_STATUS, REPORT_STATUS, fireConfidence, fireTime, fmtTime, type RiskSummary, down } from '@/lib/risk';
import { EkoRow, RiverCard, WarnCard } from '@/components/home/EkoCards';
import RiskMap from '@/components/risk/RiskMapLazy';
import { BlogTag, PageHero } from '@/components/uui';
import { Bullets, Note, RegTable, Stats, Sub, SubHead, cx } from '@/components/home/D';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Eko-rizik HNK – požari, poplave i klizišta', description: 'Pregled rizika od požara, poplava i klizišta na području Hercegovačko-neretvanskog kantona: satelitska žarišta, meteo upozorenja, protok Neretve i prijave građana.' };


const WARN_TONE: Record<string, ['yellow' | 'warning' | 'red' | 'success', string]> = { yellow: ['yellow', 'Žuto upozorenje'], orange: ['warning', 'Narandžasto upozorenje'], red: ['red', 'Crveno upozorenje'], green: ['success', 'Bez upozorenja'] };
function Warn({ w }: { w: RiskSummary['warnings']['items'][number] }) {
  const [tone, label] = WARN_TONE[w.color] ?? WARN_TONE.yellow;
  return (
    <article className="flex flex-col gap-2 rounded-[16px] border border-[#e5e5e5] bg-white p-5">
      <span className="self-start"><BlogTag tone={tone}>{label}</BlogTag></span>
      <p className="text-[18px] leading-7 font-semibold text-[#171717]">{w.event}</p>
      <p className="text-[14px] leading-5 font-medium text-[#525252]">Regija {w.region} · {fmtTime(w.onset)} – {fmtTime(w.expires)}</p>
      {(w.description || w.instruction) && <p className="text-[14px] leading-5 text-[#404040]">{[w.description, w.instruction].filter(Boolean).join(' ')}</p>}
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

  const lsTone = (st: string) => (st === 'AKTIVNO' ? 'red' : st === 'SANIRANO' ? 'success' : 'warning') as 'red' | 'success' | 'warning';
  const darkStat = (v: string, l: string, href?: string) => {
    const inner = <><span className="text-[14px] leading-5 font-medium text-[var(--br-200)]">{l}</span><span className="whitespace-nowrap text-[30px] leading-[38px] font-semibold text-white">{v}</span></>;
    const cls = 'flex min-w-0 flex-col-reverse justify-end gap-1 rounded-[16px] bg-[var(--br-800)] px-6 py-5';
    return <li key={l} className="flex">{href ? <a href={href} className={cx(cls, 'w-full hover:bg-[var(--br-700)]')}>{inner}</a> : <div className={cx(cls, 'w-full')}>{inner}</div>}</li>;
  };
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Zaštita okoliša', href: '/zastita-okolisa' }, { label: 'Eko-rizik HNK' }]}
        eyebrow={`${lv.short} · ažurirano ${fmtTime(d.generatedAt)}`}
        title="Eko-rizik HNK"
        search={{ action: '/mapa', placeholder: 'Pretraži lokaciju' }}
        actions={<Link href="/eko-rizik/krizni">Krizni prikaz</Link>}
      >
        Požari, poplave i klizišta na jednom mjestu: satelitska žarišta, upozorenja Federalnog hidrometeorološkog zavoda, prognoza protoka Neretve i prijave građana.
      </PageHero>

      {/* 04 · Karta rizika (Figma 326:91710) */}
      <Sub id="karta" gap="gap-6" eyebrow="Karta rizika" title="Šta se trenutno dešava na terenu" text="Uključite ili isključite slojeve. Satelitska žarišta su toplotne anomalije i ne moraju biti potvrđeni požari.">
        <div className="overflow-hidden rounded-[24px]"><RiskMap data={d} height={520} /></div>
        <Stats items={[
          [down(d.fires) ? '—' : String(fires.length), 'Satelitskih žarišta (72 h)'],
          [down(d.warnings) ? '—' : String(warn.length), 'Meteo upozorenja'],
          [mostar ? `${Math.round(mostar.discharge[mostar.todayIndex] ?? 0)} m³/s` : '—', 'Neretva kod Mostara'],
          [String(d.landslides.length), 'Klizišta u registru'],
        ]} />
      </Sub>

      {/* 05 · Meteo upozorenja */}
      <Sub id="upozorenja" bg="bg-[var(--br-25)]" eyebrow="Meteoalarm · FHMZ BiH" title="Meteorološka upozorenja" text={d.warnings.updatedAt ? `Osvježeno ${fmtTime(d.warnings.updatedAt)}.${d.warnings.error ? ' Izvor trenutno ne odgovara.' : ''}` : undefined}>
        {warn.length === 0 ? <Note>{down(d.warnings) ? 'Upozorenja trenutno nije moguće preuzeti. Provjerite meteoalarm.org.' : 'Za regije Mostar, Livno i Trebinje trenutno nema aktivnih upozorenja.'}</Note> : (
          <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">{warn.slice(0, 9).map((w, i) => <Warn key={i} w={w} />)}</div>
        )}
      </Sub>

      {/* 06 · Protok rijeka */}
      <Sub bg="bg-[var(--br-100)]" eyebrow="Copernicus GloFAS · Open-Meteo" title="Protok Neretve i Bune" text="Vrijednosti su procjena hidrološkog modela GloFAS (rezolucija ~5 km), a ne mjerenja vodomjernih stanica. Službene informacije o vodostajima daju FHMZ i Agencija za vodno područje Jadranskog mora.">
        {d.rivers.items.length === 0 ? <Note>Model protoka trenutno nije dostupan.</Note> : (
          <EkoRow cols={d.rivers.items.length >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}>
            {d.rivers.items.map((r) => <RiverCard key={r.key} river={r} href="#karta" />)}
            {d.rivers.items.length < 4 && <WarnCard risk={d} href="#upozorenja" />}
          </EkoRow>
        )}
        <span className="self-start"><BlogTag tone="cyan">GloFAS · modelska procjena · osvježeno {fmtTime(d.rivers.updatedAt)}</BlogTag></span>
      </Sub>

      {/* 07 · Žarišta i klizišta */}
      <Sub>
        <div className="flex flex-col gap-14">
          <div className="flex flex-col gap-4">
            <SubHead eyebrow="NASA FIRMS · VIIRS 375 m" title="Satelitska žarišta" />
            <RegTable bordered head={['Vrijeme', 'Koordinate', 'Snaga', 'Status']} empty={down(d.fires) ? 'Podaci NASA FIRMS trenutno nisu dostupni.' : 'U posljednja 72 sata sateliti nisu zabilježili toplotne anomalije na području kantona.'}
              rows={fires.slice(0, 8).map((f, i) => ({ key: String(i), title: fireTime(f), meta: `${f.lat.toFixed(3)}° N, ${f.lng.toFixed(3)}° E`, c2: `pouzdanost ${fireConfidence(f.confidence)}`, c3: f.frp != null ? `${f.frp} MW` : '—', status: <BlogTag tone="warning">Žarište</BlogTag> }))} />
          </div>
          <div className="flex flex-col gap-4">
            <SubHead eyebrow="CMS · MTTO" title="Registar klizišta" />
            <RegTable bordered head={['Klizište', 'Općina', 'Rizik', 'Status']} empty="Registar je prazan."
              rows={d.landslides.map((l) => ({ key: l.id, title: l.name, meta: l.isDemo ? 'Demo' : l.source || undefined, c2: l.municipality, c3: `rizik ${l.risk}/3`, status: <BlogTag tone={lsTone(l.status)}>{(LS_STATUS[l.status] ?? LS_STATUS.PRACENJE).label}</BlogTag> }))} />
          </div>
        </div>
      </Sub>

      {/* 08 · Prijave građana */}
      <Sub id="prijave" bg="bg-[var(--br-50)]" eyebrow="Građani kao senzori" title="Potvrđene prijave građana" text="Prijave se prikazuju nakon što ih službenik Ministarstva provjeri, bez ličnih podataka prijavitelja." acts={[{ label: 'Nova prijava', href: '/eko-rizik/prijava', v: 'primary', arrow: true }]}>
        <RegTable bordered head={['Prijava', 'Lokacija · vrijeme', 'Odgovor', 'Status']} empty="Još nema potvrđenih prijava."
          rows={d.reports.slice(0, 9).map((r) => ({ key: r.id, title: `${r.code} · ${r.kindLabel}`, meta: r.description ? r.description.slice(0, 90) : undefined, c2: `${r.municipality}${r.location ? `, ${r.location}` : ''} · ${fmtTime(r.createdAt)}`, c3: r.publicNote || '—', status: <BlogTag tone={r.status === 'RIJESENO' ? 'success' : 'brand'}>{REPORT_STATUS[r.status] ?? r.status}</BlogTag> }))} />
      </Sub>

      {/* 09 · Šta učiniti */}
      <Sub eyebrow="Priprema i postupanje" title="Šta učiniti u slučaju opasnosti">
        <div className="grid gap-10 lg:grid-cols-3 lg:gap-8">
          {[
            ['Požar', ['Odmah pozovite vatrogasce na 123.', 'Ne palite vatru na otvorenom tokom sušnog perioda.', 'Udaljite se niz vjetar i ne vraćajte se po stvari.']],
            ['Poplava i bujica', ['Pratite upozorenja i ne prelazite preko poplavljenih puteva.', 'Isključite struju i plin ako voda ulazi u objekat.', 'Za pomoć pozovite Civilnu zaštitu na 121.']],
            ['Klizište i odron', ['Uočene pukotine u tlu ili na zidovima prijavite općinskoj službi civilne zaštite.', 'Izbjegavajte kosine i puteve ispod njih nakon jakih kiša.', 'Prijavite lokaciju Ministarstvu putem Eko-prijave.']],
          ].map(([t, items]) => <div key={t as string} className="flex flex-col gap-3"><SubHead eyebrow="Postupanje" title={t as string} /><Bullets items={items as string[]} /></div>)}
        </div>
      </Sub>

      {/* 10 · Hitni brojevi */}
      <Sub bg="bg-[var(--br-900)]" dark gap="gap-6" eyebrow="Hitni brojevi" title="Pozovite odmah" text="Izvori: NASA FIRMS (VIIRS), EFFIS – Copernicus EMS, Meteoalarm / FHMZ, Copernicus GloFAS putem Open-Meteo, registar klizišta i prijave građana MTTO. Stranica služi za informisanje i ne zamjenjuje službena upozorenja nadležnih službi.">
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-6">{[['121', 'Civilna zaštita'], ['123', 'Vatrogasci'], ['124', 'Hitna pomoć'], ['122', 'Policija']].map(([n, l]) => darkStat(n, l, `tel:${n}`))}</ul>
      </Sub>
    </>
  );
}
