/* Footer po Figmi „MTTO dizajn sistem“ (Početna 2026-11): traka za obavijesti, logo i opis, pet kolona linkova, autorska prava i mreže. */
import Link from 'next/link';
import { Phone01 } from '@untitledui/icons';
import { translator, type Lang } from '@/lib/i18n';

const COLS: { title: string; links: [string, string][] }[] = [
  { title: 'Resori', links: [['Unutarnja trgovina', '/trgovina'], ['Turizam i baština', '/turizam-i-bastina'], ['Zaštita okoliša', '/zastita-okolisa'], ['Inspekcija', '/inspekcija'], ['O Ministarstvu', '/o-nama']] },
  { title: 'E-usluge', links: [['Životne situacije', '/zivotne-situacije'], ['Elektronski zahtjevi', '/e-usluge/obrasci'], ['Status predmeta', '/e-usluge/status'], ['Javni pozivi', '/javni-pozivi'], ['Propisi i obrasci', '/propisi']] },
  { title: 'Registri', links: [['Svi registri', '/registri'], ['Okolišne dozvole', '/registri/okolisne-dozvole'], ['Ugostiteljski objekti', '/registri/ugostiteljski-objekti'], ['Turistički vodiči', '/turisticki-vodici'], ['GIS karta', '/mapa']] },
  { title: 'Okoliš uživo', links: [['Eko-rizik HNK', '/eko-rizik'], ['Kvalitet zraka', '/zastita-okolisa/kvalitet-zraka'], ['Prijava incidenta', '/eko-rizik/prijava'], ['Krizni prikaz', '/eko-rizik/krizni'], ['Neradni dani', '/trgovina/neradni-dani']] },
  { title: 'Informacije', links: [['Vijesti', '/vijesti'], ['Transparentnost', '/transparentnost'], ['Pristup informacijama', '/o-nama#upit'], ['Kontakt', '/o-nama#kontakt'], ['Prijava za službenike', '/admin/prijava']] },
];

/** Službeni profili Ministarstva. Adrese provjeriti s Ministarstvom; ikona se prikazuje tek kad je adresa upisana. */
const SOCIAL: { label: string; url: string; d: string }[] = [
  { label: 'Facebook', url: '', d: 'M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12Z' },
  { label: 'Instagram', url: '', d: 'M12 2.2c3.2 0 3.6 0 4.8.1 3.3.1 4.8 1.7 4.9 4.9.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 3.2-1.7 4.8-4.9 4.9-1.3.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-3.3-.1-4.8-1.7-4.9-4.9C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8C2.4 3.9 3.9 2.4 7.2 2.3c1.2-.1 1.6-.1 4.8-.1Zm0 4.8a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0 8.2a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4Zm5.2-9.6a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Z' },
];

const field = 'h-11 w-full rounded-[8px] border border-[#d4d4d4] bg-white px-[14px] text-[16px] leading-6 text-[#171717] placeholder:text-[#737373] shadow-[0_1px_2px_rgba(10,13,18,0.05)] disabled:cursor-not-allowed';
const btnPrimary = 'inline-flex h-11 shrink-0 items-center justify-center rounded-[8px] border-2 border-white/10 bg-[var(--br-600)] px-4 text-[16px] font-semibold text-white shadow-[0_1px_2px_rgba(10,13,18,0.05),inset_0_-2px_0_rgba(10,13,18,0.05),inset_0_0_0_1px_rgba(10,13,18,0.18)] disabled:cursor-not-allowed disabled:opacity-60';

