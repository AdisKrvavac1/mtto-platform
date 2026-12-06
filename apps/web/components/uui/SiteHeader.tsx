'use client';
/* Kostur iz MTTO Figme (top bar + logo/pretraga + navigacijska traka), izveden u Untitled UI stilu. */
import Link from 'next/link';
import { SearchBox } from '@/components/site/SearchBox';
import { usePathname } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { LANGS, stripLang, translator, type Lang } from '@/lib/i18n';
import {
  AlertTriangle, ArrowRight, SearchLg, File06, Building07, CheckVerified01, ChevronDown, Clock, FileSearch02, Globe02, Image01, Map01, MarkerPin04, Menu02, Phone01,
  Scales02, ShoppingCart01, Compass03, Calendar, LineChartUp01, Sun, Ticket01, Trash03, User01, Users01, Waves, Wind01, XClose, Building02, Mail01, Edit05, Database01,
} from '@untitledui/icons';
import { DEFAULT_NAV, MEGA_MAX, matchOf, type HeaderBlock, type Nav } from '@/lib/siteBlocks';
import { linkAllowed } from '@/lib/features';
import { iconOf } from '@/lib/siteIcons';


export type TopInfo = { aqi: number | null; aqiLabel: string; aqiTone: 'success' | 'warning' | 'error' | 'gray'; level: 1 | 2 | 3 };

function Trigger({ n, active, open, onOpen }: { n: Nav; active: boolean; open: boolean; onOpen: (v: boolean) => void }) {
  return (
    <button type="button" aria-expanded={open} aria-haspopup="true" onClick={() => onOpen(!open)} onMouseEnter={() => onOpen(true)}
      className={`flex items-center gap-1 rounded-[6px] px-3 py-2.5 text-[14px] leading-5 font-semibold whitespace-nowrap transition-colors ${active || open ? 'bg-[var(--br-50)] text-[var(--br-700)]' : 'text-[#404040] hover:bg-[#fafafa] hover:text-[#171717]'}`}>
      {n.label}<ChevronDown size={16} className={`transition-transform duration-200 ${active || open ? 'text-[var(--br-500)]' : 'text-[#a3a3a3]'} ${open ? 'rotate-180' : ''}`} />
    </button>
  );
}

