'use client';
/* Kostur iz MTTO Figme (top bar + logo/pretraga + navigacijska traka), izveden u Untitled UI stilu. */
import Link from 'next/link';
import { SearchBox } from '@/components/site/SearchBox';
import { usePathname } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { LANGS, stripLang, translator, type Lang } from '@/lib/i18n';
import { ArrowRight, ChevronDown, Clock, Menu02, SearchLg, Waves, Wind01, XClose } from '@untitledui/icons';
import { DEFAULT_NAV, MEGA_MAX, matchOf, type HeaderBlock, type Nav } from '@/lib/siteBlocks';
import { linkAllowed } from '@/lib/features';


export type TopInfo = { aqi: number | null; aqiLabel: string; aqiTone: 'success' | 'warning' | 'error' | 'gray'; level: 1 | 2 | 3 };

/** D / Nav stavka (Figma 306:64446): 14/20 semibold, p10/12, r6; aktivno navy 50 + navy 700. */
const navCls = (on: boolean) => `flex items-center gap-1 rounded-[6px] px-3 py-2.5 text-[14px] leading-5 font-semibold whitespace-nowrap transition-colors ${on ? 'bg-[var(--br-50)] text-[var(--br-700)]' : 'text-[#404040] hover:bg-[var(--br-25)] hover:text-[var(--br-700)]'}`;
function Trigger({ n, active, open, onOpen }: { n: Nav; active: boolean; open: boolean; onOpen: (v: boolean) => void }) {
  return (
    <button type="button" aria-expanded={open} aria-haspopup="true" onClick={() => onOpen(!open)} onMouseEnter={() => onOpen(true)} className={navCls(active || open)}>
      {n.label}<ChevronDown size={16} className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
    </button>
  );
}

/** D / Mega meni (Figma 306:64669): bijela kartica r20, obrub, dvije kolone 260 px i tamna kartica „Istaknuto“ 300 px. */
function MegaPanel({ n, onClose }: { n: Nav; onClose: () => void }) {
  return (
    <div className="flex gap-6 rounded-[20px] border border-[#d4d4d4] bg-white p-6 shadow-[0_20px_24px_-4px_rgba(10,13,18,0.08),0_8px_8px_-4px_rgba(10,13,18,0.03)]">
      {n.groups!.map((g) => (
        <div key={g.title} className="flex w-[260px] flex-col gap-0.5">
          <p className="pb-2 pl-3 text-[14px] font-semibold uppercase tracking-[0.06em] text-[#6b6b6b]">{g.title}</p>
          {g.items.slice(0, MEGA_MAX).map((i) => (
            <Link key={i.href + i.label} href={i.href} onClick={onClose} className="flex h-10 items-center justify-between gap-2 rounded-[6px] px-3 text-[14px] leading-5 font-medium text-[#404040] transition-colors hover:bg-[var(--br-25)] hover:text-[var(--br-700)]">
              {i.label}{i.badge && <span className="rounded-[4px] border border-[#fedf89] bg-[#fffaeb] px-1.5 py-0.5 text-[11px] leading-4 font-semibold uppercase tracking-[0.06em] text-[#93370d]">{i.badge}</span>}
            </Link>
          ))}
        </div>
      ))}
      {n.spot && (
        <div className="flex w-[300px] flex-col items-start gap-3 rounded-[16px] bg-[var(--br-800)] p-6">
          <p className="text-[14px] font-semibold uppercase tracking-[0.06em] text-[var(--mtto-institution-herzeg-gold)]">Istaknuto</p>
          <p className="text-[18px] leading-7 font-semibold text-white">{n.spot.title}</p>
          <p className="text-[14px] leading-5 text-[var(--br-200)]">{n.spot.text}</p>
          <a href={n.spot.href} onClick={onClose} className="mt-auto inline-flex h-10 items-center gap-2 rounded-[6px] bg-[var(--mtto-institution-herzeg-gold)] px-4 text-[14px] leading-5 font-semibold text-[var(--br-900)] hover:brightness-95">{n.spot.label}<ArrowRight size={16} /></a>
        </div>
      )}
    </div>
  );
}

