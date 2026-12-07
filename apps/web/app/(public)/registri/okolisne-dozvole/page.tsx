import Link from 'next/link';
import { apiSafe, type Permit } from '@/lib/api';
import { dateShort, daysUntil } from '@/lib/format';
import { BlogTag, PageHero } from '@/components/uui';
import { Btn, Note, RegTable, SelectField, ServiceCard, Stats, Sub, cx, dbtn } from '@/components/home/D';
import { Code02, Database01, File06, Table, XClose } from '@untitledui/icons';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Registar okolišnih dozvola' };

const MUNICIPALITIES = ['Čapljina', 'Čitluk', 'Jablanica', 'Konjic', 'Mostar', 'Neum', 'Prozor-Rama', 'Ravno', 'Stolac'];
const ACTIVITY = ['Industrija', 'Energetika', 'Otpad', 'Turizam', 'Ostalo'];
const STATUS: Record<string, { label: string; tone: string }> = {
  VAZECA: { label: 'Važeća', tone: 'success' },
  U_OBNOVI: { label: 'U obnovi', tone: 'warning' },
  ISTEKLA: { label: 'Istekla', tone: 'error' },
};
const LABELS: Record<string, string> = { q: 'Pojam', municipality: 'Općina', activity: 'Djelatnost', status: 'Status', authority: 'Izdavalac' };
const AUTHORITY: Record<string, string> = { KANTON: 'Ministarstvo HNK', FEDERACIJA: 'Federalno ministarstvo' };

function remaining(validUntil: string) {
  const d = daysUntil(validUntil)!;
  if (d < 0) return { t: 'Istekla', c: 'text-[#d92d20]' };
  if (d < 60) return { t: `Ističe za ${d} dana`, c: 'text-[#d92d20]' };
  const m = Math.round(d / 30.4);
  return { t: m >= 12 ? `Još ${Math.floor(m / 12)} god. ${m % 12} mj.` : `Još ${m} mj.`, c: 'text-[#6b6b6b]' };
}

