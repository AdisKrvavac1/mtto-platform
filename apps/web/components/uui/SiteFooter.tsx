/* Footer po Figmi „Novi dizajn MTTO — finalni“ (12 · Footer, 276:66410): navy 900, e-bilten, logo, pet kolona sa žutim naslovima, autorska prava i mreže. */
import Link from 'next/link';
import { Phone01 } from '@untitledui/icons';
import { translator, type Lang } from '@/lib/i18n';
import { DEFAULT_FOOTER, SOCIAL, type FooterBlock } from '@/lib/siteBlocks';


const field = 'h-10 w-full rounded-[6px] border border-[var(--br-700)] bg-[var(--br-800)] px-3.5 text-[14px] leading-5 text-white placeholder:text-[var(--br-300)]';
const btnPrimary = 'inline-flex h-11 shrink-0 items-center justify-center rounded-[8px] border-2 border-white/10 bg-[var(--br-600)] px-4 text-[16px] font-semibold text-white shadow-[0_1px_2px_rgba(10,13,18,0.05),inset_0_-2px_0_rgba(10,13,18,0.05),inset_0_0_0_1px_rgba(10,13,18,0.18)] disabled:cursor-not-allowed disabled:opacity-60';

export default function SiteFooter({ lang = 'bs', footer = DEFAULT_FOOTER, logo, orgName }: { lang?: Lang; footer?: FooterBlock; logo?: string; orgName?: string }) {
  const tr = translator(lang);
  const f = footer;
  const social = f.social.filter((s) => s.url && SOCIAL[s.network]);
  const tel = `tel:${f.phone.replace(/[^+\d]/g, '')}`;
  return (
    <footer className="bg-[var(--br-900)] text-white">
      {/* Obavijesti: samo izgled dok ne napravimo F4-11 */}
      {f.showNewsletter && <div id="e-bilten" className="scroll-mt-24 pt-12">
        <div className="mx-auto flex max-w-[1344px] flex-col gap-5 px-4 md:px-8 lg:flex-row lg:items-center lg:justify-between lg:gap-8"><div className="contents">
          <div className="flex max-w-[768px] flex-col gap-4">
            <h2 className="flex flex-wrap items-center gap-3 text-[20px] leading-[30px] font-semibold text-white">{tr(f.newsletterTitle)}{f.newsletterBadge && <span className="rounded-full bg-[#fafafa] px-2.5 py-0.5 text-[14px] leading-5 font-medium text-[#404040] ring-1 ring-inset ring-[#e5e5e5]">{tr(f.newsletterBadge)}</span>}</h2>
            <p className="text-[14px] leading-5 text-[var(--br-300)]">{tr(f.newsletterText)}</p>
          </div>
          <form action="/obavijesti" method="get" className="flex w-full flex-col gap-2 sm:flex-row lg:w-auto">
            <label className="sr-only" htmlFor="obavijesti-email">{tr('E-mail adresa')}</label>
            <input id="obavijesti-email" name="email" type="email" required autoComplete="email" placeholder={tr('Vaša e-mail adresa')} className={`${field} sm:w-[240px]`} />
            <button type="submit" className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-[6px] bg-[var(--mtto-institution-herzeg-gold)] px-4 text-[14px] font-semibold text-[var(--br-900)] hover:brightness-95">{tr('Prijavi se')}<svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M5 12h14m-6-6 6 6-6 6" /></svg></button>
          </form>
        </div></div>
        <div className="mx-auto max-w-[1344px] px-4 md:px-8"><div className="mt-12 border-t border-[var(--br-800)]" /></div>
      </div>}

      <div className="pb-8 pt-12">
        <div className="mx-auto max-w-[1344px] px-4 md:px-8">
          <div className="flex flex-col gap-12 lg:flex-row lg:gap-16">
            <div className="flex max-w-[320px] flex-col gap-6 lg:w-[320px] lg:shrink-0">
              {orgName && !logo ? <span className="text-[18px] leading-7 font-semibold text-white">{orgName}</span> : <img src={logo ?? '/mtto-logo.svg'} alt={orgName ?? tr('Ministarstvo trgovine, turizma i zaštite okoliša HNK')} className="h-12 w-auto self-start brightness-0 invert" />}
              <p className="text-[14px] leading-5 text-[var(--br-300)]">{tr(f.about)}</p>
              {f.phone && <a href={tel} className="inline-flex items-center gap-2 self-start text-[14px] leading-5 font-semibold text-white hover:text-[var(--mtto-institution-herzeg-gold)]">
                <Phone01 size={14} className="text-[var(--br-300)]" />{tr(f.phoneLabel)} {f.phone}
              </a>}
            </div>
            <nav aria-label={tr('Linkovi u podnožju')} className="grid flex-1 grid-cols-2 gap-x-8 gap-y-10 min-[380px]:grid-cols-3 lg:flex lg:gap-8 [&>*]:lg:min-w-[96px] [&>*]:lg:flex-1">
              {f.columns.map((c) => (
                <div key={c.title} className="flex flex-col gap-4">
                  <h3 className="text-[13px] leading-5 font-semibold text-[var(--mtto-institution-herzeg-gold)]">{tr(c.title)}</h3>
                  <ul className="flex flex-col gap-3">{c.links.map((l) => <li key={l.label + l.href}><Link href={l.href} className="text-[14px] leading-5 font-medium text-white transition-colors hover:text-[var(--mtto-institution-herzeg-gold)]">{tr(l.label)}</Link></li>)}</ul>
                </div>
              ))}
            </nav>
          </div>
          <div className="mt-12 flex flex-col gap-6 border-t border-[var(--br-800)] pt-6 md:flex-row md:items-center md:justify-between">
            <p className="text-[12px] leading-[18px] text-[var(--br-300)]">© {new Date().getFullYear()} {tr(f.copyright)}</p>
            {social.length > 0 && (
              <ul className="flex items-center gap-4">
                {social.map((s) => <li key={s.network}><a href={s.url} target="_blank" rel="noopener" aria-label={SOCIAL[s.network].label} className="text-[var(--br-300)] transition-colors hover:text-white"><svg viewBox="0 0 24 24" className="size-5 fill-current" aria-hidden><path d={SOCIAL[s.network].d} /></svg></a></li>)}
              </ul>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
