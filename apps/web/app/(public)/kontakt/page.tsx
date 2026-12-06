import Link from 'next/link';
import MapSection from '@/components/site/MapSection';
import InquiryForm from '@/components/uui/InquiryForm';
import { BlogTag, PageHero } from '@/components/uui';
import { AlertTriangle, ArrowUpRight, ChevronRight, Clock, ShieldTick, Ticket01 } from '@untitledui/icons';
import { Arrow, DHead, cx, dbtn, dwrap } from '@/components/home/D';
import { DIRECTORY, HQ, MAPS_URL, tel } from '@/lib/contacts';

export const metadata = { title: 'Kontakt i pisarnica', description: 'Adresa, radno vrijeme pisarnice, telefonski imenik odjela i upit Ministarstvu trgovine, turizma i zaštite okoliša HNK.' };

const QUICK = [
  [ShieldTick, 'Zahtjev za okolišnu dozvolu', 'Obrasci i upute za operatere pogona', 'Obrasci', '/propisi?docType=OBRAZAC#tablica'],
  [Ticket01, 'Javni pozivi i natječaji', 'Subvencije za turizam i eko-projekte', 'Javni pozivi', '/javni-pozivi'],
  [AlertTriangle, 'Eko-alarm: prijava onečišćenja', 'Brza prijava incidenta s lokacijom', 'Prijavi incident', '/eko-rizik/prijava'],
] as const;

/** Kontakt i pisarnica (Figma 290:69617). */
export default function KontaktPage() {
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'O Ministarstvu', href: '/o-nama' }, { label: 'Kontakt' }]}
        eyebrow="Sjedište i rad sa strankama" title="Kontakt i pisarnica"
        stats={[
          { label: '88000 Mostar, Bosna i Hercegovina', value: 'Braće Fejića bb' },
          { label: 'Pisarnica, svaki radni dan', value: '08:00–16:00' },
          { label: 'Centrala ministarstva', value: '+387 36 551 823' },
          { label: 'E-pošta', value: 'info@mtto.gov.ba' },
        ]}
      >
        Svi podnesci, žalbe, prijave i zahtjevi za izdavanje dozvola predaju se u pisarnici ministarstva ili elektroničkim putem.
      </PageHero>

      <section id="imenik" className="scroll-mt-24 bg-[var(--br-25)] py-16 md:py-20">
        <div className={dwrap}>
          <DHead eyebrow="Telefonski imenik" title="Odjeli i kontakti" text="Svi podnesci, žalbe, prijave i zahtjevi predaju se u pisarnici ili elektroničkim putem." />
          <div className="mt-8 overflow-hidden rounded-[16px] border border-[#e5e5e5] bg-white">
            <div className="hidden grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,0.8fr)_120px_24px] gap-4 border-b border-[#e5e5e5] px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#737373] md:grid"><span>Odjel</span><span>Kontakt</span><span>Telefon</span><span>Status</span><span /></div>
            <ul className="divide-y divide-[#e5e5e5]">
              {DIRECTORY.map(([l, s, mail, p, urgent]) => (
                <li key={l}>
                  <a href={tel(p)} className={cx('group grid gap-1 px-6 py-4 hover:bg-[var(--br-25)] md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,0.8fr)_120px_24px] md:items-center md:gap-4', urgent && 'bg-[#fef3f2]/50')}>
                    <span><b className={cx('flex items-center gap-1.5 text-[15px] font-semibold', urgent ? 'text-[#b42318]' : 'text-[#171717]')}>{urgent && <AlertTriangle size={16} />}{l}</b>{s && <span className="text-[13px] text-[#525252]">{s}</span>}</span>
                    <span className="text-[14px] text-[#525252]">{mail ?? '—'}</span>
                    <span className="text-[14px] font-semibold tabular-nums text-[var(--br-700)] md:font-normal md:text-[#404040]">{p}</span>
                    <span className="hidden md:block"><BlogTag tone={urgent ? 'warning' : 'brand'}>{urgent ? 'Hitno' : 'Pozovi'}</BlogTag></span>
                    <ChevronRight size={18} className="hidden text-[#a3a3a3] group-hover:text-[var(--br-700)] md:block" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="lokacija" className="scroll-mt-24 bg-white py-16 md:py-20">
        <div className={dwrap}>
          <DHead eyebrow="Lokacija u Mostaru" title="Braće Fejića bb, 88000 Mostar" actions={<a href={MAPS_URL} target="_blank" rel="noopener" className={cx(dbtn.sm, dbtn.secondary)}>Google karta<Arrow /></a>} />
          <div className="mt-8 h-[360px] overflow-hidden rounded-[16px] border border-[#e5e5e5] md:h-[420px]"><MapSection points={[HQ]} compact title={false} fill /></div>
        </div>
      </section>

      <section id="upit" className="scroll-mt-24 bg-[var(--br-50)] py-16 md:py-20">
        <div className={cx(dwrap, 'grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start')}>
          <div className="rounded-[16px] bg-white p-6 md:p-8">
            <p className="text-[13px] font-semibold text-[var(--br-600)]">Građanski servis i transparentnost</p>
            <h2 className="mt-2 text-[28px] leading-9 font-semibold tracking-[-0.02em] text-[#171717] md:text-[32px] md:leading-10">Izravni upit ili zahtjev za pristup informacijama</h2>
            <p className="mt-3 mb-8 text-[16px] leading-6 text-[#525252]">Postavite upit službenicima ili podnesite zahtjev prema Zakonu o slobodi pristupa informacijama u FBiH.</p>
            <InquiryForm />
          </div>
          <ul className="flex flex-col gap-4">
            {QUICK.map(([I, t, s, cta, href]) => (
              <li key={t} className="flex flex-col rounded-[16px] border border-[#e5e5e5] bg-white p-6">
                <span className="flex items-start justify-between"><span className="flex size-10 items-center justify-center rounded-[8px] bg-[var(--br-50)] text-[var(--br-700)]"><I size={20} /></span><BlogTag tone="success">Brza veza</BlogTag></span>
                <h3 className="mt-5 text-[18px] leading-7 font-semibold text-[#171717]">{t}</h3>
                <p className="mt-1 text-[14px] text-[#525252]">{s}</p>
                <span className="mt-5 flex items-center justify-between border-t border-[#e5e5e5] pt-4 text-[13px]"><span className="flex items-center gap-1.5 text-[#525252]"><Clock size={16} />Online</span><Link href={href} className="inline-flex items-center gap-1 font-semibold text-[var(--br-700)]">{cta}<ArrowUpRight size={16} /></Link></span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
