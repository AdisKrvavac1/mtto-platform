'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { DOC_SUBNAV, type SubLink } from '@/lib/docFolders';
import CommandPalette from './CommandPalette';
import NotificationBell from './NotificationBell';
import { CmsTopbarContext } from '@mtto/ui/cms';
import { can, getUser, hasFeature, isSignedIn, logout, refreshUser, type CmsUser, type Module } from '@/lib/adminApi';
import { File06, Home02, AlertTriangle, AlertOctagon, Bus, ClipboardCheck, Globe04, MessageChatSquare, Announcement01, BarChartSquare02, Building07, ClockRewind, Folder, Image01, Inbox01, LinkExternal01, LogOut01, Map01, Menu02, SearchLg, Database01, ShieldTick, Users01, XClose, Ticket01, Compass03, LayoutAlt01, Mail01, Lock01, Calendar, Settings01, ChevronDown, Server01, ArrowUpRight } from '@untitledui/icons';

type Icon = React.FC<React.SVGProps<SVGSVGElement> & { size?: number }>;
type Item = { href: string; label: string; icon: Icon; perm?: Module; sub?: SubLink[]; keywords?: string; feature?: string; platform?: boolean };
type Group = { key: string; label?: string; items: Item[] };

/** Meni po oblastima (ADR 0033). Grupe se sklapaju; stanje se pamti u pregledniku. */
export const NAV: Group[] = [
  { key: 'pocetak', items: [
    { href: '/admin', label: 'Kontrolna ploča', icon: BarChartSquare02, perm: 'kontrolna', keywords: 'dashboard pocetna' },
    { href: '/admin/kalendar', label: 'Kalendar', icon: Calendar, perm: 'kalendar', keywords: 'dogadjaji sastanci rokovi' },
  ] },
  { key: 'sadrzaj', label: 'Sadržaj portala', items: [
    { href: '/admin/objave', label: 'Objave i vijesti', icon: Announcement01, perm: 'objave', keywords: 'vijesti saopcenja' },
    { href: '/admin/pozivi', label: 'Javni pozivi', icon: Ticket01, perm: 'pozivi', keywords: 'konkursi grantovi' },
    { href: '/admin/konsultacije', label: 'Javne konsultacije', icon: MessageChatSquare, perm: 'objave' },
    { href: '/admin/zivotne-situacije', label: 'Životne situacije', icon: Compass03, perm: 'objave' },
    { href: '/admin/dokumenti', label: 'Dokumenti i propisi', icon: Folder, perm: 'dokumenti', keywords: 'zakoni pravilnici obrasci' },
    { href: '/admin/multimedija', label: 'Multimedija', icon: Image01, perm: 'mediji', keywords: 'foto albumi slike' },
  ] },
  { key: 'resori', label: 'Registri i resori', items: [
    { href: '/admin/registri', label: 'Javni registri', icon: Database01, perm: 'registri', keywords: 'dozvole objekti vodici' },
    { href: '/admin/kontrolne-liste', label: 'Kontrolne liste', icon: ClipboardCheck, perm: 'registri', feature: 'trgovina', keywords: 'inspekcija samoprocjena' },
    { href: '/admin/mapa', label: 'Lokacije na karti', icon: Map01, perm: 'registri' },
    { href: '/admin/zasticena-podrucja', label: 'Zaštićena područja', icon: Globe04, perm: 'registri', feature: 'okolis', keywords: 'okolis granice' },
    { href: '/admin/red-voznje', label: 'Red vožnje', icon: Bus, perm: 'registri', feature: 'promet', keywords: 'promet linije autobus polasci stanice' },
    { href: '/admin/eko-rizik', label: 'Eko-rizik i prijave', icon: AlertTriangle, perm: 'eko', feature: 'okolis', keywords: 'pozari zagadjenje prijave' },
  ] },
  { key: 'gradjani', label: 'Građani', items: [
    { href: '/admin/predmeti', label: 'E-pisarnica', icon: Inbox01, perm: 'predmeti', keywords: 'predmeti zahtjevi' },
    { href: '/admin/pretplatnici', label: 'Pretplatnici', icon: Mail01, perm: 'pretplate', keywords: 'newsletter obavijesti' },
  ] },
  { key: 'portal', label: 'Portal', items: [
    { href: '/admin/resorni-odjeli', label: 'Resorni odjeli', icon: Building07, perm: 'portal', keywords: 'sektori o nama' },
  ] },
  { key: 'admin', label: 'Administracija', items: [
    { href: '/admin/korisnici', label: 'Korisnici i dnevnik', icon: Users01, perm: 'korisnici', keywords: 'uloge prava dnevnik' },
    { href: '/admin/zastita-podataka', label: 'Zaštita podataka', icon: Lock01, perm: 'zastita', keywords: 'gdpr licni podaci' },
    { href: '/admin/incidenti', label: 'Sigurnosni incidenti', icon: AlertOctagon, perm: 'zastita', keywords: 'incident propust povreda podataka agencija security' },
    { href: '/admin/platforma', label: 'Institucije i moduli', icon: Server01, platform: true, keywords: 'tenant ministarstva katalog modula platforma' },
  ] },
];
export const ALL_ITEMS: Item[] = [...NAV.flatMap((g) => g.items), { href: '/admin/postavke', label: 'Postavke', icon: Settings01, keywords: 'profil zaposleni radne grupe obavijesti' }, { href: '/admin/postavke?tab=portal', label: 'Izgled portala', icon: LayoutAlt01, perm: 'portal', keywords: 'naslovna footer zaglavlje meni postavke' }, { href: '/admin/sigurnost', label: 'Sigurnost naloga', icon: ShieldTick, keywords: 'lozinka 2fa' }];

