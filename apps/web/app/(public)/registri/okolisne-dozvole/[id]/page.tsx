import Link from 'next/link';
import { notFound } from 'next/navigation';
import { api, type Permit } from '@/lib/api';
import { PERMIT_STATUS, dateLong, dateShort, daysUntil, fileExt, fileSize } from '@/lib/format';
import MapSection from '@/components/site/MapSection';
import { PageHero, HB1, HB2, Badge, Button, Card, Container, Feature, Section, SectionHeader, TableCard, td, th } from '@/components/uui';
import { AlertTriangle, Building07, Calendar, ClipboardCheck, Download01, File06, Map01, Trash03, Wind01 } from '@untitledui/icons';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try { const p = await api<Permit>(`/permits/${encodeURIComponent(id)}`); return { title: `${p.registerNumber} – ${p.operator}` }; } catch { return { title: 'Okolišna dozvola' }; }
}


export default async function PermitDossier({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let p: Permit;
  try {
    p = await api<Permit>(`/permits/${encodeURIComponent(id)}`);
  } catch (e: any) {
    if (e.status === 404) notFound();
    throw e;
  }
  const st = PERMIT_STATUS[p.status] ?? PERMIT_STATUS.VAZECA;
  const left = daysUntil(p.validUntil)!;
  const m = Math.max(0, Math.round(left / 30.4));
  const docs = p.documents ?? [];
  const fed = p.authority === 'FEDERACIJA';

  const stats: [string, string, string, string?][] = [
    ['Broj rješenja', p.registerNumber, fed ? 'Upravni postupak, Federacija' : 'Upravni postupak MTTO'],
    ['Datum izdavanja', dateLong(p.issuedAt), 'Nakon javnog uvida'],
    ['Rok važenja', dateLong(p.validUntil), left < 0 ? 'Dozvola je istekla' : `Još ${Math.floor(m / 12)} god. ${m % 12} mj.`, left < 60 ? 'text-[#fda29b]' : undefined],
    ['Nadležno tijelo', fed ? 'Federalno ministarstvo' : 'MTTO HNK', fed ? 'Okoliša i turizma' : 'Sektor za zaštitu okoliša'],
  ];

  return (
    <>
      <PageHero
        crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Okolišne dozvole', href: '/registri/okolisne-dozvole' }, { label: p.operator }]}
        eyebrow={`${p.isDemo ? 'Demo · ' : ''}${st.label} do ${dateShort(p.validUntil)}`}
        title={p.operator}
        stats={stats.map(([label, value]) => ({ label, value }))}
        actions={<><Link href="/eko-rizik/prijava" className={HB2}><AlertTriangle size={20} />Prijavi nepravilnost</Link>{docs[0] && <a href={`/api/documents/${docs[0].id}/file`} className={HB1}><Download01 size={20} />Preuzmi rješenje</a>}</>}
      >
        {p.facility}, {p.address ? `${p.address}, ` : ''}{p.municipality}
      </PageHero>

      <Section tone="gray" className="!py-12 md:!py-16">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="flex flex-col gap-8 lg:col-span-7">
            {p.description && <Card className="p-6"><h2 className="text-[18px] font-semibold text-[#171717]">Opis postrojenja</h2><p className="mt-2 text-[16px] leading-6 text-[#525252]">{p.description}</p></Card>}
            <TableCard title="Dokumentacija" badge={<Badge tone="brand">{docs.length}</Badge>}>
              <div id="dokumenti" className="scroll-mt-24">
                {docs.length === 0 && <p className="px-6 py-5 text-[14px] text-[#525252]">Dokumenti za ovu dozvolu još nisu objavljeni.</p>}
                <ul className="divide-y divide-[#e5e5e5]">
                  {docs.map((d) => (
                    <li key={d.id} className="flex items-center gap-3 px-6 py-4">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--br-50)] text-[var(--br-600)]"><File06 size={20} /></span>
                      <span className="min-w-0 flex-1"><b className="block truncate text-[14px] font-medium text-[#171717]">{d.title}</b><span className="text-[14px] text-[#525252]">{fileExt(d.fileName)} · {fileSize(d.size)}</span></span>
                      <Button href={`/api/documents/${d.id}/file`} variant="tertiary" size="sm" icon={Download01} external>Preuzmi</Button>
                    </li>
                  ))}
                </ul>
              </div>
            </TableCard>
          </div>
          <Card className="flex flex-col gap-4 p-5 lg:col-span-5">
            <div className="flex items-center justify-between"><h2 className="flex items-center gap-2 text-[18px] font-semibold text-[#171717]"><Map01 size={20} className="text-[var(--br-600)]" />Lokacija postrojenja</h2><Badge tone="gray">GIS</Badge></div>
            {p.lat != null && p.lng != null ? (
              <>
                <div className="overflow-hidden rounded-[8px]"><MapSection compact title={false} height={280} points={[{ id: p.id, layer: 'DOZVOLA', name: p.operator, description: p.facility, lat: p.lat, lng: p.lng, link: null }]} /></div>
                <p className="text-[14px] text-[#737373]">{p.lat.toFixed(4)}° N, {p.lng.toFixed(4)}° E</p>
              </>
            ) : <p className="text-[14px] text-[#525252]">Lokacija nije unesena.</p>}
            <Button href="/mapa" variant="secondary" icon={Map01} className="w-full">Otvori interaktivnu kartu</Button>
          </Card>
        </div>
      </Section>

      <Section>
        <SectionHeader eyebrow="Faza 2" title="Puni dosje postrojenja">Povezivanjem s monitoringom i Kantonalnom inspekcijom dosje dobija sljedeće sekcije. Primjer ispod pokazuje strukturu, ne stvarne podatke.</SectionHeader>
        <div className="mt-12 grid gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-4">
          <Feature icon={Building07} title="Tehnološki proces">Opis postrojenja, kapaciteti i primijenjene najbolje raspoložive tehnike.</Feature>
          <Feature icon={Wind01} title="Emisije i monitoring">Granične vrijednosti emisija u zrak i vodu, buka i rezultati mjerenja.</Feature>
          <Feature icon={Trash03} title="Otpad i nusproizvodi">Vrste otpada po katalogu, količine i ovlašteni preuzimači.</Feature>
          <Feature icon={ClipboardCheck} title="Inspekcijski nadzor">Kronologija nadzora, zapisnici i naložene mjere.</Feature>
        </div>
        <div className="mt-12">
          <TableCard title="Granične vrijednosti emisija" badge={<Badge tone="warning">Primjer podataka</Badge>} description="Ilustracija prikaza nakon povezivanja s monitoringom.">
            <table className="w-full min-w-[640px]">
              <thead><tr><th className={th}>Parametar</th><th className={th}>Mjerno mjesto</th><th className={th}>Propisana GVE</th><th className={th}>Zadnje mjerenje</th><th className={th}>Status</th></tr></thead>
              <tbody>
                {[['Ukupne čestice', 'Emiter 1', '20,0 mg/Nm³', '4,8 mg/Nm³'], ['NOx', 'Glavni dimnjak', '350,0 mg/Nm³', '142,3 mg/Nm³'], ['pH otpadne vode', 'Ispust K-1', '6,5 – 8,5', '7,4']].map(([a, b, c, d]) => (
                  <tr key={a}><td className={`${td} font-medium text-[#171717]`}>{a}</td><td className={td}>{b}</td><td className={td}>{c}</td><td className={td}>{d}</td><td className={td}><Badge tone="success" dot>U granicama</Badge></td></tr>
                ))}
              </tbody>
            </table>
          </TableCard>
        </div>
        <p className="mt-8 flex items-center gap-2 text-[14px] text-[#737373]"><Calendar size={16} />Javnost ima pravo uvida u podatke o okolišu prema Aarhuškoj konvenciji. Zahtjev za uvid u spis šalje se putem <Link href="/kontakt#upit" className="font-semibold text-[var(--br-700)]">obrasca za upit</Link>.</p>
      </Section>
    </>
  );
}
