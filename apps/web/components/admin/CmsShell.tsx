'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { DOC_SUBNAV, type SubLink } from '@/lib/docFolders';
import CommandPalette from './CommandPalette';
import NotificationBell from './NotificationBell';
import { can, getUser, hasFeature, isSignedIn, logout, refreshUser, type CmsUser, type Module } from '@/lib/adminApi';
import { AlertTriangle, Bus, ClipboardCheck, Globe04, MessageChatSquare, Announcement01, BarChartSquare02, Building07, ClockRewind, Folder, Image01, Inbox01, LinkExternal01, LogOut01, Map01, Menu02, SearchLg, Database01, ShieldTick, Users01, XClose, Ticket01, Compass03, LayoutAlt01, Mail01, Lock01, Calendar, Settings01, ChevronDown, ChevronLeftDouble, Pin02, Server01 } from '@untitledui/icons';

type Icon = React.FC<React.SVGProps<SVGSVGElement> & { size?: number }>;
type Item = { href: string; label: string; icon: Icon; perm?: Module; sub?: SubLink[]; keywords?: string; feature?: string; platform?: boolean };
type Group = { key: string; label?: string; items: Item[] };

/** Meni po oblastima (ADR 0033). Grupe se sklapaju; stanje se pamti u pregledniku. */
export const NAV: Group[] = [
  { key: 'pocetak', items: [
    { href: '/admin', label: 'Kontrolna ploča', icon: BarChartSquare02, perm: 'kontrolna', keywords: 'dashboard pocetna' },
    { href: '/admin/kalendar', label: 'Kalendar', icon: Calendar, perm: 'kalendar', keywords: 'dogadjaji sastanci rokovi' },
  ] },
  { key: 'sadrzaj', label: 'Objave i sadržaj', items: [
    { href: '/admin/objave', label: 'Objave i vijesti', icon: Announcement01, perm: 'objave', keywords: 'vijesti saopcenja' },
    { href: '/admin/pozivi', label: 'Javni pozivi', icon: Ticket01, perm: 'pozivi', keywords: 'konkursi grantovi' },
    { href: '/admin/konsultacije', label: 'Javne konsultacije', icon: MessageChatSquare, perm: 'objave' },
    { href: '/admin/zivotne-situacije', label: 'Životne situacije', icon: Compass03, perm: 'objave' },
    { href: '/admin/dokumenti', label: 'Dokumenti i propisi', icon: Folder, perm: 'dokumenti', sub: DOC_SUBNAV, keywords: 'zakoni pravilnici obrasci' },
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
    { href: '/admin/platforma', label: 'Institucije i moduli', icon: Server01, platform: true, keywords: 'tenant ministarstva katalog modula platforma' },
  ] },
];
export const ALL_ITEMS: Item[] = [...NAV.flatMap((g) => g.items), { href: '/admin/postavke', label: 'Postavke', icon: Settings01, keywords: 'profil zaposleni radne grupe obavijesti' }, { href: '/admin/postavke?tab=portal', label: 'Izgled portala', icon: LayoutAlt01, perm: 'portal', keywords: 'naslovna footer zaglavlje meni postavke' }, { href: '/admin/sigurnost', label: 'Sigurnost naloga', icon: ShieldTick, keywords: 'lozinka 2fa' }];

const LS = { pin: 'mtto_nav_pinned', closed: 'mtto_nav_closed', open: 'mtto_nav_open_sub' };
const ls = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch {} } };

