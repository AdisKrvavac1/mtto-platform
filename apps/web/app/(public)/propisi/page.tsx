import Link from 'next/link';
import { apiSafe, type Doc } from '@/lib/api';
import { DOC_TYPE, dateShort, fileExt, fileSize } from '@/lib/format';
import { BlogTag, PageHero } from '@/components/uui';
import { ArrowUpRight, Building07, Check, Clock, Download01, Eye, File06, InfoCircle, Mail01 } from '@untitledui/icons';
import { Arrow, DHead, StatusBanner, cx, dbtn, dwrap } from '@/components/home/D';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Propisi, zakoni i obrasci' };

const TABS = [
  { key: 'ZAKON', label: 'Zakoni i uredbe' },
  { key: 'PRAVILNIK', label: 'Pravilnici' },
  { key: 'OBRAZAC', label: 'Obrasci zahtjeva' },
  { key: 'ODLUKA', label: 'Odluke i rješenja' },
  { key: 'IZVJESTAJ', label: 'Strategije i planovi' },
];

/** Red dokumenta (Figma 298:73390): ikona, oznaka vrste, meta, naslov, veličina, Pregled i Preuzmi. */
function DocRow({ d, meta, card }: { d: Doc; meta: string; card?: boolean }) {
  const f = `/api/documents/${d.id}/file`;
  return (
    <li className={cx('flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:gap-4 md:px-5', card ? 'rounded-[12px] bg-white' : 'border-b border-[#e5e5e5]')}>
      <span className="hidden size-10 shrink-0 items-center justify-center rounded-[8px] bg-[var(--br-50)] text-[var(--br-700)] sm:flex"><File06 size={20} /></span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2 text-[12px] text-[#737373]"><BlogTag tone="brand">{DOC_TYPE[d.docType] ?? d.docType}</BlogTag>{meta}{d.isDemo && ' · Demo'}</span>
        <span className="mt-1.5 block text-[15px] leading-[22px] font-semibold text-[#171717]">{d.title}</span>
      </span>
      <span className="flex shrink-0 items-center gap-3">
        <span className="text-[12px] text-[#737373]">{fileExt(d.fileName).toUpperCase()} · {fileSize(d.size)}</span>
        <a href={f} target="_blank" rel="noopener" className={cx(dbtn.sm, dbtn.secondary, '!h-8 !px-3 !text-[13px]')}><Eye size={16} />Pregled</a>
        <a href={f} download className={cx(dbtn.sm, dbtn.secondary, '!h-8 !px-3 !text-[13px]')}><Download01 size={16} />Preuzmi</a>
      </span>
    </li>
  );
}

export default async function PropisiPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const tab = sp.docType || 'ZAKON';
  const qs = new URLSearchParams({ docType: tab });
  if (sp.q) qs.set('q', sp.q);
  const [rows, all] = await Promise.all([apiSafe<Doc[]>(`/documents?${qs}`, []), apiSafe<Doc[]>('/documents', [])]);
  const forms = all.filter((d) => d.docType === 'OBRAZAC').slice(0, 5);
  const count = (t: string) => all.filter((d) => d.docType === t).length;
  const tabs = TABS.filter((t) => count(t.key) > 0 || t.key === tab);
  const label = TABS.find((t) => t.key === tab)?.label ?? 'Dokumenti';

  return (
    <>
      <PageHero
        crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Propisi i obrasci', href: '/propisi' }, { label: 'Svi propisi' }]}
        eyebrow="Normativni okvir i e-uprava"
        title="Službeni propisi, zakoni i obrasci zahtjeva"
        search={{ action: '/propisi', placeholder: 'Pretraži propise i obrasce', hidden: { docType: tab } }}
        actions={<Link href="#obrasci">Najtraženiji obrasci</Link>}
        stats={[
          { label: 'Zakona i uredbi', value: count('ZAKON') },
          { label: 'Obrazaca', value: count('OBRAZAC') },
          { label: 'Pravilnika i akata', value: count('PRAVILNIK') + count('ODLUKA') },
          { label: 'Pisarnica Mostar', value: '08–16 h' },
        ]}
      >
        Važeći kantonalni zakoni, podzakonski akti, pravilnici, odluke Vlade i službeni obrasci za građane i privredne subjekte, spremni za preuzimanje.
      </PageHero>

      {/* NAJČEŠĆI OBRASCI */}
      <section id="obrasci" className="scroll-mt-24 bg-[var(--br-25)] py-16 md:py-20">
        <div className={dwrap}>
          <DHead eyebrow="Hitni i najčešći postupci" title="Najčešće traženi obrasci" text="Standardizirani obrasci usklađeni s upravnim postupkom. Popunite ih na računaru ili ručno i predajte na protokol." actions={<Link href="/propisi?docType=OBRAZAC#tablica" className={cx(dbtn.sm, dbtn.secondary)}>Kompletna pravna baza<Arrow /></Link>} />
          {forms.length > 0 ? (
            <ul className="mt-10 flex flex-col gap-3">{forms.map((d, i) => <DocRow key={d.id} d={d} card meta={`Obrazac ${String(i + 1).padStart(2, '0')} · ${d.sector}`} />)}</ul>
          ) : <p className="mt-8 text-[16px] text-[#525252]">Obrasci još nisu objavljeni.</p>}
          <p className="mt-5 flex items-center gap-3 rounded-[10px] border border-[var(--br-100)] bg-white px-4 py-3.5 text-[14px] text-[var(--br-800)]"><InfoCircle size={20} className="shrink-0 text-[var(--br-700)]" /><span>Trebate obrazac ili taksu koja nije navedena? Pogledajte <Link href="#tablica" className="font-semibold underline underline-offset-2">cijelu pravnu bazu</Link> ili kontaktirajte pisarnicu.</span></p>
        </div>
      </section>

      {/* PROPISI PO CJELINAMA */}
      <section id="tablica" className="scroll-mt-24 bg-white py-16 md:py-20">
        <div className={dwrap}>
          <DHead eyebrow="Registar važećih akata HNK" title="Službeni propisi po pravnim cjelinama" text={`${label} · ${rows.length} ${rows.length === 1 ? 'dokument' : 'dokumenata'}${sp.q ? ` za „${sp.q}”` : ''}.${rows.some((d) => d.isDemo) ? ' Demo zapisi za prezentaciju; stvarni propisi se unose prilikom migracije sadržaja.' : ''}`} />
          <nav aria-label="Vrsta akta" className="mt-8 flex gap-2 overflow-x-auto [scrollbar-width:none]">
            {tabs.map((t) => {
              const on = tab === t.key;
              return <Link key={t.key} href={`/propisi?docType=${t.key}#tablica`} scroll={false} aria-current={on ? 'page' : undefined} className={cx('inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[6px] px-3.5 text-[14px] font-semibold', on ? 'bg-[var(--br-700)] text-white' : 'border border-[#d4d4d4] bg-white text-[#404040] hover:border-[var(--br-700)] hover:text-[var(--br-700)]')}>{on && <Check size={16} className="text-[var(--mtto-institution-herzeg-gold)]" />}{t.label}<span className={cx('rounded-[4px] px-1.5 text-[12px] leading-[18px]', on ? 'bg-white/15' : 'bg-[#f5f5f5] text-[#525252]')}>{count(t.key)}</span></Link>;
            })}
          </nav>
          <ul className="mt-6 border-t border-[#e5e5e5]">
            {rows.map((d) => <DocRow key={d.id} d={d} meta={[d.number, dateShort(d.issuedAt), d.sector].filter(Boolean).join(' · ')} />)}
            {rows.length === 0 && <li className="py-12 text-center text-[15px] text-[#525252]">Nema dokumenata u ovoj kategoriji{sp.q ? ` za „${sp.q}”` : ''}.</li>}
          </ul>
        </div>
      </section>

      {/* KAKO PODNIJETI ZAHTJEV */}
      <section className="bg-[var(--br-50)] py-16 md:py-20">
        <div className={dwrap}>
          <DHead eyebrow="Standardizacija predaje" title="Kako ispravno podnijeti zahtjev Ministarstvu?" text="Građani i privredni subjekti zahtjev mogu podnijeti na dva ravnopravna načina, prema Zakonu o upravnom postupku." />
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {([[Mail01, 'Online', '1. Putem e-pisarnice', 'Ispunjeni obrazac s kvalificiranim e-potpisom šalje se na e-protokol.', 'Faza 2', 'Elektronski zahtjevi', '/e-usluge/obrasci'], [Building07, 'Pisarnica', '2. Fizički na protokolu', 'Original s prilozima predaje se u pisarnici u Mostaru, radnim danom.', 'Prijemni štambilj odmah', 'Lokacija pisarnice', '/o-nama#kontakt']] as const).map(([I, tag, t, x, foot, cta, href]) => (
              <div key={t} className="flex flex-col rounded-[16px] border border-[#e5e5e5] bg-white p-6">
                <span className="flex items-start justify-between"><span className="flex size-10 items-center justify-center rounded-[8px] bg-[var(--br-50)] text-[var(--br-700)]"><I size={20} /></span><BlogTag tone="success">{tag}</BlogTag></span>
                <h3 className="mt-5 text-[18px] leading-7 font-semibold text-[#171717]">{t}</h3>
                <p className="mt-1 text-[14px] leading-5 text-[#525252]">{x}</p>
                <span className="mt-5 flex items-center justify-between border-t border-[#e5e5e5] pt-4 text-[13px]"><span className="flex items-center gap-1.5 text-[#525252]"><Clock size={16} />{foot}</span><Link href={href} className="inline-flex items-center gap-1 font-semibold text-[var(--br-700)]">{cta}<ArrowUpRight size={16} /></Link></span>
              </div>
            ))}
          </div>
          <p className="mt-5 flex items-center gap-3 rounded-[10px] border border-[var(--br-100)] bg-white px-4 py-3.5 text-[14px] text-[var(--br-800)]"><InfoCircle size={20} className="shrink-0 text-[var(--br-700)]" />Upravna pristojba (taksa): iznos takse i račun za uplatu navedeni su u obrascu i pravilniku za svaki postupak. U slučaju nedoumice nazovite pisarnicu.</p>
        </div>
      </section>

      {/* PISARNICA */}
      <section className="bg-[var(--br-700)] py-16 text-white md:py-20">
        <div className={dwrap}>
          <DHead dark eyebrow="Izravan kontakt s referentima" title="Centralna pisarnica i služba za odnose sa strankama" text="Ukoliko imate dilemu oko dokumentacije za izdavanje dozvola ili želite provjeriti status predmeta, javite se pisarnici." />
          <dl className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {([['Braće Fejića bb', '88000 Mostar · adresa pisarnice', null], ['08:00–16:00', 'Ponedjeljak – petak', null], ['+387 36 551 823', 'Telefonski protokol', 'tel:+38736551823'], ['info@mtto.gov.ba', 'E-pošta', 'mailto:info@mtto.gov.ba']] as const).map(([v, l, h]) => (
              <div key={l} className="flex flex-col-reverse gap-1"><dt className="text-[13px] text-[var(--br-200)]">{l}</dt><dd className="text-[22px] leading-8 font-semibold md:text-[24px]">{h ? <a href={h} className="hover:text-[var(--mtto-institution-herzeg-gold)]">{v}</a> : v}</dd></div>
            ))}
          </dl>
        </div>
      </section>
      <StatusBanner />
    </>
  );
}