/** Mega meni (Figma 203:67441): lijevo sivi stupac s običnim linkovima, desno kategorije s najviše 4 stavke (ikona, naziv, opis). Bez brzih kartica. */
function MegaPanel({ n, onClose }: { n: Nav; onClose: () => void }) {
  const groups = n.groups!.map((g) => ({ ...g, items: g.items.slice(0, MEGA_MAX) }));
  const overflow = n.groups!.flatMap((g) => g.items.slice(MEGA_MAX)).map((i) => ({ label: i.label, href: i.href }));
  const side = n.links?.items?.length || overflow.length ? { title: n.links?.title || 'Brzi linkovi', items: [...(n.links?.items ?? []), ...overflow] } : null;
  return (
    <div className={side ? 'lg:bg-[linear-gradient(to_right,#fafafa_50%,#fff_50%)]' : ''}>
    <div className="mx-auto flex max-w-[1280px] bg-white">
      {side && (
        <div className="hidden w-[288px] shrink-0 flex-col gap-5 bg-[#fafafa] px-8 py-8 lg:flex">
          <p className="text-[14px] leading-5 font-semibold text-[var(--br-700)]">{side.title}</p>
          <ul className="flex flex-col gap-3">
            {side.items.map((l) => (
              <li key={l.href + l.label}><Link href={l.href} onClick={onClose} className="text-[16px] leading-6 font-semibold text-[#525252] transition-colors hover:text-[#171717]">{l.label}</Link></li>
            ))}
          </ul>
        </div>
      )}
      <div className={`grid flex-1 gap-x-6 gap-y-8 px-4 py-8 md:px-8 ${groups.length > 2 ? 'lg:grid-cols-3' : groups.length > 1 ? 'sm:grid-cols-2' : ''}`}>
        {groups.map((g) => (
          <div key={g.title} className="flex flex-col gap-3">
            <p className="px-3 text-[14px] leading-5 font-semibold text-[var(--br-700)]">{g.title}</p>
            <ul className="flex flex-col gap-0.5">
              {g.items.map((i) => (
                <li key={i.href + i.label}>
                  <Link href={i.href} onClick={onClose} className="flex gap-4 rounded-[8px] p-3 transition-colors hover:bg-[#fafafa]">
                    {i.icon && (() => { const I = iconOf(i.icon); return <I size={20} className="mt-0.5 shrink-0 text-[var(--br-600)]" />; })()}
                    <span className="min-w-0">
                      <span className="flex items-center gap-2 text-[16px] leading-6 font-semibold text-[#171717]">{i.label}{i.badge && <span className="rounded-full bg-[#fafafa] px-2 py-0.5 text-[12px] leading-[18px] font-medium text-[#414651] ring-1 ring-inset ring-[#e9eaeb]">{i.badge}</span>}</span>
                      {i.desc && <span className="mt-1 block text-[14px] leading-5 text-[#525252]">{i.desc}</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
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
  useEffect(() => { setOpen(false); setMega(null); setSearch(false); }, [path]);
  useEffect(() => { document.body.style.overflow = open ? 'hidden' : ''; }, [open]);
  useEffect(() => {
    const out = (e: MouseEvent) => { if (!headerRef.current?.contains(e.target as Node)) { setMega(null); setSearch(false); } };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setMega(null); setOpen(false); setSearch(false); } };
    document.addEventListener('mousedown', out); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', out); document.removeEventListener('keydown', esc); };
  }, []);
  const isActive = (n: Nav) => (n.href === '/' ? path === '/' : matchOf(n).some((m) => path.startsWith(m)));
  const lv = LVL[info?.level ?? 1];
  const alarm = 'bg-white text-[#414651] ring-1 ring-inset ring-[#d5d7da] shadow-[0_1px_2px_rgba(10,13,18,0.05),inset_0_-2px_0_rgba(10,13,18,0.05)] hover:bg-[#fafafa] hover:text-[#252b37] transition-colors';
  const primary = 'bg-[var(--br-600)] text-white shadow-[0_1px_2px_rgba(10,13,18,0.05),inset_0_-2px_0_rgba(10,13,18,0.05),inset_0_0_0_1px_rgba(10,13,18,0.18)] ring-2 ring-inset ring-white/10 hover:bg-[var(--br-700)] transition-colors';
  const megaNav = nav.find((n) => n.label === mega && n.groups);

  return (
    <>
      {/* D / Gornja traka (Figma 276:66198): navy 900, zlatna linija, status zraka i Neretve, jezici */}
      <div className="border-t-[3px] border-[var(--mtto-institution-herzeg-gold)] bg-[var(--br-900)]">
        <div className="mx-auto flex max-w-[1344px] items-center justify-between gap-3 px-4 py-2.5 md:px-8 lg:px-20 xl:max-w-[1440px]">
          <span className="hidden truncate text-[12px] leading-[18px] font-medium text-[var(--br-200)] sm:block">{header?.topText ? tr(header.topText) : tr('Službeni portal Ministarstva trgovine, turizma i zaštite okoliša HNK')}</span>
          <div className="flex w-full items-center justify-between gap-6 sm:w-auto sm:justify-end">
            {eko && header?.showAqi !== false && <Link href="/eko-rizik" className="flex items-center gap-1.5 text-[12px] leading-[18px]" title="Europski indeks kvalitete zraka (Copernicus CAMS)">
              <Wind01 size={14} className="text-[var(--mtto-institution-herzeg-gold)]" /><span className="font-medium text-[var(--br-300)]">{tr('Zrak Mostar')}</span>{info?.aqi != null && <span className="font-semibold text-white">EAQI {info.aqi} · {info.aqiLabel}</span>}
            </Link>}
            {eko && header?.showRisk !== false && <Link href="/eko-rizik" className="hidden items-center gap-1.5 text-[12px] leading-[18px] md:flex"><Waves size={14} className="text-[var(--mtto-institution-herzeg-gold)]" /><span className="font-medium text-[var(--br-300)]">Neretva</span><span className="font-semibold text-white">{tr(lv[1]).replace(/^./, (c) => c.toUpperCase())}</span></Link>}
            <span aria-hidden className="hidden h-3.5 w-px bg-[var(--br-600)] sm:block" />
            <Langs lang={lang} />
          </div>
        </div>
      </div>

      {/* LOGO + NAVIGACIJA + PRETRAGA (jedan red, Figma „Full-width header navigation“) */}
      <header ref={headerRef} className="sticky top-0 z-40 border-b border-[#e5e5e5] bg-white" onMouseLeave={() => setMega(null)}>
        {/* D / Zaglavlje (Figma 276:66216): gornji red logo + akcije, donji red navigacija */}
        <div className="mx-auto flex max-w-[1344px] items-center justify-between gap-4 px-4 py-3 md:px-8 lg:px-20 lg:py-4 xl:max-w-[1440px]">
          <Link href="/" className="shrink-0 [&_img]:h-[42px] [&_img]:w-auto" aria-label={`${orgName ?? 'MTTO HNK'} – naslovna`}>{orgName && !logo ? <span className="block max-w-[260px] text-[16px] leading-5 font-semibold text-[var(--br-700)]">{orgName}</span> : <img src={logo ?? '/mtto-logo.svg'} alt={orgName ?? 'Ministarstvo trgovine, turizma i zaštite okoliša HNK'} className="h-10 w-auto xl:h-[42px]" />}</Link>
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => { setMega(null); setSearch((v) => !v); }} aria-expanded={search} aria-controls="site-search" aria-label={tr('Pretraga')}
              className={`hidden h-10 items-center gap-2 rounded-[6px] border px-4 text-[14px] leading-5 font-semibold transition-colors sm:flex ${search ? 'border-[var(--br-300)] bg-[var(--br-50)] text-[var(--br-700)]' : 'border-[#d4d4d4] bg-white text-[var(--br-700)] hover:bg-[var(--br-25)]'}`}>{search ? <XClose size={16} /> : null}{tr('Pretraga')}</button>
            <button type="button" onClick={() => { setMega(null); setSearch((v) => !v); }} aria-label={tr('Pretraga')} className="flex size-10 items-center justify-center rounded-[6px] text-[#404040] hover:bg-[#fafafa] sm:hidden">{search ? <XClose size={20} /> : <SearchLg size={20} />}</button>
            {eko && <Link href="/eko-rizik/prijava" className="hidden h-10 items-center gap-2 rounded-[6px] bg-[var(--br-700)] px-4 text-[14px] leading-5 font-semibold text-white transition-colors hover:bg-[var(--br-600)] md:flex">{tr('Prijavi ekološki incident')}<ArrowRight size={16} /></Link>}
            <button type="button" className="flex size-10 items-center justify-center rounded-[6px] text-[#404040] hover:bg-[#fafafa] xl:hidden" onClick={toggleMenu} aria-label={tr(open ? 'Zatvori meni' : 'Otvori meni')} aria-expanded={open}>{open ? <XClose size={22} /> : <Menu02 size={22} />}</button>
          </div>
        </div>
        <div className="hidden border-t border-[#d4d4d4] xl:block">
          <nav aria-label={tr('Glavna navigacija')} className="mx-auto flex max-w-[1440px] items-center gap-1 px-[72px] py-1.5">
            {nav.map((n) => n.groups ? <Trigger key={n.label} n={n} active={isActive(n)} open={mega === n.label} onOpen={(v) => { setSearch(false); setMega(v ? n.label : null); }} /> : (
              <Link key={n.label} href={n.href!} aria-current={isActive(n) ? 'page' : undefined} onMouseEnter={() => setMega(null)}
                className={`rounded-[6px] px-3 py-2.5 text-[14px] leading-5 font-semibold whitespace-nowrap transition-colors ${isActive(n) ? 'bg-[var(--br-50)] text-[var(--br-700)]' : 'text-[#404040] hover:bg-[#fafafa] hover:text-[#171717]'}`}>{n.label}</Link>
            ))}
          </nav>
        </div>
        {/* PRETRAGA (panel ispod zaglavlja) */}
        <div id="site-search" className={`absolute inset-x-0 top-full border-b border-[#e9eaeb] bg-white shadow-[0_20px_24px_-4px_rgba(10,13,18,0.08),0_8px_8px_-4px_rgba(10,13,18,0.03)] transition-all duration-200 ${search ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-1 opacity-0'}`}>
          <div className="mx-auto max-w-[1344px] px-4 py-4 md:px-8 md:py-6">{search && <SearchBox autoFocus onNavigate={() => setSearch(false)} placeholder={tr('Pretraga vijesti, propisa, registara, usluga')} />}</div>
        </div>
        {/* MEGA MENI (desktop) */}
        <div className={`absolute inset-x-0 top-full hidden border-b border-[#e9eaeb] bg-white shadow-[0_20px_24px_-4px_rgba(10,13,18,0.08),0_8px_8px_-4px_rgba(10,13,18,0.03)] transition-all duration-200 xl:block ${megaNav ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-1 opacity-0'}`}>
          {megaNav && <MegaPanel n={megaNav} onClose={() => setMega(null)} />}
        </div>

      </header>

      {/* MOBILNI MENI (Untitled "Header navigation – mobile": padajući panel ispod zaglavlja) */}
      <div style={{ top: menuTop }} className={`fixed inset-x-0 bottom-0 z-[70] xl:hidden ${open ? '' : 'pointer-events-none'}`} aria-hidden={!open}>
        <div className={`absolute inset-0 bg-[#0a0d12]/50 backdrop-blur-[2px] transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'}`} onClick={() => setOpen(false)} />
        <div role="dialog" aria-label="Meni" className={`relative flex max-h-full flex-col overflow-y-auto bg-white shadow-[0_20px_24px_-4px_rgba(10,13,18,0.08)] transition-all duration-300 ${open ? 'translate-y-0 opacity-100' : '-translate-y-3 opacity-0'}`}>
          <div className="px-4 pt-4">
            <SearchBox onNavigate={() => setOpen(false)} placeholder={tr('Pretraga vijesti, propisa, registara, usluga')} />
          </div>
          <ul className="flex flex-col px-2 py-3">
            {nav.filter((_, i) => NAV[i].href !== '/o-nama#kontakt').map((n) => (
              <li key={n.label}>
                {n.groups ? (
                  <>
                    <button type="button" onClick={() => setSub(sub === n.label ? null : n.label)} aria-expanded={sub === n.label}
                      className={`flex w-full items-center justify-between rounded-[6px] px-3 py-3 text-[16px] leading-6 font-semibold ${isActive(n) ? 'text-[var(--br-700)]' : 'text-[#181d27]'} hover:bg-[#fafafa]`}>
                      {n.label}<ChevronDown size={20} className={`text-[#a4a7ae] transition-transform duration-200 ${sub === n.label ? 'rotate-180' : ''}`} />
                    </button>
                    <div className={`grid transition-[grid-template-rows] duration-300 ${sub === n.label ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                      <div className="overflow-hidden">
                        {n.groups.map((g) => (
                          <div key={g.title} className="px-3 pb-2 pt-3">
                            <p className="text-[14px] leading-5 font-semibold text-[var(--br-700)]">{g.title}</p>
                            <ul className="mt-1">
                              {g.items.slice(0, MEGA_MAX).map((i) => (
                                <li key={i.href + i.label}><Link href={i.href} className="flex items-center gap-3 rounded-[6px] py-2.5 hover:bg-[#fafafa]">{i.icon && (() => { const I = iconOf(i.icon); return <I size={20} className="text-[#717680]" />; })()}<span className="text-[16px] leading-6 font-semibold text-[#414651]">{i.label}</span>{i.badge && <span className="rounded-full bg-[#fafafa] px-2 py-0.5 text-[12px] font-medium text-[#414651] ring-1 ring-inset ring-[#e9eaeb]">{i.badge}</span>}</Link></li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <Link href={n.href!} aria-current={isActive(n) ? 'page' : undefined} className={`flex rounded-[6px] px-3 py-3 text-[16px] leading-6 font-semibold ${isActive(n) ? 'text-[var(--br-700)]' : 'text-[#181d27]'} hover:bg-[#fafafa]`}>{n.label}</Link>
                )}
              </li>
            ))}
          </ul>
          <div className="border-t border-[#e9eaeb] px-5 py-6">
            <ul className="grid grid-cols-2 gap-x-4 gap-y-3 text-[16px] leading-6 font-semibold text-[#535862]">
              {[['Kontakt', '/o-nama#kontakt'], ['Eko-rizik uživo', '/eko-rizik'], ['GIS karta', '/mapa'], ['Pristup informacijama', '/o-nama#upit'], ['Natječaji', '/javni-pozivi'], ['Krizni prikaz', '/eko-rizik/krizni']].filter(([, h]) => linkAllowed(h, features)).map(([l, h]) => <li key={l}><Link href={h} className="hover:text-[#181d27]">{l}</Link></li>)}
            </ul>
            <div className="mt-6 flex flex-col gap-3">
              {eko && <Link href="/eko-rizik/prijava" className={`flex h-11 items-center justify-center gap-2 rounded-[8px] text-[16px] font-semibold ${primary}`}><MarkerPin04 size={20} />Prijavi ekološki incident</Link>}
              <Link href="/admin/prijava" className={`flex h-11 items-center justify-center gap-2 rounded-[8px] text-[16px] font-semibold ${alarm}`}><User01 size={20} />Prijava za službenike</Link>
            </div>
            {!orgName && <a href="tel:+38736551823" className="mt-5 flex items-center justify-center gap-2 text-[14px] font-medium text-[#535862]"><Phone01 size={16} />+387 36 551 823 · info@mtto.gov.ba</a>}
          </div>
        </div>
      </div>
    </>
  );
}