function Clock24() {
  const [t, setT] = useState<string | null>(null);
  useEffect(() => {
    const f = () => setT(new Intl.DateTimeFormat('bs-BA', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Europe/Sarajevo' }).format(new Date()));
    f(); const i = setInterval(f, 30000); return () => clearInterval(i);
  }, []);
  return <span className="hidden items-center gap-1.5 text-[12px] lg:flex"><Clock size={14} />Mostar{t ? `, ${t}` : ''}</span>;
}

const AQI_RING = { success: 'bg-[var(--gr-500)]/15 text-[var(--gr-200)] ring-[var(--gr-500)]/40', warning: 'bg-[#f79009]/15 text-[#fedf89] ring-[#f79009]/40', error: 'bg-[#f04438]/15 text-[#fecdca] ring-[#f04438]/40', gray: 'bg-white/10 text-white/70 ring-white/20' };
const LVL = { 1: ['bg-[var(--gr-400)]', 'uobičajeno stanje'], 2: ['bg-[#f79009]', 'pojačan oprez'], 3: ['bg-[#f04438]', 'visok rizik'] } as const;

function Langs({ lang }: { lang: Lang }) {
  const path = stripLang(usePathname());
  return (
    <span className="flex items-center gap-3 text-[12px] leading-[18px] font-semibold" role="group" aria-label={translator(lang)('Jezik')}>
      {LANGS.map((l) => (
        <a key={l.code} href={`/${l.prefix}${path === '/' ? '' : path}`} lang={l.html} hrefLang={l.html} title={l.name} aria-current={l.code === lang ? 'true' : undefined}
          className={l.code === lang ? 'text-[var(--mtto-institution-herzeg-gold)]' : 'text-[var(--br-300)] hover:text-white'} translate="no">{l.label}</a>
      ))}
    </span>
  );
}

/** Meni na odabranom jeziku (F2-06). */
function localizeNav(nav: Nav[], tr: (s: string) => string): Nav[] {
  return nav.map((n) => ({
    ...n, label: tr(n.label),
    groups: n.groups?.map((g) => ({ ...g, title: tr(g.title), items: g.items.map((i) => ({ ...i, label: tr(i.label), desc: i.desc && tr(i.desc) })) })),
    links: n.links && { title: tr(n.links.title), items: (n.links.items ?? []).map((l) => ({ ...l, label: tr(l.label) })) },
    spot: n.spot && { ...n.spot, title: tr(n.spot.title), text: tr(n.spot.text), label: tr(n.spot.label) },
  }));
}

export default function SiteHeader({ info, lang = 'bs', header, features, logo, orgName }: { info?: TopInfo; lang?: Lang; header?: HeaderBlock; features?: string[] | null; logo?: string; orgName?: string }) {
  const eko = linkAllowed('/eko-rizik', features);
  const NAV = useMemo(() => (header?.nav ?? DEFAULT_NAV).filter((n) => !n.hidden), [header]);
  const path = stripLang(usePathname());
  const tr = useMemo(() => translator(lang), [lang]);
  const nav = useMemo(() => localizeNav(NAV, tr), [tr, NAV]);
  const [open, setOpen] = useState(false);
  const [sub, setSub] = useState<string | null>(null);
  const [mega, setMega] = useState<string | null>(null);
  const [search, setSearch] = useState(false);
  const [menuTop, setMenuTop] = useState(112);
  const toggleMenu = () => { setMenuTop(Math.max(0, Math.round(headerRef.current?.getBoundingClientRect().bottom ?? 112))); setOpen((o) => !o); };
  const headerRef = useRef<HTMLElement>(null);
  // tastatura: otvoren mobilni meni dobija fokus na prvoj stavci, Escape ga zatvara i vraća fokus na dugme (WCAG 2.1.2, 2.4.3)
  const menuBtn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const openRef = useRef(false);
  useEffect(() => {
    openRef.current = open;
    if (open) { const t = setTimeout(() => panel.current?.querySelector<HTMLElement>('a[href], button')?.focus(), 60); return () => clearTimeout(t); }
  }, [open]);
  useEffect(() => { setOpen(false); setMega(null); setSearch(false); }, [path]);
  useEffect(() => { document.body.style.overflow = open ? 'hidden' : ''; }, [open]);
  useEffect(() => {
    const out = (e: MouseEvent) => { if (!headerRef.current?.contains(e.target as Node)) { setMega(null); setSearch(false); } };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { if (openRef.current) menuBtn.current?.focus(); setMega(null); setOpen(false); setSearch(false); } };
    document.addEventListener('mousedown', out); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', out); document.removeEventListener('keydown', esc); };
  }, []);
  const isActive = (n: Nav) => (n.href === '/' ? path === '/' : matchOf(n).some((m) => path.startsWith(m)));
  const lv = LVL[info?.level ?? 1];
  const alarm = 'bg-white text-[#414651] ring-1 ring-inset ring-[#d5d7da] shadow-[0_1px_2px_rgba(10,13,18,0.05),inset_0_-2px_0_rgba(10,13,18,0.05)] hover:bg-[#fafafa] hover:text-[#252b37] transition-colors';
  const primary = 'bg-[var(--br-600)] text-white shadow-[0_1px_2px_rgba(10,13,18,0.05),inset_0_-2px_0_rgba(10,13,18,0.05),inset_0_0_0_1px_rgba(10,13,18,0.18)] ring-2 ring-inset ring-white/10 hover:bg-[var(--br-700)] transition-colors';
  const megaNav = nav.find((n) => n.label === mega && n.groups);

  const [megaLeft, setMegaLeft] = useState(0);
  return (
    <>
      {/* D / Gornja traka (Figma 276:66198 desktop, 276:66610 mobilni) */}
      <div className="border-t-[3px] border-[var(--mtto-institution-herzeg-gold)] bg-[var(--br-900)]">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-3 py-[9px] lg:px-20 lg:py-2.5">
          <span className="hidden truncate text-[12px] leading-[18px] font-medium text-[var(--br-200)] lg:block">{header?.topText ? tr(header.topText) : tr('Službeni portal Ministarstva trgovine, turizma i zaštite okoliša HNK')}</span>
          <div className="flex w-full items-center justify-between gap-6 lg:w-auto lg:justify-end">
            {eko && header?.showAqi !== false && <Link href="/eko-rizik" className="flex items-center gap-1.5 text-[12px] leading-[18px]" title="Europski indeks kvalitete zraka (Copernicus CAMS)">
              <Wind01 size={14} className="text-[var(--mtto-institution-herzeg-gold)]" /><span className="font-medium text-[var(--br-300)]">{tr('Zrak Mostar')}</span>{info?.aqi != null && <span className="font-semibold text-white">EAQI {info.aqi} · {info.aqiLabel}</span>}
            </Link>}
            {eko && header?.showRisk !== false && <Link href="/eko-rizik" className="hidden items-center gap-1.5 text-[12px] leading-[18px] lg:flex"><Waves size={14} className="text-[var(--mtto-institution-herzeg-gold)]" /><span className="font-medium text-[var(--br-300)]">Neretva</span><span className="font-semibold text-white">{tr(lv[1]).replace(/^./, (c) => c.toUpperCase())}</span></Link>}
            <span aria-hidden className="hidden h-3.5 w-px bg-[var(--br-600)] lg:block" />
            <Langs lang={lang} />
          </div>
        </div>
      </div>

      {/* D / Zaglavlje (Figma 276:66216 desktop, 276:66620 mobilni) */}
      <header ref={headerRef} className="sticky top-0 z-40 border-b border-[#e5e5e5] bg-white" onMouseLeave={() => setMega(null)}>
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2 py-3 pl-3 pr-4 lg:px-20 lg:py-4">
          <Link href="/" className="shrink-0" aria-label={`${orgName ?? 'MTTO HNK'} – naslovna`}>{orgName && !logo ? <span className="block max-w-[260px] text-[16px] leading-5 font-semibold text-[var(--br-700)]">{orgName}</span> : <img src={logo ?? '/mtto-logo.svg'} alt={orgName ?? 'Ministarstvo trgovine, turizma i zaštite okoliša HNK'} className="h-[42px] w-auto" />}</Link>
          <div className="flex items-center gap-2 lg:gap-3">
            <button type="button" onClick={() => { setMega(null); setOpen(false); setSearch((v) => !v); }} aria-expanded={search} aria-controls="site-search" aria-label={tr('Pretraga')}
              className={`hidden size-10 items-center justify-center rounded-[6px] border text-[var(--br-700)] transition-colors lg:flex ${search ? 'border-[var(--br-300)] bg-[var(--br-50)]' : 'border-[#e5e5e5] bg-white hover:bg-[var(--br-25)]'}`}>{search ? <XClose size={22} /> : <SearchLg size={22} />}</button>
            <button type="button" onClick={() => { setOpen(false); setSearch((v) => !v); }} aria-label={tr('Pretraga')} className="flex size-[46px] items-center justify-center rounded-[6px] border border-[#e5e5e5] bg-white text-[var(--br-700)] lg:hidden">{search ? <XClose size={22} /> : <SearchLg size={22} />}</button>
            {eko && <Link href="/eko-rizik/prijava" className="hidden h-10 items-center gap-2 rounded-[6px] bg-[var(--br-700)] px-4 text-[14px] leading-5 font-semibold text-white transition-colors hover:bg-[var(--br-600)] lg:flex">{tr('Prijavi ekološki incident')}<ArrowRight size={16} /></Link>}
            <button ref={menuBtn} type="button" className="flex size-11 items-center justify-center rounded-[6px] bg-[var(--br-700)] text-white lg:hidden" onClick={() => { setSearch(false); toggleMenu(); }} aria-label={tr(open ? 'Zatvori meni' : 'Otvori meni')} aria-expanded={open}>{open ? <XClose size={22} /> : <Menu02 size={22} />}</button>
          </div>
        </div>
        <div className="hidden border-t border-[#d4d4d4] lg:block">
          <nav aria-label={tr('Glavna navigacija')} className="relative mx-auto flex max-w-[1440px] items-center gap-1 px-[72px] py-1.5">
            {nav.map((n) => n.groups ? (
              <div key={n.label} className="relative" onMouseEnter={(e) => setMegaLeft((e.currentTarget as HTMLElement).offsetLeft)}>
                <Trigger n={n} active={isActive(n)} open={mega === n.label} onOpen={(v) => { setSearch(false); setMega(v ? n.label : null); }} />
              </div>
            ) : (
              <Link key={n.label} href={n.href!} aria-current={isActive(n) ? 'page' : undefined} onMouseEnter={() => setMega(null)} className={navCls(isActive(n))}>{n.label}</Link>
            ))}
            {megaNav && <div className="absolute top-full z-50 pt-2" style={{ left: Math.min(megaLeft, 1440 - 72 - 960) }}><MegaPanel n={megaNav} onClose={() => setMega(null)} /></div>}
          </nav>
        </div>
        {/* PRETRAGA (panel ispod zaglavlja) */}
        <div id="site-search" className={`absolute inset-x-0 top-full border-b border-[#e5e5e5] bg-white shadow-[0_20px_24px_-4px_rgba(10,13,18,0.08),0_8px_8px_-4px_rgba(10,13,18,0.03)] transition-all duration-200 ${search ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-1 opacity-0'}`}>
          <div className="mx-auto max-w-[1440px] px-3 py-4 lg:px-20 lg:py-6">{search && <SearchBox autoFocus onNavigate={() => setSearch(false)} placeholder={tr('Pretraga vijesti, propisa, registara, usluga')} />}</div>
        </div>
      </header>

      {/* D / Mobilni meni (Figma 306:64683) */}
      <div style={{ top: menuTop }} className={`fixed inset-x-0 bottom-0 z-[70] lg:hidden ${open ? '' : 'pointer-events-none'}`} aria-hidden={!open} inert={!open}>
        <div className={`absolute inset-0 bg-[#0a0d12]/50 transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'}`} onClick={() => setOpen(false)} />
        <div ref={panel} role="dialog" aria-label="Meni" className={`relative max-h-full overflow-y-auto bg-white px-3 pb-8 pt-2 transition-all duration-300 ${open ? 'translate-y-0 opacity-100' : '-translate-y-3 opacity-0'}`}>
          <ul className="flex flex-col">
            {nav.map((n) => (
              <li key={n.label}>
                {n.groups ? (
                  <>
                    <button type="button" onClick={() => setSub(sub === n.label ? null : n.label)} aria-expanded={sub === n.label}
                      className={`flex h-14 w-full items-center justify-between gap-3 border-b border-[#d4d4d4] text-left text-[16px] leading-6 font-semibold ${sub === n.label || isActive(n) ? 'text-[var(--br-700)]' : 'text-[#171717]'}`}>
                      {n.label}<ChevronDown size={20} className={`text-[#404040] transition-transform duration-200 ${sub === n.label ? 'rotate-180' : ''}`} />
                    </button>
                    {sub === n.label && (
                      <div className="flex flex-col gap-0.5 pb-3 pt-2">
                        {n.groups.map((g) => (
                          <div key={g.title} className="flex flex-col gap-0.5">
                            <p className="pb-1.5 pl-3 pt-2 text-[14px] font-semibold uppercase tracking-[0.06em] text-[#6b6b6b]">{g.title}</p>
                            {g.items.slice(0, MEGA_MAX).map((i) => <Link key={i.href + i.label} href={i.href} className="flex h-10 items-center justify-between rounded-[6px] px-3 text-[14px] leading-5 font-medium text-[#404040] hover:bg-[var(--br-25)]">{i.label}{i.badge && <span className="rounded-[4px] border border-[#fedf89] bg-[#fffaeb] px-1.5 py-0.5 text-[11px] leading-4 font-semibold uppercase tracking-[0.06em] text-[#93370d]">{i.badge}</span>}</Link>)}
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <Link href={n.href!} aria-current={isActive(n) ? 'page' : undefined} className={`flex h-14 items-center justify-between gap-3 border-b border-[#d4d4d4] text-[16px] leading-6 font-semibold ${isActive(n) ? 'text-[var(--br-700)]' : 'text-[#171717]'}`}>{n.label}</Link>
                )}
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-3 pt-6">
            {eko && <Link href="/eko-rizik/prijava" className="flex h-[52px] items-center justify-center gap-2 rounded-[6px] bg-[var(--br-700)] text-[16px] leading-6 font-semibold text-white">{tr('Prijavi ekološki incident')}<ArrowRight size={20} /></Link>}
            <Link href="/admin/prijava" className="flex h-[52px] items-center justify-center rounded-[6px] border border-[#d4d4d4] bg-white text-[16px] leading-6 font-semibold text-[var(--br-700)]">{tr('Prijava za službenike')}</Link>
            {!orgName && <p className="text-[14px] leading-5 text-[#525252]">Info-desk: <a href="tel:+38736551823">+387 36 551 823</a> · <a href="mailto:info@mtto.gov.ba">info@mtto.gov.ba</a></p>}
          </div>
        </div>
      </div>
    </>
  );
}
