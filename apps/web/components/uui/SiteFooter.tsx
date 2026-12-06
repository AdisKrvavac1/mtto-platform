/* Footer po Figmi „Novi dizajn MTTO — finalni“ (12 · Footer, 276:66410): navy 900, e-bilten, logo, pet kolona sa žutim naslovima, autorska prava i mreže. */
import Link from 'next/link';
import { translator, type Lang } from '@/lib/i18n';
import { DEFAULT_FOOTER, SOCIAL, type FooterBlock } from '@/lib/siteBlocks';



/** ?v= mijenja adresu nakon ispravke okvira štita (12/2026), da preglednici ne prikažu staru keširanu verziju. */
const WHITE_LOGO = '/mtto-logo-bijeli.svg?v=2';

export default function SiteFooter({ lang = 'bs', footer = DEFAULT_FOOTER, logo, orgName }: { lang?: Lang; footer?: FooterBlock; logo?: string; orgName?: string }) {
  const tr = translator(lang);
  const f = footer;
  const social = f.social.filter((s) => s.url && SOCIAL[s.network]);
  const tel = `tel:${f.phone.replace(/[^+\d]/g, '')}`;
  const lang0 = lang;
  // MTTO (bez orgName) i zadani logo: uvijek bijela verzija znaka (Figma D / Logo, Boja=Bijela); ostale institucije: njihov logo, posvijetljen
  const white = !orgName || !logo || logo === '/mtto-logo.svg';
  return (
    <footer className="bg-[var(--br-900)] text-white">
      {/* 12 · Footer (Figma 276:66410 desktop, 276:66784 mobilni) */}
      <div className="mx-auto flex max-w-[1440px] flex-col gap-9 px-3 pb-8 pt-12 lg:gap-14 lg:px-20 lg:pb-10 lg:pt-20">
        {f.showNewsletter && (
          <div id="e-bilten" className="flex scroll-mt-24 flex-col gap-3 border-b border-[var(--br-700)] pb-8 lg:flex-row lg:items-center lg:justify-between lg:gap-8 lg:pb-14">
            <div className="flex flex-col gap-3 lg:gap-2">
              <h2 className="text-[24px] leading-8 font-semibold text-white">{tr(f.newsletterTitle)}</h2>
              <p className="text-[16px] leading-6 text-[var(--br-200)]">{tr(f.newsletterText)}</p>
            </div>
            <form action="/obavijesti" method="get" className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <label className="sr-only" htmlFor="obavijesti-email">{tr('E-mail adresa')}</label>
              <input id="obavijesti-email" name="email" type="email" required autoComplete="email" placeholder={tr('Vaša e-mail adresa')} className="h-[50px] w-full rounded-[6px] border border-[var(--br-600)] bg-[var(--br-800)] px-4 text-[16px] leading-6 text-white placeholder:text-[var(--br-300)] focus:border-[var(--mtto-institution-herzeg-gold)] focus:outline-none lg:w-[280px]" />
              <button type="submit" className="inline-flex h-[52px] shrink-0 items-center justify-center gap-2 rounded-[6px] bg-[var(--mtto-institution-herzeg-gold)] px-[22px] text-[16px] leading-6 font-semibold text-[var(--br-900)] hover:brightness-95 lg:h-10 lg:px-4 lg:text-[14px] lg:leading-5">{tr('Prijavi se')}<svg viewBox="0 0 24 24" className="size-5 lg:size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M5 12h14m-6-6 6 6-6 6" /></svg></button>
            </form>
          </div>
        )}
        <div className="flex flex-col gap-9 lg:flex-row lg:gap-6">
          <div className="flex flex-col gap-9 lg:w-[329px] lg:shrink-0 lg:gap-5">
            {orgName && !logo ? <span className="text-[18px] leading-7 font-semibold text-white">{orgName}</span> : <img src={white ? WHITE_LOGO : logo} alt={orgName ?? tr('Ministarstvo trgovine, turizma i zaštite okoliša HNK')} className={`h-12 w-auto max-w-full self-start object-contain object-left lg:h-[42px]${white ? '' : ' brightness-0 invert'}`} />}
            <p className="text-[14px] leading-5 text-[var(--br-200)]">{tr(f.about)}</p>
            {f.phone && <a href={tel} className="self-start whitespace-pre text-[14px] leading-5 text-[var(--br-200)] hover:text-white">{tr(f.phoneLabel)}  {f.phone}</a>}
          </div>
          <nav aria-label={tr('Linkovi u podnožju')} className="grid grid-cols-2 gap-x-5 gap-y-7 lg:flex lg:flex-1 lg:gap-6 [&>*]:lg:min-w-0 [&>*]:lg:flex-1">
            {f.columns.map((c) => (
              <div key={c.title} className="flex flex-col gap-2.5 lg:gap-3">
                <h3 className="text-[14px] leading-5 font-semibold tracking-[0.04em] text-[var(--mtto-institution-herzeg-gold)]">{tr(c.title)}</h3>
                <ul className="flex flex-col gap-2.5 lg:gap-3">{c.links.map((l) => <li key={l.label + l.href}><Link href={l.href} className="whitespace-nowrap text-[16px] leading-6 font-medium lg:text-[14px] lg:leading-5 text-white transition-colors hover:text-[var(--mtto-institution-herzeg-gold)]">{tr(l.label)}</Link></li>)}</ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-[var(--br-700)] pt-5 lg:flex-row lg:items-center lg:justify-between lg:pt-6">
          <p className="text-[12px] leading-[18px] text-[var(--br-300)] lg:text-[14px] lg:leading-5">© {new Date().getFullYear()} {tr(f.copyright)}</p>
          <p className="text-[14px] leading-5 font-medium text-[var(--br-200)]">
            <Link href="/zastita-podataka" className="hover:text-white">{tr('Zaštita podataka')}</Link><span aria-hidden>  ·  </span><Link href="/otvoreni-podaci" className="hover:text-white">{tr('Otvoreni podaci')}</Link><span aria-hidden>  ·  </span><Link href="/obavijesti" className="hover:text-white">{tr('Obavijesti i RSS')}</Link><span aria-hidden>  ·  </span><span translate="no"><a href="/" className={lang0 === 'bs' ? 'text-white' : 'hover:text-white'}>BS</a> / <a href="/hr" className={lang0 === 'hr' ? 'text-white' : 'hover:text-white'}>HR</a> / <a href="/en" className={lang0 === 'en' ? 'text-white' : 'hover:text-white'}>EN</a></span>
          </p>
          {social.length > 0 && <ul className="order-first flex items-center gap-4 lg:order-none">{social.map((x) => <li key={x.network}><a href={x.url} target="_blank" rel="noopener" aria-label={SOCIAL[x.network].label} className="text-[var(--br-300)] hover:text-white"><svg viewBox="0 0 24 24" className="size-5 fill-current" aria-hidden><path d={SOCIAL[x.network].d} /></svg></a></li>)}</ul>}
        </div>
      </div>
    </footer>
  );
}
