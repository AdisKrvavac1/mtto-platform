import Link from 'next/link';
import { apiSafe, type Doc, type Facility, type Permit, type PostListItem } from '@/lib/api';
import { daysUntil } from '@/lib/format';
import { BlogCard, BlogTag, PageHero } from '@/components/uui';
import { Arrow, DHead, StatusBanner, cx, dbtn, dwrap } from '@/components/home/D';
import { ArrowUpRight, Building07, FileSearch02, Trash03, Users01 } from '@untitledui/icons';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'E-usluge i registri' };

type Stats = { documents: number; permits: number; facilities: number };
type List = { items: PostListItem[] };
const fmt = (n: number) => n.toLocaleString('bs-BA');
const MUNI = ['Čapljina', 'Čitluk', 'Jablanica', 'Konjic', 'Mostar', 'Neum', 'Prozor-Rama', 'Ravno', 'Stolac'];
const fieldCls = 'h-11 w-full rounded-[6px] border border-[#d4d4d4] bg-white px-3.5 text-[15px] text-[#171717] placeholder:text-[#737373] focus:border-[var(--br-600)] focus:outline-none focus:ring-4 focus:ring-[var(--br-ring)]';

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

  const regs = [
    { icon: FileSearch02, title: 'Registar okolišnih dozvola', text: 'Važeće, obnovljene i istekle dozvole za industrijske pogone, energetske objekte i kamenolome.', meta: `${fmt(stats.permits)} akata`, href: '/registri/okolisne-dozvole' },
    { icon: Trash03, title: 'Upravljanje otpadom', text: 'Registar pravnih osoba ovlaštenih za sakupljanje, skladištenje i obradu neopasnog i opasnog otpada.', meta: 'Faza 2', href: '/registri/upravljanje-otpadom' },
    { icon: Building07, title: 'Kategorizacija objekata', text: 'Hoteli, moteli, pansioni, kampovi i privatni smještaj s dodijeljenom kategorijom.', meta: `${fmt(stats.facilities)} objekata`, href: '/registri/ugostiteljski-objekti' },
    { icon: Users01, title: 'Registar turističkih vodiča', text: 'Certificirani vodiči s verifikacijom jezičnih kompetencija i prijava na stručni ispit.', meta: 'E-prijava · Faza 2', href: '/turisticki-vodici' },
  ];
  const lbl = 'mb-1.5 block text-[13px] font-semibold text-[#404040]';
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'E-usluge i registri', href: '/e-usluge' }, { label: 'Centar e-usluga' }]}
        eyebrow="Regulatorni centar · Hercegovačko-neretvanski kanton"
        title="Digitalni centar e-usluga i javnih registara"
        search={{ action: '/pretraga', placeholder: 'Pretraži registre, obrasce i dozvole' }}
        actions={<Link href="/e-usluge/obrasci">Elektronski zahtjevi</Link>}
        stats={[
          { label: 'Okolišnih dozvola', value: stats.permits },
          { label: 'Ugostiteljskih objekata', value: stats.facilities },
          { label: 'Elektronskih obrazaca', value: forms.length || docs.filter((d) => d.docType === 'OBRAZAC').length },
          { label: 'Javnih poziva', value: openCalls.length },
        ]}
      >
        Jedinstvena službena tačka pristupa bazama podataka, elektronskim obrascima, licencama i javnim uvidima Ministarstva.
      </PageHero>

      {/* Filter registra dozvola (Figma 310:76242) */}
      <section className="-mt-4 bg-white pb-16 md:-mt-6 md:pb-20">
        <div className={dwrap}>
          <form action="/registri/okolisne-dozvole" className="grid gap-4 md:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end">
            <label><span className={lbl}>Pretraga</span><input name="q" placeholder="Naziv, broj akta ili lokacija" className={fieldCls} /></label>
            <label><span className={lbl}>Djelatnost</span><select name="activity" className={fieldCls} defaultValue=""><option value="">Sve djelatnosti</option>{['Industrija', 'Energetika', 'Otpad', 'Turizam', 'Ostalo'].map((a) => <option key={a}>{a}</option>)}</select></label>
            <label><span className={lbl}>Općina</span><select name="municipality" className={fieldCls} defaultValue=""><option value="">Sve općine i gradovi</option>{MUNI.map((m) => <option key={m}>{m}</option>)}</select></label>
            <button className={cx(dbtn.md, dbtn.primary, '!h-11')}>Filtriraj</button>
          </form>
          {towns.length > 0 && <div className="mt-4 flex flex-wrap items-center gap-2"><span className="text-[13px] text-[#737373]">Brzi filter:</span>{towns.map(([t, c]) => <Link key={t} href={`/registri/okolisne-dozvole?municipality=${encodeURIComponent(t)}`} className="hover:opacity-80"><BlogTag tone="outline">{t} ({c})</BlogTag></Link>)}{permits.some((x) => x.isDemo) && <BlogTag tone="warning">Demo podaci</BlogTag>}</div>}
        </div>
      </section>

      {/* Temeljni registri — tamna sekcija kao na naslovnoj */}
      <section className="relative isolate overflow-hidden bg-[var(--br-900)] py-14 md:py-20">
        <div className={dwrap}>
          <DHead dark eyebrow="Službene javne evidencije" title="Temeljni registri kantona" text="Podaci se ažuriraju direktno iz CMS-a Ministarstva." actions={<Link href="/registri" className={cx(dbtn.md, dbtn.gold)}>Svi registri<Arrow /></Link>} />
          <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {regs.map(({ icon: I, ...x }) => (
              <Link key={x.title} href={x.href} className="group flex flex-col gap-4 rounded-[16px] border border-[var(--br-700)] bg-[var(--br-800)] p-6 transition-colors hover:border-[var(--mtto-institution-herzeg-gold)] hover:bg-[var(--br-700)]">
                <span className="flex size-10 items-center justify-center rounded-[8px] bg-[var(--br-700)] text-[var(--mtto-institution-herzeg-gold)]"><I size={20} /></span>
                <span className="text-[18px] leading-7 font-semibold text-white">{x.title}</span>
                <span className="text-[14px] leading-5 text-[var(--br-200)]">{x.text}</span>
                <span className="mt-auto flex items-center justify-between border-t border-[var(--br-700)] pt-4 text-[14px] leading-5"><span className="text-[var(--br-300)]">{x.meta}</span><span className="inline-flex items-center gap-1 font-semibold text-[var(--mtto-institution-herzeg-gold)]">Pretraži<ArrowUpRight size={16} /></span></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Javni uvidi */}
      <section className="bg-[var(--br-25)] py-16 md:py-20">
        <div className={dwrap}>
          <DHead eyebrow="Demokratsko sudjelovanje javnosti" title="Aktivni javni uvidi i rasprave" text="U skladu sa Zakonom o zaštiti okoliša, Ministarstvo osigurava pravo građanima i organizacijama na uvid u studije utjecaja i podnošenje primjedbi." actions={<Link href="/vijesti?category=Za%C5%A1tita%20okoli%C5%A1a" className={cx(dbtn.sm, dbtn.secondary)}>Svi arhivirani uvidi<Arrow /></Link>} />
          {uvidi.length > 0 ? (
            <div className="mt-10 grid gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
              {uvidi.map((p) => {
                const left = daysUntil(p.deadline);
                const open = left === null || left >= 0;
                return <BlogCard key={p.id} p={p} tags={<><BlogTag tone={open ? 'brand' : 'gray'}>{open ? 'Otvoreno za primjedbe' : 'Završeno'}</BlogTag>{p.isDemo && <BlogTag tone="warning">Demo</BlogTag>}</>} />;
              })}
            </div>
          ) : <p className="mt-8 text-[16px] text-[#525252]">Trenutno nema otvorenih javnih uvida.</p>}
        </div>
      </section>

      {/* Status obrade (Faza 2) */}
      <section className="bg-[var(--br-50)] py-16 md:py-20">
        <div className={dwrap}>
          <DHead eyebrow="Faza 2 · e-pisarnica" title="Status obrade okolišnih predmeta u tekućem kvartalu" text="Pregled riješenih i zaprimljenih zahtjeva prikazivat će se automatski iz e-pisarnice." />
          <dl className="mt-8 grid gap-4 sm:grid-cols-3">
            {['Zahtjevi u obradi', 'Izdano novih dozvola', 'Odbijeno ili vraćeno'].map((l) => <div key={l} className="flex flex-col-reverse rounded-[12px] border border-[#e5e5e5] bg-white px-5 py-4"><dt className="text-[13px] text-[#525252]">{l}</dt><dd className="text-[30px] leading-[38px] font-semibold text-[#171717]">—</dd></div>)}
          </dl>
        </div>
      </section>
      <StatusBanner />
    </>
  );
}