export default function SiteFooter({ lang = 'bs' }: { lang?: Lang }) {
  const tr = translator(lang);
  const social = SOCIAL.filter((s) => s.url);
  return (
    <footer className="bg-white">
      {/* Obavijesti: samo izgled dok ne napravimo F4-11 */}
      <div className="bg-[#fafafa] py-12">
        <div className="mx-auto flex max-w-[1344px] flex-col gap-5 px-4 md:px-8 lg:flex-row lg:items-start lg:justify-between lg:gap-8">
          <div className="max-w-[768px] lg:px-8">
            <h2 className="flex flex-wrap items-center gap-3 text-[24px] leading-8 font-semibold text-[#171717] md:text-[30px] md:leading-[38px]">{tr('Novosti Ministarstva na e-mail')}<span className="rounded-full bg-[#fafafa] px-2.5 py-0.5 text-[14px] leading-5 font-medium text-[#404040] ring-1 ring-inset ring-[#e5e5e5]">{tr('Uskoro')}</span></h2>
            <p className="mt-4 text-[16px] leading-6 text-[#525252] md:text-[20px] md:leading-[30px]">{tr('Vijesti, javni pozivi i upozorenja direktno u vaš sandučić.')}</p>
          </div>
          <form className="flex w-full flex-col gap-4 sm:flex-row lg:w-[400px] lg:pr-8 xl:pr-0" aria-describedby="obavijesti-uskoro">
            <label className="sr-only" htmlFor="obavijesti-email">{tr('E-mail adresa')}</label>
            <input id="obavijesti-email" type="email" disabled placeholder={tr('Vaša e-mail adresa')} className={`${field} sm:w-[260px]`} />
            <button type="submit" disabled className={btnPrimary}>{tr('Pretplati se')}</button>
            <span id="obavijesti-uskoro" className="sr-only">{tr('Prijava na obavijesti još nije dostupna.')}</span>
          </form>
        </div>
      </div>

      <div className="pb-12 pt-16">
        <div className="mx-auto max-w-[1344px] px-4 md:px-8">
          <div className="flex flex-col gap-12 lg:flex-row lg:gap-16 lg:px-8 xl:px-8">
            <div className="flex max-w-[320px] flex-col gap-6">
              <img src="/mtto-logo.svg" alt={tr('Ministarstvo trgovine, turizma i zaštite okoliša HNK')} className="h-12 w-auto self-start" />
              <p className="text-[14px] leading-5 text-[#525252] md:text-[16px] md:leading-6">{tr('Službeni portal Ministarstva nadležnog za unutarnju trgovinu, razvoj održivog turizma i očuvanje prirodne baštine sliva Neretve i jadranskog primorja.')}</p>
              <a href="tel:+38736551823" className="inline-flex items-center gap-3 self-start rounded-full bg-white py-1.5 pl-1.5 pr-3 text-[14px] leading-5 font-semibold text-[#171717] shadow-[0_1px_2px_rgba(10,13,18,0.05)] ring-1 ring-black/10 transition-colors hover:bg-[#fafafa]">
                <span className="flex size-6 items-center justify-center rounded-full bg-[var(--br-50)] text-[var(--br-600)]"><Phone01 size={14} /></span>{tr('Info-desk')} +387 36 551 823
              </a>
            </div>
            <nav aria-label={tr('Linkovi u podnožju')} className="grid flex-1 grid-cols-2 gap-x-8 gap-y-10 min-[380px]:grid-cols-3 lg:grid-cols-5">
              {COLS.map((c) => (
                <div key={c.title} className="flex flex-col gap-4">
                  <h3 className="text-[14px] leading-5 font-semibold text-[#737373]">{tr(c.title)}</h3>
                  <ul className="flex flex-col gap-3">{c.links.map(([l, h]) => <li key={l}><Link href={h} className="text-[14px] leading-5 font-semibold text-[#525252] transition-colors hover:text-[#171717]">{tr(l)}</Link></li>)}</ul>
                </div>
              ))}
            </nav>
          </div>
          <div className="mt-16 flex flex-col gap-8 border-t border-[#e5e5e5] pt-8 md:flex-row md:items-center md:justify-between lg:mx-8">
            <p className="text-[14px] leading-5 text-[#737373]">© {new Date().getFullYear()} {tr('Ministarstvo trgovine, turizma i zaštite okoliša HNK')}. {tr('Sva prava zadržana.')}</p>
            {social.length > 0 && (
              <ul className="flex items-center gap-4">
                {social.map((s) => <li key={s.label}><a href={s.url} target="_blank" rel="noopener" aria-label={s.label} className="text-[#a3a3a3] transition-colors hover:text-[#525252]"><svg viewBox="0 0 24 24" className="size-5 fill-current" aria-hidden><path d={s.d} /></svg></a></li>)}
              </ul>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
