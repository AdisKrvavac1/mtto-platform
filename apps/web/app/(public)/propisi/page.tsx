import Link from 'next/link';
import { apiSafe, type Doc } from '@/lib/api';
import { DOC_TYPE, dateShort } from '@/lib/format';
import { BlogTag, PageHero } from '@/components/uui';
import { Building07, Check, Mail01 } from '@untitledui/icons';
import DocRow from '@/components/home/DocRow';
import { Note, ServiceCard, StatusBanner, Sub, cx } from '@/components/home/D';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Propisi, zakoni i obrasci' };

const TABS = [
  { key: 'ZAKON', label: 'Zakoni i uredbe' },
  { key: 'PRAVILNIK', label: 'Pravilnici' },
  { key: 'OBRAZAC', label: 'Obrasci zahtjeva' },
  { key: 'ODLUKA', label: 'Odluke i rješenja' },
  { key: 'IZVJESTAJ', label: 'Strategije i planovi' },
];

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

      {/* 05 · Najtraženiji obrasci (Figma 335:103768) */}
      <Sub id="obrasci" bg="bg-[var(--br-25)]" eyebrow="Hitni i najčešći postupci" title="Najčešće traženi obrasci" text="Standardizirani obrasci usklađeni s upravnim postupkom. Popunite ih na računaru ili ručno i predajte na protokol." acts={[{ label: 'Kompletna pravna baza', href: '/propisi?docType=OBRAZAC#tablica', v: 'secondary', arrow: true }]}>
        {forms.length > 0 ? forms.map((d, i) => <ul key={d.id}><DocRow id={d.id} title={d.title} fileName={d.fileName} size={d.size} tag={DOC_TYPE[d.docType] ?? d.docType} card meta={`Obrazac ${String(i + 1).padStart(2, '0')} · ${d.sector}${d.isDemo ? ' · Demo' : ''}`} /></ul>) : <p className="text-[16px] text-[#525252]">Obrasci još nisu objavljeni.</p>}
        <Note>Trebate obrazac ili taksu koja nije navedena? Pogledajte <Link href="#tablica" className="font-semibold underline underline-offset-2">cijelu pravnu bazu</Link> ili kontaktirajte pisarnicu.</Note>
      </Sub>

      {/* 06 · Službeni propisi */}
      <Sub id="tablica" eyebrow="Registar važećih akata HNK" title="Službeni propisi po pravnim cjelinama" text={`${label} · ${rows.length} ${rows.length === 1 ? 'dokument' : rows.length < 5 && rows.length > 1 ? 'dokumenta' : 'dokumenata'}${sp.q ? ` za „${sp.q}”` : ''}.${rows.some((d) => d.isDemo) ? ' Demo zapisi za prezentaciju; stvarni propisi se unose prilikom migracije sadržaja.' : ''}`}>
        <nav aria-label="Vrsta akta" className="-mx-3 flex gap-2 overflow-x-auto px-3 [scrollbar-width:none] lg:mx-0 lg:px-0">
          {tabs.map((t) => {
            const on = tab === t.key;
            return <Link key={t.key} href={`/propisi?docType=${t.key}#tablica`} scroll={false} aria-current={on ? 'page' : undefined} className={cx('inline-flex h-10 shrink-0 items-center gap-2 rounded-[6px] border py-[9px] pl-3.5 pr-3 text-[14px] leading-5 font-semibold', on ? 'border-[var(--br-700)] bg-[var(--br-700)] text-white' : 'border-[#d4d4d4] bg-white text-[#404040] hover:border-[var(--br-700)] hover:text-[var(--br-700)]')}>{on && <Check size={16} className="text-[var(--mtto-institution-herzeg-gold)]" />}{t.label}<span className={cx('rounded-[4px] px-1.5 py-px text-[12px] leading-[18px] font-semibold', on ? 'bg-[var(--br-600)] text-[var(--br-100)]' : 'bg-[#f5f5f5] text-[#525252]')}>{count(t.key)}</span></Link>;
          })}
        </nav>
        {rows.map((d) => <ul key={d.id}><DocRow id={d.id} title={d.title} fileName={d.fileName} size={d.size} tag={DOC_TYPE[d.docType] ?? d.docType} meta={[d.number, dateShort(d.issuedAt), d.sector, d.isDemo && 'Demo'].filter(Boolean).join(' · ')} /></ul>)}
        {rows.length === 0 && <p className="text-[15px] text-[#525252]">Nema dokumenata u ovoj kategoriji{sp.q ? ` za „${sp.q}”` : ''}.</p>}
      </Sub>

      {/* 07 · Kako podnijeti zahtjev */}
      <Sub bg="bg-[var(--br-50)]" eyebrow="Standardizacija predaje" title="Kako ispravno podnijeti zahtjev Ministarstvu?" text="Građani i privredni subjekti zahtjev mogu podnijeti na dva ravnopravna načina, prema Zakonu o upravnom postupku.">
        <div className="grid gap-6 lg:grid-cols-2">
          {([[Mail01, 'Online', '1. Putem e-pisarnice', 'Ispunjeni obrazac s kvalificiranim e-potpisom šalje se na e-protokol.', 'Faza 2', 'Elektronski zahtjevi', '/e-usluge/obrasci'], [Building07, 'Pisarnica', '2. Fizički na protokolu', 'Original s prilozima predaje se u pisarnici u Mostaru, radnim danom.', 'Prijemni štambilj odmah', 'Lokacija pisarnice', '/kontakt#lokacija']] as const).map(([I, tag, t, x, foot, cta, href]) => <ServiceCard key={t} icon={<I size={22} />} tag={tag} title={t} text={x} meta={foot} cta={cta} href={href} />)}
        </div>
        <Note>Upravna pristojba (taksa): iznos takse i račun za uplatu navedeni su u obrascu i pravilniku za svaki postupak. U slučaju nedoumice nazovite pisarnicu.</Note>
      </Sub>

      {/* 08 · Centralna pisarnica */}
      <Sub bg="bg-[var(--br-800)]" dark eyebrow="Izravan kontakt s referentima" title="Centralna pisarnica i služba za odnose sa strankama" text="Ukoliko imate dilemu oko dokumentacije za izdavanje dozvola ili želite provjeriti status predmeta, javite se pisarnici.">
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-6">
          {([['Braće Fejića bb', '88000 Mostar · adresa pisarnice', null], ['08:00–16:00', 'Ponedjeljak – petak', null], ['+387 36 551 823', 'Telefonski protokol', 'tel:+38736551823'], ['info@mtto.gov.ba', 'E-pošta', 'mailto:info@mtto.gov.ba']] as const).map(([v, l, h]) => (
            <div key={l} className="flex flex-col-reverse justify-end gap-1 rounded-[16px] px-6 py-5"><dt className="text-[14px] leading-5 font-medium text-[var(--br-200)]">{l}</dt><dd className="break-words text-[30px] leading-[38px] font-semibold text-white lg:whitespace-nowrap">{h ? <a href={h} className="hover:text-[var(--mtto-institution-herzeg-gold)]">{v}</a> : v}</dd></div>
          ))}
        </dl>
      </Sub>
      <StatusBanner />
    </>
  );
}
