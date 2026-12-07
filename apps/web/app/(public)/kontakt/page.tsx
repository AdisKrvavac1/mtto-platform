import MapSection from '@/components/site/MapSection';
import InquiryForm from '@/components/uui/InquiryForm';
import { BlogTag, PageHero } from '@/components/uui';
import { AlertTriangle, ChevronRight, ShieldTick, Ticket01 } from '@untitledui/icons';
import { ServiceCard, Sub } from '@/components/home/D';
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

      {/* 05 · Telefonski imenik (Figma 336:103568) */}
      <Sub id="imenik" bg="bg-[var(--br-25)]" eyebrow="Telefonski imenik" title="Odjeli i kontakti" text="Svi podnesci, žalbe, prijave i zahtjevi predaju se u pisarnici ili elektroničkim putem." gap="gap-6">
        <div className="overflow-hidden rounded-[20px] border border-[#d4d4d4] bg-white px-4 lg:px-0">
          <div className="hidden grid-cols-[594px_minmax(0,1fr)_minmax(0,0.8fr)_120px_20px] gap-6 border-b border-[#d4d4d4] bg-[var(--br-25)] px-6 py-3 text-[11px] leading-[14px] font-semibold uppercase tracking-[0.06em] text-[#6b6b6b] lg:grid"><span>Odjel</span><span>Kontakt</span><span>Telefon</span><span>Status</span><span /></div>
          <ul>
            {DIRECTORY.map(([l, s, mail, p, urgent]) => (
              <li key={l} className="border-b border-[#d4d4d4] last:border-0">
                <a href={tel(p)} className="group flex flex-col gap-1.5 py-4 lg:grid lg:grid-cols-[594px_minmax(0,1fr)_minmax(0,0.8fr)_120px_20px] lg:items-center lg:gap-6 lg:px-6 lg:hover:bg-[var(--br-25)]">
                  <span className="lg:hidden"><BlogTag tone={urgent ? 'warning' : 'brand'}>{urgent ? 'Hitno' : 'Pozovi'}</BlogTag></span>
                  <span className="flex flex-col gap-0.5"><b className="text-[16px] leading-6 font-semibold text-[#171717]">{l}</b>{s && <span className="text-[14px] leading-5 text-[#525252]">{s}</span>}</span>
                  <span className="flex gap-3 text-[14px] leading-5 text-[#404040] lg:contents"><span>{mail ?? '—'}</span><span>{p}</span></span>
                  <span className="hidden lg:block"><BlogTag tone={urgent ? 'warning' : 'brand'}>{urgent ? 'Hitno' : 'Pozovi'}</BlogTag></span>
                  <ChevronRight size={20} className="hidden text-[#a3a3a3] group-hover:text-[var(--br-700)] lg:block" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </Sub>

      {/* 06 · Lokacija */}
      <Sub id="lokacija" eyebrow="Lokacija u Mostaru" title="Braće Fejića bb, 88000 Mostar" acts={[{ label: 'Google karta', href: MAPS_URL, v: 'secondary', arrow: true, external: true }]} gap="gap-6">
        <div className="h-[300px] overflow-hidden rounded-[24px] bg-[var(--br-50)] lg:h-[440px]"><MapSection points={[HQ]} compact bare fill title={false} /></div>
        <span className="self-start"><BlogTag tone="outline">© OpenStreetMap</BlogTag></span>
      </Sub>

      {/* 07 · Upit i pristup informacijama */}
      <Sub id="upit" bg="bg-[var(--br-50)]">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-12">
          <div className="flex flex-1 flex-col gap-4 rounded-[20px] bg-white p-5 lg:p-8">
            <div className="flex flex-col gap-3">
              <p className="text-[14px] leading-5 font-semibold text-[var(--br-600)]">Građanski servis i transparentnost</p>
              <h2 className="text-[30px] leading-[38px] font-semibold text-[#171717] lg:text-[36px] lg:leading-[44px]">Izravni upit ili zahtjev za pristup informacijama</h2>
              <p className="text-[16px] leading-6 text-[#525252] lg:text-[18px] lg:leading-7">Postavite upit službenicima ili podnesite zahtjev prema Zakonu o slobodi pristupa informacijama u FBiH.</p>
            </div>
            <InquiryForm />
          </div>
          <div className="flex flex-col gap-4 lg:w-[400px] lg:shrink-0">
            {QUICK.map(([I, t, x, cta, href]) => <ServiceCard key={t} icon={<I size={22} />} tag="Brza veza" title={t} text={x} meta="Online" cta={cta} href={href} />)}
          </div>
        </div>
      </Sub>
    </>
  );
}
