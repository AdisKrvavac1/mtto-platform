import Link from 'next/link';
import { apiSafe, type Doc, type Facility, type Permit, type PostListItem } from '@/lib/api';
import { dateShort, daysUntil } from '@/lib/format';
import { BlogTag, PageHero } from '@/components/uui';
import { NewsCard, Note, RegCard, Stats, StatusBanner, Sub, cx, dbtn, fieldCls, labelCls } from '@/components/home/D';
import { Database01 } from '@untitledui/icons';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'E-usluge i registri' };

type Stats = { documents: number; permits: number; facilities: number };
type List = { items: PostListItem[] };
const fmt = (n: number) => n.toLocaleString('bs-BA');
const MUNI = ['Čapljina', 'Čitluk', 'Jablanica', 'Konjic', 'Mostar', 'Neum', 'Prozor-Rama', 'Ravno', 'Stolac'];

function countBy<T>(rows: T[], key: (r: T) => string) {
  const m = new Map<string, number>();
  rows.forEach((r) => { const k = key(r); if (k) m.set(k, (m.get(k) || 0) + 1); });
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

export default async function EUslugePage() {
  const [stats, permits, facilities, docs, env, calls] = await Promise.all([
    apiSafe<Stats>('/stats', { documents: 0, permits: 0, facilities: 0 }),
    apiSafe<Permit[]>('/permits', []),
    apiSafe<Facility[]>('/facilities', []),
    apiSafe<Doc[]>('/documents', []),
    apiSafe<List>(`/posts?category=${encodeURIComponent('Zaštita okoliša')}&limit=3`, { items: [] }),
    apiSafe<List>('/posts?type=JAVNI_POZIV&limit=4', { items: [] }),
  ]);
  const towns = countBy(permits, (p) => p.municipality).slice(0, 4);
  const forms = docs.filter((d) => d.docType === 'OBRAZAC').slice(0, 5);
  const openCalls = calls.items.filter((c) => !c.deadline || new Date(c.deadline) > new Date());
  const uvidi = [...env.items, ...calls.items.filter((c) => !env.items.some((e) => e.id === c.id))].slice(0, 3);

  return (
    <>
      <PageHero
        crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'E-usluge i registri', href: '/e-usluge' }, { label: 'Centar e-usluga' }]}
        eyebrow="Regulatorni centar · Hercegovačko-neretvanski kanton"
        title="Digitalni centar e-usluga i javnih registara"
        search={{ action: '/pretraga', placeholder: 'Pretraži registre, obrasce i dozvole' }}
        actions={<Link href="/e-usluge/obrasci">Elektronski zahtjevi</Link>}
      >
        Jedinstvena službena tačka pristupa bazama podataka, elektronskim obrascima, licencama i javnim uvidima Ministarstva.
      </PageHero>

      {/* 04 · Pregled i pretraga (Figma 310:76495) */}
      <Sub gap="gap-6 lg:gap-10">
        <Stats items={[[stats.permits, 'Okolišnih dozvola'], [stats.facilities, 'Ugostiteljskih objekata'], [docs.filter((d) => d.docType === 'OBRAZAC').length, 'Elektronskih obrazaca'], [openCalls.length, 'Javnih poziva']]} />
        <form action="/registri/okolisne-dozvole" className="grid gap-3 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end lg:gap-4">
          <label className="flex flex-col gap-1.5"><span className={labelCls}>Pretraga</span><input name="q" placeholder="Naziv, broj akta ili lokacija" className={fieldCls} /></label>
          <label className="flex flex-col gap-1.5"><span className={labelCls}>Djelatnost</span><select name="activity" className={fieldCls} defaultValue=""><option value="">Sve djelatnosti</option>{['Industrija', 'Energetika', 'Otpad', 'Turizam', 'Ostalo'].map((x) => <option key={x}>{x}</option>)}</select></label>
          <label className="flex flex-col gap-1.5"><span className={labelCls}>Općina</span><select name="municipality" className={fieldCls} defaultValue=""><option value="">Sve općine i gradovi</option>{MUNI.map((m) => <option key={m}>{m}</option>)}</select></label>
          <button className={cx(dbtn.md, dbtn.primary, 'max-lg:h-[52px] max-lg:text-[16px]')}>Filtriraj</button>
        </form>
        {permits.some((x) => x.isDemo) && <span className="self-start"><BlogTag tone="gray">Demo podaci</BlogTag></span>}
      </Sub>

      {/* 05 · Temeljni registri kantona */}
      <Sub bg="bg-[var(--br-900)]" dark eyebrow="Službene javne evidencije" title="Temeljni registri kantona" text="Podaci se ažuriraju direktno iz CMS-a Ministarstva.">
        <div className="grid gap-4 lg:grid-cols-4 lg:gap-6">
          <RegCard icon={<Database01 size={22} />} title="Registar okolišnih dozvola" text="Važeće, obnovljene i istekle dozvole za industrijske pogone, energetske objekte i kamenolome." meta={`${fmt(stats.permits)} akata`} href="/registri/okolisne-dozvole" />
          <RegCard icon={<Database01 size={22} />} title="Upravljanje otpadom" text="Registar pravnih osoba ovlaštenih za sakupljanje, skladištenje i obradu neopasnog i opasnog otpada." meta="Faza 2" href="/registri/upravljanje-otpadom" />
          <RegCard icon={<Database01 size={22} />} title="Kategorizacija objekata" text="Hoteli, moteli, pansioni, kampovi i privatni smještaj s dodijeljenom kategorijom." meta={`${fmt(stats.facilities)} objekata`} href="/registri/ugostiteljski-objekti" />
          <RegCard icon={<Database01 size={22} />} title="Registar turističkih vodiča" text="Certificirani vodiči s verifikacijom jezičnih kompetencija i prijava na stručni ispit." meta="E-prijava · Faza 2" href="/turisticki-vodici" />
        </div>
      </Sub>

      {/* 06 · Aktivni javni uvidi */}
      <Sub bg="bg-[var(--br-25)]" eyebrow="Demokratsko sudjelovanje javnosti" title="Aktivni javni uvidi i rasprave" text="U skladu sa Zakonom o zaštiti okoliša, Ministarstvo osigurava pravo građanima i organizacijama na uvid u studije utjecaja i podnošenje primjedbi." acts={[{ label: 'Svi arhivirani uvidi', href: '/vijesti?category=Za%C5%A1tita%20okoli%C5%A1a', v: 'secondary', arrow: true }]}>
        {uvidi.length > 0 ? (
          <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
            {uvidi.map((p) => { const left = daysUntil(p.deadline); const open = left === null || left >= 0; return <NewsCard key={p.id} href={`/vijesti/${p.slug}`} img={p.coverImage} tag={<BlogTag tone="brand">{open ? 'Otvoreno za primjedbe' : 'Završeno'}</BlogTag>} date={`${dateShort(p.publishedAt)}${p.isDemo ? ' · Demo' : ''}`} title={p.title} text={p.excerpt} />; })}
          </div>
        ) : <Note>Trenutno nema otvorenih javnih uvida.</Note>}
      </Sub>

      {/* 07 · Status obrade predmeta */}
      <Sub bg="bg-[var(--br-50)]" eyebrow="Faza 2 · e-pisarnica" title="Status obrade okolišnih predmeta u tekućem kvartalu" text="Pregled riješenih i zaprimljenih zahtjeva prikazivat će se automatski iz e-pisarnice.">
        <Stats cols="max-lg:!grid-cols-1 lg:grid-cols-3" items={[['—', 'Zahtjevi u obradi'], ['—', 'Izdano novih dozvola'], ['—', 'Odbijeno ili vraćeno']]} />
      </Sub>
      <StatusBanner />
    </>
  );
}