const LS = { closed: 'mtto_nav_closed', open: 'mtto_nav_open_sub' };
/** Stare vrijednosti akcenta (prije redizajna) → novi akcenti iz Figme. */
const AKCENT: Record<string, string> = { tamnoplava: 'navy', plava: 'cijan', zelena: 'eko', ljubicasta: 'indigo', navy: 'navy', indigo: 'indigo', cijan: 'cijan', eko: 'eko', zlatna: 'zlatna' };
export const akcentOf = (v?: string | null) => AKCENT[v ?? ''] ?? 'indigo';
/** Tema: izbor korisnika; „sistem“ prati postavku uređaja. */
function useTema(pref?: string) {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    if (pref !== 'sistem') { setDark(pref === 'tamna'); return; }
    const m = window.matchMedia('(prefers-color-scheme: dark)');
    const f = () => setDark(m.matches); f(); m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, [pref]);
  return dark ? 'tamna' : 'svijetla';
}
const ls = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch {} } };

const BOTTOM: { href: string; label: string; icon: Icon; perm?: Module }[] = [
  { href: '/admin', label: 'Ploča', icon: Home02 },
  { href: '/admin/objave', label: 'Objave', icon: File06, perm: 'objave' },
  { href: '/admin/predmeti', label: 'Pisarnica', icon: Mail01, perm: 'predmeti' },
  { href: '/admin/eko-rizik', label: 'Prijave', icon: AlertTriangle, perm: 'eko' },
  { href: '/admin/registri', label: 'Registri', icon: Database01, perm: 'registri' },
];