export default async function PermitsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const qs = new URLSearchParams();
  for (const k of ['q', 'municipality', 'activity', 'status', 'authority']) if (sp[k]) qs.set(k, sp[k]!);
  const [rows0, all] = await Promise.all([apiSafe<Permit[]>(`/permits?${qs}`, []), apiSafe<Permit[]>('/permits', [])]);
  const sort = sp.sort || 'newest';
  const rows = [...rows0].sort((a, b) => sort === 'expiry' ? a.validUntil.localeCompare(b.validUntil) : sort === 'operator' ? a.operator.localeCompare(b.operator, 'bs') : sort === 'municipality' ? a.municipality.localeCompare(b.municipality, 'bs') : b.issuedAt.localeCompare(a.issuedAt));
  const by = (k: string) => all.filter((p) => p.activity === k).length;
  const pills = Object.keys(LABELS).filter((k) => sp[k]);
  const without = (k: string) => { const p = new URLSearchParams(qs); p.delete(k); return `/registri/okolisne-dozvole?${p}#rezultati`; };

  const tone = (st: string) => (st === 'U_OBNOVI' ? 'warning' : st === 'ISTEKLA' ? 'red' : 'success') as 'warning' | 'red' | 'success';
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Svi registri', href: '/registri' }, { label: 'Okolišne dozvole' }]}
        eyebrow="Javni registar"
        title="Registar okolišnih dozvola"
        search={{ action: '/registri/okolisne-dozvole#rezultati', placeholder: 'Broj rješenja, operater ili postrojenje' }}
        actions={<Link href="/mapa">Prikaži na karti</Link>}
      >
        Dozvole izdane prema Zakonu o zaštiti okoliša HNK, s rokom važenja, operaterom i lokacijom postrojenja.
      </PageHero>

      {/* 04 · Pregled i filteri (Figma 314:81954) */}
      <Sub gap="gap-6">
        <Stats items={[[all.length, 'Ukupno dozvola'], [by('Industrija'), 'Industrija'], [by('Energetika'), 'Energetika'], [by('Otpad'), 'Otpad']]} />
        {all.some((p) => p.isDemo) && <Note>Zapisi označeni kao Demo su primjeri za prezentaciju. Stvarne dozvole unosi Sektor za zaštitu okoliša kroz CMS.</Note>}
        <form action="/registri/okolisne-dozvole#rezultati" className="flex flex-col gap-3 lg:flex-row lg:items-end lg:gap-4">
          {sp.q && <input type="hidden" name="q" value={sp.q} />}
          <SelectField label="Općina" name="municipality" value={sp.municipality} all="Sve općine" options={MUNICIPALITIES.map((m) => [m, m])} />
          <SelectField label="Djelatnost" name="activity" value={sp.activity} all="Sve djelatnosti" options={ACTIVITY.map((m) => [m, m])} />
          <SelectField label="Status" name="status" value={sp.status} all="Svi statusi" options={[['VAZECA', 'Važeće'], ['U_OBNOVI', 'U obnovi'], ['ISTEKLA', 'Istekle']]} />
          <SelectField label="Izdavalac" name="authority" value={sp.authority} all="Svi" options={[['KANTON', 'Ministarstvo HNK'], ['FEDERACIJA', 'Federalno ministarstvo']]} />
          <SelectField label="Sortiranje" name="sort" value={sort === 'newest' ? '' : sort} all="Najnovije rješenje" options={[['expiry', 'Rok važenja'], ['operator', 'Operater (A–Ž)'], ['municipality', 'Općina']]} />
          <button className={cx(dbtn.md, dbtn.primary, 'h-12 shrink-0 max-lg:h-[52px] max-lg:text-[16px]')}>Primijeni filtere</button>
        </form>
        {pills.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {pills.map((k) => <Link key={k} href={without(k)} className="inline-flex items-center gap-1 rounded-[6px] border border-[#d4d4d4] bg-white py-1 pl-2.5 pr-1.5 text-[14px] font-medium text-[#404040] hover:border-[var(--br-700)]" title="Ukloni filter">{LABELS[k]}: {k === 'status' ? STATUS[sp[k]!]?.label : k === 'authority' ? AUTHORITY[sp[k]!] : sp[k]}<XClose size={14} className="text-[#a3a3a3]" /></Link>)}
            <Link href="/registri/okolisne-dozvole#rezultati" className="text-[14px] font-semibold text-[var(--br-700)] hover:underline">Očisti filtere</Link>
          </div>
        )}
      </Sub>

      {/* 05 · Tabela (tamna) */}
      <Sub id="rezultati" bg="bg-[var(--br-900)]" dark gap="gap-6" eyebrow={`${rows.length} od ${all.length}`} title="Izdane okolišne dozvole">
        <RegTable head={['Operater i postrojenje', 'Lokacija · djelatnost', 'Rok važenja', 'Status']} empty="Nema dozvola za odabrane kriterije."
          rows={rows.map((p) => { const st = STATUS[p.status] ?? STATUS.VAZECA; const r = remaining(p.validUntil); return {
            key: p.id, href: `/registri/okolisne-dozvole/${p.id}`, title: p.operator,
            meta: [p.registerNumber, dateShort(p.issuedAt), p.facility, p.authority === 'FEDERACIJA' ? 'izdalo Federalno ministarstvo' : ''].filter(Boolean).join(' · '),
            c2: `${p.municipality} · ${p.activity}`, c3: <span>{dateShort(p.validUntil)}{/ističe|Istekla/i.test(r.t) && <span className="text-[#b42318]"> · {r.t.toLowerCase()}</span>}</span>,
            status: <BlogTag tone={tone(p.status)}>{st.label}</BlogTag>,
          }; })} />
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {all.some((p) => p.isDemo) ? <span className="self-start"><BlogTag tone="gold">Demo podaci</BlogTag></span> : <span />}
          <div className="flex gap-3"><Btn a={{ label: 'Izvoz CSV', href: '/registri/okolisne-dozvole/izvoz?format=csv', v: 'gold', arrow: true }} /><Btn a={{ label: 'Prikaži na karti', href: '/mapa', v: 'outlineDark' }} /></div>
        </div>
      </Sub>

      {/* 06 · Otvoreni podaci */}
      <Sub bg="bg-[var(--br-25)]" eyebrow="Otvoreni podaci" title="Preuzmite registar" text="Podaci iz registra dostupni su za istraživače, novinare i programske integracije.">
        <div className="grid gap-4 lg:grid-cols-4 lg:gap-6">
          <ServiceCard icon={<Table size={22} />} tag="Otvoreni podaci" title="CSV za Excel" text="UTF-8, razdvojeno tačka-zarezom, otvara se direktno u Excelu." meta="Format: CSV" cta="Preuzmi CSV" href="/registri/okolisne-dozvole/izvoz?format=csv" />
          <ServiceCard icon={<Code02 size={22} />} tag="Otvoreni podaci" title="JSON" text="Strojno čitljiv izvoz cijelog registra za integracije." meta="Format: JSON" cta="Otvori JSON" href="/registri/okolisne-dozvole/izvoz?format=json" />
          <ServiceCard icon={<Database01 size={22} />} tag="Uskoro" tagTone="gray" title="WFS / WMS sloj" text="OGC geoprostorni servis za GIS alate." meta="Faza 2" />
          <ServiceCard icon={<File06 size={22} />} tag="Online" title="Uvid u spis" text="Zahtjev po Zakonu o slobodi pristupa informacijama." meta="Rok: 15 dana" cta="Pošalji zahtjev" href="/kontakt#upit" />
        </div>
      </Sub>
    </>
  );
}
