/* Footer po Figmi „MTTO dizajn sistem“ (Početna 212:3607, 12/2026): traka za obavijesti, logo i opis, pet kolona linkova, autorska prava i mreže. */
import Link from 'next/link';
import { Phone01 } from '@untitledui/icons';
import { translator, type Lang } from '@/lib/i18n';
import { DEFAULT_FOOTER, SOCIAL, type FooterBlock } from '@/lib/siteBlocks';


const field = 'h-11 w-full rounded-[8px] border border-[#d4d4d4] bg-white px-[14px] text-[16px] leading-6 text-[#171717] placeholder:text-[#737373] shadow-[0_1px_2px_rgba(10,13,18,0.05)] disabled:cursor-not-allowed';
const btnPrimary = 'inline-flex h-11 shrink-0 items-center justify-center rounded-[8px] border-2 border-white/10 bg-[var(--br-600)] px-4 text-[16px] font-semibold text-white shadow-[0_1px_2px_rgba(10,13,18,0.05),inset_0_-2px_0_rgba(10,13,18,0.05),inset_0_0_0_1px_rgba(10,13,18,0.18)] disabled:cursor-not-allowed disabled:opacity-60';

export default function SiteFooter({ lang = 'bs', footer = DEFAULT_FOOTER, logo, orgName }: { lang?: Lang; footer?: FooterBlock; logo?: string; orgName?: string }) {
  const tr = translator(lang);
  const f = footer;
  const social = f.social.filter((s) => s.url && SOCIAL[s.network]);
  const tel = `tel:${f.phone.replace(/[^+\d]/g, '')}`;
  return (
    <footer className="bg-white">
      {/* Obavijesti: samo izgled dok ne napravimo F4-11 */}
      {f.showNewsletter && <div id="e-bilten" className="scroll-mt-24 bg-[#fafafa] py-12">
        <div className="mx-auto flex max-w-[1344px] flex-col gap-5 px-4 md:px-8 lg:flex-row lg:items-start lg:justify-between lg:gap-8">
          <div className="flex max-w-[768px] flex-col gap-4">
            <h2 className="flex flex-wrap items-center gap-3 text-[24px] leading-8 font-semibold text-[#171717] md:text-[30px] md:leading-[38px]">{tr(f.newsletterTitle)}{f.newsletterBadge && <span className="rounded-full bg-[#fafafa] px-2.5 py-0.5 text-[14px] leading-5 font-medium text-[#404040] ring-1 ring-inset ring-[#e5e5e5]">{tr(f.newsletterBadge)}</span>}</h2>
            <p className="text-[16px] leading-6 text-[#525252]">{tr(f.newsletterText)}</p>
          </div>
          <form action="/obavijesti" method="get" className="flex w-full flex-col gap-4 sm:flex-row lg:w-[400px]">
            <label className="sr-only" htmlFor="obavijesti-email">{tr('E-mail adresa')}</label>
            <input id="obavijesti-email" name="email" type="email" required autoComplete="email" placeholder={tr('Vaša e-mail adresa')} className={`${field} sm:w-[260px]`} />
            <button type="submit" className={btnPrimary}>{tr('Pretplati se')}</button>
          </form>
        </div>
      </div>}

      <div className="pb-12 pt-16">
        <div className="mx-auto max-w-[1344px] px-4 md:px-8">
          <div className="flex flex-col gap-12 lg:flex-row lg:gap-16">
            <div className="flex max-w-[320px] flex-col gap-6 lg:w-[320px] lg:shrink-0">
              {orgName && !logo ? <span className="text-[18px] leading-7 font-semibold text-[#171717]">{orgName}</span> : <img src={logo ?? '/mtto-logo.svg'} alt={orgName ?? tr('Ministarstvo trgovine, turizma i zaštite okoliša HNK')} className="h-12 w-auto self-start" />}
              <p className="text-[14px] leading-5 text-[#525252] md:text-[16px] md:leading-6">{tr(f.about)}</p>
              {f.phone && <a href={tel} className="inline-flex items-center gap-3 self-start rounded-full bg-white py-1.5 pl-1.5 pr-3 text-[14px] leading-5 font-semibold text-[#171717] shadow-[0_1px_2px_rgba(10,13,18,0.05)] ring-1 ring-black/10 transition-colors hover:bg-[#fafafa]">
                <span className="flex size-6 items-center justify-center rounded-full bg-[var(--br-50)] text-[var(--br-600)]"><Phone01 size={14} /></span>{tr(f.phoneLabel)} {f.phone}
              </a>}
            </div>
            <nav aria-label={tr('Linkovi u podnožju')} className="grid flex-1 grid-cols-2 gap-x-8 gap-y-10 min-[380px]:grid-cols-3 lg:flex lg:gap-8 [&>*]:lg:min-w-[96px] [&>*]:lg:flex-1">
              {f.columns.map((c) => (
                <div key={c.title} className="flex flex-col gap-4">
                  <h3 className="text-[14px] leading-5 font-semibold text-[#737373]">{tr(c.title)}</h3>
                  <ul className="flex flex-col gap-3">{c.links.map((l) => <li key={l.label + l.href}><Link href={l.href} className="text-[14px] leading-5 font-semibold text-[#525252] transition-colors hover:text-[#171717]">{tr(l.label)}</Link></li>)}</ul>
                </div>
              ))}
            </nav>
          </div>
          <div className="mt-16 flex flex-col gap-8 border-t border-[#e5e5e5] pt-8 md:flex-row md:items-center md:justify-between">
            <p className="text-[14px] leading-5 text-[#737373]">© {new Date().getFullYear()} {tr(f.copyright)}</p>
            {social.length > 0 && (
              <ul className="flex items-center gap-4">
                {social.map((s) => <li key={s.network}><a href={s.url} target="_blank" rel="noopener" aria-label={SOCIAL[s.network].label} className="text-[#a3a3a3] transition-colors hover:text-[#525252]"><svg viewBox="0 0 24 24" className="size-5 fill-current" aria-hidden><path d={SOCIAL[s.network].d} /></svg></a></li>)}
              </ul>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