export default function CmsShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const current = [...ALL_ITEMS].sort((a, b) => b.href.length - a.href.length).find((i) => (i.href === '/admin' ? path === '/admin' : path.startsWith(i.href)));
  const router = useRouter();
  const [user, setUser] = useState<CmsUser | null>(null);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [closed, setClosed] = useState<string[]>([]);
  const [subOpen, setSubOpen] = useState<string[]>([]);
  const [palette, setPalette] = useState(false);
  const isLogin = path === '/admin/prijava' || path === '/admin/aktivacija';

  useEffect(() => {
    if (isLogin) { setReady(true); return; }
    if (!isSignedIn()) { router.replace('/admin/prijava'); return; }
    setUser(getUser());
    setReady(true);
  }, [isLogin, router, path]);
  useEffect(() => {
    try { setClosed(JSON.parse(ls.get(LS.closed) ?? '[]')); setSubOpen(JSON.parse(ls.get(LS.open) ?? '[]')); } catch {}
  }, []);

  // uloga i prava sa servera pri otvaranju CMS-a (promjena uloge vrijedi bez ponovne prijave u drugom tabu)
  useEffect(() => { if (!isLogin && isSignedIn()) refreshUser().then(setUser).catch(() => {}); }, [isLogin]);
  useEffect(() => {
    const u = () => setUser(getUser());
    window.addEventListener('mtto-user', u);
    return () => window.removeEventListener('mtto-user', u);
  }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette(true); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);
  useEffect(() => {
    setMenu(false);
    // otvori grupu i podmeni stranice na koju se prešlo; strelica ih poslije može sklopiti
    const g = NAV.find((x) => x.items.some((i) => (i.href === '/admin' ? path === '/admin' : path.startsWith(i.href))));
    const it = g?.items.find((i) => i.sub && path.startsWith(i.href));
    if (g) setClosed((c) => { if (!c.includes(g.key)) return c; const n = c.filter((k) => k !== g.key); ls.set(LS.closed, JSON.stringify(n)); return n; });
    if (it) setSubOpen((o) => { if (o.includes(it.href)) return o; const n = [...o, it.href]; ls.set(LS.open, JSON.stringify(n)); return n; });
  }, [path]);

  // početna stranica po izboru korisnika, jednom po prijavi
  useEffect(() => {
    const sp = user?.ui?.startPage;
    if (!user || !sp || sp === '/admin' || path !== '/admin') return;
    try { if (sessionStorage.getItem('mtto_start_done')) return; sessionStorage.setItem('mtto_start_done', '1'); } catch { return; }
    router.replace(sp);
  }, [user, path, router]);

  const tema = useTema(user?.ui?.theme);
  const akcent = akcentOf(user?.ui?.accent ?? user?.tenant?.theme?.cmsAccent);
  const gustina = user?.ui?.density === 'compact' ? 'kompaktno' : 'udobno';
  const theme = { 'data-tema': tema, 'data-akcent': akcent, 'data-gustina': gustina } as const;
  if (isLogin) return <div className="cms-theme" {...theme} data-tema="svijetla">{children}</div>;
  if (!ready) return <div className="cms-theme flex min-h-screen items-center justify-center bg-cm-app text-[14px] text-cm-t2" {...theme}>Učitavanje…</div>;

  const active = (href: string) => (href === '/admin' ? path === '/admin' : path.startsWith(href));
  const name = user?.name ?? 'Urednik MTTO';
  const ini = name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const visible = (i: Item) => (i.platform ? !!user?.platformAdmin : !i.perm || !user?.permissions || can(user, i.perm)) && (!i.feature || hasFeature(user, i.feature));
  const short = user?.tenant?.shortName ?? 'MTTO';
  const groups = NAV.map((g) => ({ ...g, items: g.items.filter(visible) })).filter((g) => g.items.length);
  const toggleGroup = (k: string) => { const n = closed.includes(k) ? closed.filter((x) => x !== k) : [...closed, k]; setClosed(n); ls.set(LS.closed, JSON.stringify(n)); };
  const toggleSub = (h: string) => { const n = subOpen.includes(h) ? subOpen.filter((x) => x !== h) : [...subOpen, h]; setSubOpen(n); ls.set(LS.open, JSON.stringify(n)); };
  // C / Stavka menija: aktivna = pozadina „aktivno“ i tekst brenda
  const item = (on: boolean) => `group flex items-center gap-2.5 rounded-cm-k px-2.5 py-2 text-[14px] leading-5 transition-colors ${on ? 'bg-cm-akt font-semibold text-cm-tb' : 'font-medium text-cm-t1 hover:bg-cm-hover'}`;
  const settingsOn = path.startsWith('/admin/postavke') || path.startsWith('/admin/sigurnost');
  const avatar = (sz: number) => user?.avatarId ? <img src={`/api/media/${user.avatarId}`} alt="" className="shrink-0 rounded-full object-cover" style={{ width: sz, height: sz }} /> : <span className="flex shrink-0 items-center justify-center rounded-full bg-cm-brb text-[12px] font-semibold text-cm-tb" style={{ width: sz, height: sz }}>{ini}</span>;
  // Sažeti meni (samo ikone) na ekranima s vlastitom listom uz sadržaj, npr. spis predmeta (Figma „E-pisarnica · predmet“)
  const rail = /^\/admin\/predmeti\/(?!obrasci)[^/]+$/.test(path);
  const R = (c: string) => (rail ? c : '');
  const signOut = async () => { await logout(); router.replace('/admin/prijava'); };

  // C / Gornja traka (desni dio): pretraga ⌘K, obavijesti, korisnik — prikazuje je naslov stranice (PageTitle)
  const controls = (
    <>
      <button type="button" onClick={() => setPalette(true)} className="flex h-[var(--cm-visina-kontrola)] w-[260px] items-center gap-2 rounded-cm-k border border-cm-ob bg-cm-pov pl-3 pr-2.5 text-left text-[14px] text-cm-t3 hover:border-cm-obj" aria-label="Pretraga (Ctrl+K)">
        <SearchLg size={16} className="shrink-0 text-cm-i2" /><span className="flex-1 truncate">Pretraga</span><kbd className="rounded-[4px] border border-cm-ob bg-cm-pov2 px-1.5 text-[12px] leading-[18px] font-medium text-cm-t3">⌘K</kbd>
      </button>
      <NotificationBell boxed />
      <div className="relative">
        <button type="button" onClick={() => setMenu(!menu)} aria-haspopup="menu" aria-expanded={menu} className="flex h-[var(--cm-visina-kontrola)] items-center gap-2 rounded-cm-k border border-cm-ob bg-cm-pov pl-1.5 pr-3 hover:bg-cm-hover">
          {avatar(26)}<span className="max-w-[160px] truncate text-[14px] font-medium text-cm-t1">{name}</span><ChevronDown size={16} className="text-cm-i2" />
        </button>
        {menu && (
          <div role="menu" className="absolute right-0 top-[calc(100%+6px)] z-[60] w-[240px] overflow-hidden rounded-cm-c border border-cm-ob bg-cm-pov p-1.5 shadow-[0_12px_24px_-6px_rgba(0,0,0,0.18)]" onMouseLeave={() => setMenu(false)}>
            <p className="truncate px-2.5 pb-2 pt-1.5 text-[12px] text-cm-t3" title={user?.email}>{user?.email}</p>
            <Link role="menuitem" href="/admin/postavke" className="flex items-center gap-2.5 rounded-cm-k px-2.5 py-2 text-[14px] font-medium text-cm-t1 hover:bg-cm-hover"><Settings01 size={16} className="text-cm-i2" />Postavke</Link>
            <Link role="menuitem" href="/admin/sigurnost" className="flex items-center gap-2.5 rounded-cm-k px-2.5 py-2 text-[14px] font-medium text-cm-t1 hover:bg-cm-hover"><ShieldTick size={16} className="text-cm-i2" />Sigurnost naloga{user && !user.mfaEnabled && <span className="ml-auto size-2 rounded-full bg-cm-up" title="Uključite dvofaktorsku prijavu" />}</Link>
            <button role="menuitem" type="button" onClick={signOut} className="flex w-full items-center gap-2.5 rounded-cm-k px-2.5 py-2 text-left text-[14px] font-medium text-cm-er hover:bg-cm-er-bg"><LogOut01 size={16} />Odjava</button>
          </div>
        )}
      </div>
    </>
  );

  return (
    <div className="cms-theme min-h-screen bg-cm-app text-cm-t2 lg:p-5" {...theme}>
      <div className="flex min-h-screen bg-cm-okvir lg:h-[calc(100vh-40px)] lg:min-h-0 lg:overflow-hidden lg:rounded-cm-o lg:border lg:border-cm-ob">
        {/* C / Bočni meni */}
        <aside className={`fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col gap-0.5 border-r border-cm-ob bg-cm-pov px-3.5 pb-4 pt-5 transition-transform duration-200 lg:static lg:z-auto lg:w-[248px] lg:shrink-0 lg:translate-x-0 ${R('lg:!w-16 lg:!px-2.5')} ${open ? 'translate-x-0' : '-translate-x-full'}`} aria-label="Navigacija CMS-a">
          <div className={`flex items-center gap-2.5 px-2 pb-4 ${R('lg:justify-center lg:px-0')}`}>
            <Link href="/admin" className="flex min-w-0 items-center gap-2.5" aria-label={`${short} CMS – kontrolna ploča`}>
              <span className="flex size-[30px] shrink-0 items-center justify-center rounded-[8px] bg-cm-br text-[14px] font-semibold text-cm-tnb">{short.slice(0, 1)}</span>
              <span className={`truncate text-[18px] leading-7 font-semibold text-cm-t1 ${R('lg:hidden')}`}>{short} CMS</span>
            </Link>
            {user?.tenant?.demo && !rail && <span className="shrink-0 rounded-[4px] bg-cm-up-bg px-1.5 py-0.5 text-[12px] leading-[18px] font-semibold text-cm-up" title="Demo institucija: podaci nisu stvarni">Demo</span>}
            <button type="button" className="ml-auto rounded-cm-k p-1.5 text-cm-i2 hover:bg-cm-hover lg:hidden" onClick={() => setOpen(false)} aria-label="Zatvori meni"><XClose size={20} /></button>
          </div>
          <nav className="-mx-1 flex-1 overflow-y-auto px-1">
            {groups.map((g, gi) => {
              const shut = !!g.label && closed.includes(g.key);
              return (
                <div key={g.key} className={gi ? 'mt-3' : ''}>
                  {rail && gi > 0 && <div className="mx-2 mb-3 hidden h-px bg-cm-ob lg:block" />}
                  {g.label && (
                    <button type="button" onClick={() => toggleGroup(g.key)} aria-expanded={!shut} className={`group/g flex w-full items-center justify-between px-2.5 pb-1.5 pt-1 text-left text-[12px] leading-[18px] font-semibold uppercase tracking-[0.02em] text-cm-t3 hover:text-cm-t2 ${R('lg:hidden')}`}>
                      {g.label}<ChevronDown size={14} className={`opacity-0 transition group-hover/g:opacity-100 ${shut ? '-rotate-90 opacity-100' : ''}`} />
                    </button>
                  )}
                  {(!shut || rail) && (
                    <ul className="flex flex-col gap-0.5">
                      {g.items.map((i) => {
                        const on = active(i.href);
                        const expanded = !!i.sub && subOpen.includes(i.href);
                        return (
                          <li key={i.href}>
                            <div className="flex items-center">
                              <Link href={i.href} onClick={() => setOpen(false)} aria-current={on ? 'page' : undefined} title={rail ? i.label : undefined} className={`${item(on)} min-w-0 flex-1 ${R('lg:justify-center lg:px-0')}`}>
                                <i.icon size={18} className={`shrink-0 ${on ? 'text-cm-tb' : 'text-cm-i1'}`} />
                                <span className={`flex-1 truncate ${R('lg:sr-only')}`}>{i.label}</span>
                              </Link>
                              {i.sub && !rail && <button type="button" onClick={() => toggleSub(i.href)} aria-expanded={expanded} aria-label={`${expanded ? 'Sklopi' : 'Otvori'} podmeni: ${i.label}`} className="ml-0.5 rounded-[6px] p-1.5 text-cm-i2 hover:bg-cm-hover"><ChevronDown size={16} className={`transition-transform ${expanded ? '' : '-rotate-90'}`} /></button>}
                            </div>
                            {expanded && <Suspense fallback={null}><SubNav links={i.sub!} onPick={() => setOpen(false)} /></Suspense>}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
            <ul className="mt-3 flex flex-col gap-0.5">
              <li><Link href="/admin/postavke" onClick={() => setOpen(false)} aria-current={settingsOn ? 'page' : undefined} title={rail ? 'Postavke' : undefined} className={`${item(settingsOn)} ${R('lg:justify-center lg:px-0')}`}><Settings01 size={18} className={settingsOn ? 'text-cm-tb' : 'text-cm-i1'} /><span className={`flex-1 ${R('lg:sr-only')}`}>Postavke</span>{user && !user.mfaEnabled && <span className="size-2 rounded-full bg-cm-up" aria-label="Dvofaktorska prijava nije uključena" title="Uključite dvofaktorsku prijavu" />}</Link></li>
            </ul>
          </nav>
          {/* Kartica „Javni portal“ */}
          <div className={`mt-3 flex flex-col gap-2 rounded-[12px] bg-cm-akt p-3.5 ${R('lg:hidden')}`}>
            <p className="text-[14px] leading-5 font-semibold text-cm-t1">Javni portal</p>
            <p className="text-[12px] leading-[18px] text-cm-t2">Pogledajte kako izmjene izgledaju građanima.</p>
            <a href="/" target="_blank" rel="noopener" className="flex items-center justify-center gap-1.5 rounded-[6px] bg-cm-t1 px-3 py-2 text-[12px] leading-[18px] font-semibold text-cm-pov hover:opacity-90">Otvori portal<ArrowUpRight size={14} /></a>
          </div>
          <div className={`mt-3 flex items-center gap-2.5 border-t border-cm-ob px-2 pt-3 ${R('lg:justify-center lg:px-0')}`}>
            {avatar(32)}
            <span className={`flex min-w-0 flex-1 flex-col ${R('lg:hidden')}`}><span className="truncate text-[14px] leading-5 font-semibold text-cm-t1">{name}</span><span className="truncate text-[12px] leading-[18px] text-cm-t3" title={user?.email}>{user?.roleLabel ?? user?.email ?? 'Urednik'}</span></span>
            <button type="button" onClick={signOut} className={`rounded-[6px] p-1.5 text-cm-i2 hover:bg-cm-er-bg hover:text-cm-er ${R('lg:hidden')}`} title="Odjava" aria-label="Odjava"><LogOut01 size={18} /></button>
          </div>
        </aside>
        {open && <div className="fixed inset-0 z-40 bg-cm-overlay/60 backdrop-blur-[2px] lg:hidden" onClick={() => setOpen(false)} />}

        <div className="flex min-w-0 flex-1 flex-col lg:overflow-y-auto">
          <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-cm-ob bg-cm-pov px-4 lg:hidden">
            <button type="button" className="-ml-1.5 rounded-cm-k p-2 text-cm-i1 hover:bg-cm-hover" onClick={() => setOpen(true)} aria-label="Otvori meni"><Menu02 size={22} /></button>
            <span className="min-w-0 truncate text-[18px] leading-7 font-semibold text-cm-t1">{current?.label ?? `${short} CMS`}</span>
            <span className="ml-auto flex items-center gap-1">
              <button type="button" className="rounded-cm-k p-2 text-cm-i1 hover:bg-cm-hover" onClick={() => setPalette(true)} aria-label="Pretraga"><SearchLg size={20} /></button>
              <NotificationBell size={20} />
            </span>
          </header>
          <main className="w-full flex-1"><div className="mx-auto max-w-[1600px] px-4 pb-28 pt-4 md:px-7 md:pt-6 lg:pb-12">
            <CmsTopbarContext.Provider value={controls}>{children}</CmsTopbarContext.Provider>
          </div></main>
          {/* C / Donja navigacija (mobilni): najčešći moduli + „Više“ otvara bočni meni */}
          <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-cm-ob bg-cm-pov pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Brza navigacija">
            {BOTTOM.filter((b) => !b.perm || !user?.permissions || can(user, b.perm)).slice(0, 4).map((b) => {
              const on = b.href === '/admin' ? path === '/admin' : path.startsWith(b.href);
              return (
                <Link key={b.href} href={b.href} aria-current={on ? 'page' : undefined} className={`flex flex-col items-center gap-0.5 pb-2 pt-2 text-[11px] leading-4 font-medium ${on ? 'text-cm-tb font-semibold' : 'text-cm-t2'}`}>
                  <span className={`flex h-7 w-12 items-center justify-center rounded-full ${on ? 'bg-cm-akt' : ''}`}><b.icon size={20} /></span>{b.label}
                </Link>
              );
            })}
            <button type="button" onClick={() => setOpen(true)} className="flex flex-col items-center gap-0.5 pb-2 pt-2 text-[11px] leading-4 font-medium text-cm-t2"><span className="flex h-7 w-12 items-center justify-center"><Menu02 size={20} /></span>Više</button>
          </nav>
        </div>
      </div>
      {palette && <CommandPalette items={ALL_ITEMS.filter(visible)} onClose={() => setPalette(false)} onGo={(h) => { setPalette(false); setOpen(false); router.push(h); }} />}
    </div>
  );
}

/** Podmeni aktivne stavke (npr. mape dokumenata); aktivna stavka se određuje po parametrima adrese. */
function SubNav({ links, onPick }: { links: SubLink[]; onPick: () => void }) {
  const sp = useSearchParams();
  const cur = sp.get('mapa') ? `mapa=${sp.get('mapa')}` : sp.get('filter') ? `filter=${sp.get('filter')}` : '';
  return (
    <ul className="mb-1 ml-[22px] mt-0.5 flex flex-col gap-0.5 border-l border-cm-ob pl-3">
      {links.map((l) => (
        <li key={l.key}>
          {l.group && <p className="px-2 pb-0.5 pt-2 text-[12px] leading-[18px] font-semibold text-cm-t3">{l.group}</p>}
          <Link href={l.href} onClick={onPick} aria-current={cur === l.key ? 'page' : undefined}
            className={`block truncate rounded-[6px] px-2 py-1 text-[13px] leading-5 font-medium ${cur === l.key ? 'bg-cm-akt text-cm-tb' : 'text-cm-t2 hover:bg-cm-hover hover:text-cm-t1'}`}>{l.label}</Link>
        </li>
      ))}
    </ul>
  );
}