export default function CmsShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<CmsUser | null>(null);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(true);
  const [hover, setHover] = useState(false);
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
    setPinned(ls.get(LS.pin) !== '0');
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
    setHover(false);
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

  if (isLogin) return <div className="cms-theme">{children}</div>;
  if (!ready) return <div className="cms-theme flex min-h-screen items-center justify-center text-[14px] text-[#525252]">Učitavanje…</div>;

  const active = (href: string) => (href === '/admin' ? path === '/admin' : path.startsWith(href));
  const name = user?.name ?? 'Urednik MTTO';
  const ini = name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const visible = (i: Item) => (i.platform ? !!user?.platformAdmin : !i.perm || !user?.permissions || can(user, i.perm)) && (!i.feature || hasFeature(user, i.feature));
  // akcentna boja: izbor korisnika, pa boja institucije (administrator platforme), pa tamnoplava portala
  const accent = user?.ui?.accent ?? user?.tenant?.theme?.cmsAccent ?? 'tamnoplava';
  // logo institucije; nova institucija bez logotipa dobija svoj kratki naziv, ne logo MTTO-a
  const logo = user?.tenant?.theme?.logo ?? (user?.tenant && user.tenant.id !== 'mtto' ? `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='160' height='36'><text x='0' y='25' font-family='Inter,Arial' font-size='18' font-weight='600' fill='#062343'>${user.tenant.shortName.replace(/[<&]/g, '')}</text></svg>`)}` : '/mtto-logo.svg');
  const groups = NAV.map((g) => ({ ...g, items: g.items.filter(visible) })).filter((g) => g.items.length);
  // rail = suženi meni (samo ikone) kad meni nije zakačen; širi se na prelaz mišem ili fokus
  const rail = !pinned && !hover && !open;
  const toggleGroup = (k: string) => { const n = closed.includes(k) ? closed.filter((x) => x !== k) : [...closed, k]; setClosed(n); ls.set(LS.closed, JSON.stringify(n)); };
  const toggleSub = (h: string) => { const n = subOpen.includes(h) ? subOpen.filter((x) => x !== h) : [...subOpen, h]; setSubOpen(n); ls.set(LS.open, JSON.stringify(n)); };
  const togglePin = () => { const n = !pinned; setPinned(n); setHover(false); ls.set(LS.pin, n ? '1' : '0'); };
  const item = (on: boolean) => `group flex items-center gap-3 rounded-[6px] py-1.5 text-[15px] leading-6 font-semibold transition-colors ${rail ? 'justify-center px-2' : 'px-3'} ${on ? 'bg-[#fafafa] text-[#262626]' : 'text-[#404040] hover:bg-[#fafafa] hover:text-[#262626]'}`;
  const settingsOn = path.startsWith('/admin/postavke') || path.startsWith('/admin/sigurnost');

  return (
    <div className={`cms-theme min-h-screen bg-white ${user?.ui?.density === 'compact' ? 'cms-compact' : ''} ${accent !== 'tamnoplava' ? `cms-accent-${accent}` : ''}`}>
      <aside onMouseEnter={() => !pinned && setHover(true)} onMouseLeave={() => !pinned && setHover(false)} onFocus={() => !pinned && setHover(true)}
        className={`fixed left-0 top-0 z-50 flex h-full flex-col border-r border-[#e5e5e5] bg-white transition-[width,transform] duration-200 ${open ? 'w-[296px] translate-x-0' : '-translate-x-full lg:translate-x-0'} ${rail ? 'lg:w-[68px]' : 'lg:w-[280px]'} ${!pinned && hover ? 'lg:shadow-[0_24px_48px_-12px_rgba(10,13,18,0.18)]' : ''}`} aria-label="Navigacija CMS-a">
        <div className={`flex items-center gap-2 pt-6 lg:pt-8 ${rail ? 'flex-col px-3' : 'px-5'}`}>
          <Link href="/admin" className="flex min-w-0 items-center" aria-label="MTTO CMS – kontrolna ploča">{rail ? <img src={logo} alt="" className="h-8 w-8 object-cover object-left" /> : <img src={logo} alt={user?.tenant?.shortName ?? 'Ministarstvo trgovine, turizma i zaštite okoliša HNK'} className="h-9 w-auto" />}</Link>
          {user?.tenant?.demo && !rail && <span className="ml-2 shrink-0 rounded-[6px] bg-[#fef0c7] px-1.5 py-0.5 text-[11px] font-semibold text-[#93370d]" title="Demo institucija: podaci nisu stvarni">DEMO</span>}
          <span className={rail ? '' : 'ml-auto flex items-center gap-0.5'}>
            <button type="button" onClick={() => setPalette(true)} className="rounded-[8px] p-2 text-[#737373] hover:bg-[#fafafa] hover:text-[#404040]" aria-label="Pretraga (Ctrl+K)" title="Pretraga (Ctrl+K)"><SearchLg size={20} /></button>
            <span className="hidden lg:inline-flex"><NotificationBell /></span>
            {!rail && <button type="button" onClick={togglePin} className="hidden rounded-[8px] p-2 text-[#737373] hover:bg-[#fafafa] hover:text-[#404040] lg:inline-flex" aria-pressed={pinned} aria-label={pinned ? 'Automatski sakrij meni' : 'Zakači meni'} title={pinned ? 'Automatski sakrij meni' : 'Zakači meni'}>{pinned ? <ChevronLeftDouble size={20} /> : <Pin02 size={20} />}</button>}
            {!rail && <button type="button" className="rounded-[8px] p-2 text-[#a3a3a3] hover:bg-[#fafafa] lg:hidden" onClick={() => setOpen(false)} aria-label="Zatvori meni"><XClose size={20} /></button>}
          </span>
        </div>
        <nav className={`mt-5 flex-1 overflow-y-auto overflow-x-hidden ${rail ? 'px-3' : 'px-4'}`}>
          {groups.map((g, gi) => {
            const shut = !!g.label && closed.includes(g.key);
            return (
              <div key={g.key} className={gi ? (rail ? 'mt-2 border-t border-[#f0f0f0] pt-2' : 'mt-3') : ''}>
                {g.label && !rail && (
                  <button type="button" onClick={() => toggleGroup(g.key)} aria-expanded={!shut} className="flex w-full items-center justify-between rounded-[6px] px-3 py-1 text-[12px] leading-[18px] font-semibold text-[#737373] hover:text-[#404040]">
                    {g.label}<ChevronDown size={16} className={`text-[#a3a3a3] transition-transform ${shut ? '-rotate-90' : ''}`} />
                  </button>
                )}
                {!shut && (
                  <ul className="flex flex-col gap-0.5">
                    {g.items.map((i) => {
                      const on = active(i.href);
                      const expanded = !!i.sub && subOpen.includes(i.href);
                      return (
                        <li key={i.href}>
                          <div className="flex items-center">
                            <Link href={i.href} onClick={() => setOpen(false)} aria-current={on ? 'page' : undefined} className={`${item(on)} min-w-0 flex-1`} title={rail ? i.label : undefined} aria-label={rail ? i.label : undefined}>
                              <i.icon size={20} className={`shrink-0 ${on ? 'text-[#737373]' : 'text-[#a3a3a3] group-hover:text-[#737373]'}`} />
                              {!rail && <span className="flex-1 truncate">{i.label}</span>}
                            </Link>
                            {i.sub && !rail && <button type="button" onClick={() => toggleSub(i.href)} aria-expanded={expanded} aria-label={`${expanded ? 'Sklopi' : 'Otvori'} podmeni: ${i.label}`} className="ml-0.5 rounded-[6px] p-1.5 text-[#a3a3a3] hover:bg-[#fafafa] hover:text-[#525252]"><ChevronDown size={16} className={`transition-transform ${expanded ? '' : '-rotate-90'}`} /></button>}
                          </div>
                          {expanded && !rail && <Suspense fallback={null}><SubNav links={i.sub!} onPick={() => setOpen(false)} /></Suspense>}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </nav>
        <div className={`flex flex-col gap-3 pb-6 pt-4 ${rail ? 'px-3' : 'px-4'}`}>
          <ul className="flex flex-col gap-0.5">
            <li><a href="/" target="_blank" rel="noopener" className={item(false)} title={rail ? 'Javni portal' : undefined}><LinkExternal01 size={20} className="shrink-0 text-[#a3a3a3]" />{!rail && <span className="flex-1">Javni portal</span>}</a></li>
            <li><Link href="/admin/postavke" aria-current={settingsOn ? 'page' : undefined} className={item(settingsOn)} title={rail ? 'Postavke' : undefined}><span className="relative shrink-0"><Settings01 size={20} className="text-[#a3a3a3]" />{rail && user && !user.mfaEnabled && <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-[#f79009]" />}</span>{!rail && <span className="flex-1">Postavke</span>}{!rail && user && !user.mfaEnabled && <span className="size-2 rounded-full bg-[#f79009]" aria-label="Dvofaktorska prijava nije uključena" title="Uključite dvofaktorsku prijavu" />}</Link></li>
          </ul>
          <div className={`relative flex items-center gap-3 rounded-[12px] ring-1 ring-inset ring-[#e5e5e5] ${rail ? 'justify-center p-1.5' : 'p-3'}`}>
            {user?.avatarId ? <img src={`/api/media/${user.avatarId}`} alt="" className="size-10 shrink-0 rounded-full object-cover ring-1 ring-black/10" /> : <span className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--br-50)] text-[14px] font-semibold text-[var(--br-600)] ring-1 ring-inset ring-black/10">{ini}<span className="absolute bottom-0 right-0 size-2.5 rounded-full bg-[#17b26a] ring-[1.5px] ring-white" /></span>}
            {!rail && <><span className="flex min-w-0 flex-1 flex-col"><span className="truncate text-[14px] leading-5 font-semibold text-[#171717]">{name}</span><span className="flex min-w-0 items-center gap-1.5 text-[14px] leading-5 text-[#525252]" title={user?.email}><span className="truncate">{user?.roleLabel ?? user?.email ?? 'Urednik'}</span><span className="shrink-0 rounded-full bg-[#ecfdf3] px-1.5 text-[11px] leading-4 font-medium text-[#067647] ring-1 ring-inset ring-[#abefc6]" title="Demo okruženje: demo zapisi se brišu prije puštanja u rad">Demo</span></span></span>
            <button type="button" onClick={async () => { await logout(); router.replace('/admin/prijava'); }} className="rounded-[6px] p-1.5 text-[#a3a3a3] hover:bg-[#fafafa] hover:text-[#d92d20]" title="Odjava" aria-label="Odjava"><LogOut01 size={20} /></button></>}
          </div>
        </div>
      </aside>
      {open && <div className="fixed inset-0 z-40 bg-[#0a0d12]/70 backdrop-blur-[2px] lg:hidden" onClick={() => setOpen(false)} />}

      <div className={`transition-[padding] duration-200 ${pinned ? 'lg:pl-[280px]' : 'lg:pl-[68px]'}`}>
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-[#e5e5e5] bg-white px-4 lg:hidden">
          <Link href="/admin"><img src={logo} alt={user?.tenant?.shortName ?? 'MTTO CMS'} className="h-8 w-auto" /></Link>{user?.tenant?.demo && <span className="ml-2 rounded-[6px] bg-[#fef0c7] px-1.5 py-0.5 text-[11px] font-semibold text-[#93370d]">DEMO</span>}
          <span className="flex items-center gap-1">
            <button type="button" className="rounded-[8px] p-2 text-[#737373] hover:bg-[#fafafa]" onClick={() => setPalette(true)} aria-label="Pretraga"><SearchLg size={22} /></button>
            <NotificationBell size={22} />
            <button type="button" className="rounded-[8px] p-2 text-[#737373] hover:bg-[#fafafa]" onClick={() => setOpen(true)} aria-label="Otvori meni"><Menu02 size={24} /></button>
          </span>
        </header>
        <main className="min-h-screen w-full bg-white"><div className="mx-auto max-w-[1600px] px-4 pb-12 pt-8 md:px-8">{children}</div></main>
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
    <ul className="mb-1 ml-[22px] mt-0.5 flex flex-col gap-0.5 border-l border-[#e5e5e5] pl-3">
      {links.map((l) => (
        <li key={l.key}>
          {l.group && <p className="px-2 pb-0.5 pt-2 text-[12px] leading-[18px] font-semibold text-[#737373]">{l.group}</p>}
          <Link href={l.href} onClick={onPick} aria-current={cur === l.key ? 'page' : undefined}
            className={`block truncate rounded-[6px] px-2 py-1 text-[14px] leading-5 font-medium ${cur === l.key ? 'bg-[#fafafa] text-[#262626]' : 'text-[#525252] hover:bg-[#fafafa] hover:text-[#262626]'}`}>{l.label}</Link>
        </li>
      ))}
    </ul>
  );
}
