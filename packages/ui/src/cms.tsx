'use client';
import Link from 'next/link';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createContext, useContext } from 'react';
import { AlertCircle, ArrowDown, ArrowUp, CheckCircle, ChevronDown, ChevronLeft, ChevronRight, Menu01 } from '@untitledui/icons';
import { CountUp } from './portal';

type Icon = React.FC<React.SVGProps<SVGSVGElement> & { size?: number }>;
const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/* ───────── CMS dizajn sistem (Figma 368:64210 „CMS — redizajn, Opcija 1“) ─────────
   Boje dolaze iz tokena teme (--cm-*, svijetla/tamna), veličine iz gustine (Udobno/Kompaktno), akcent iz data-akcent. */
export const input = 'w-full h-[var(--cm-visina-kontrola)] px-3 py-1.5 rounded-cm-k bg-cm-pov border border-cm-ob text-cm-t1 text-[14px] leading-5 placeholder:text-cm-t3 focus:outline-none focus:border-cm-fok focus:ring-[3px] focus:ring-[var(--br-ring)] disabled:bg-cm-pov2 disabled:text-cm-t3 [&:is(textarea)]:h-auto';
const btnBase = 'inline-flex items-center justify-center gap-1.5 h-[var(--cm-visina-kontrola)] px-[14px] rounded-cm-k text-[14px] leading-5 font-semibold whitespace-nowrap transition-colors disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--br-ring2)] [&_svg]:size-4 [&_svg]:shrink-0';
/** C / Dugme: Primarno (jedna glavna radnja na ekranu), Sekundarno, Tercijarno, Opasno. */
export const btnPrimary = `${btnBase} bg-cm-br text-cm-tnb hover:bg-cm-brh`;
export const btnSecondary = `${btnBase} bg-cm-pov text-cm-t1 border border-cm-obj hover:bg-cm-hover [&_svg]:text-cm-i1`;
export const btnTertiary = `${btnBase} text-cm-tb hover:bg-cm-akt`;
export const btnGreen = btnPrimary;
export const btnDanger = `${btnBase} bg-cm-er text-white hover:opacity-90 [[data-tema=tamna]_&]:text-cm-app`;
export const iconBtn = 'inline-flex size-[var(--cm-visina-kontrola)] items-center justify-center rounded-cm-k text-cm-i1 hover:bg-cm-hover [&_svg]:size-[18px]';

/* C / Red tabele i ćelija tabele */
export const th = 'px-3 py-[var(--cm-padding-red)] text-left text-[12px] leading-[18px] font-semibold text-cm-t3 bg-cm-pov2 border-b border-cm-ob whitespace-nowrap';
export const td = 'px-3 py-[var(--cm-padding-red)] text-[14px] leading-5 text-cm-t2 border-b border-cm-ob align-middle';
export const tr = 'hover:bg-cm-hover transition-colors [&:last-child>td]:border-b-0';

/* C / Oznaka statusa */
const BADGE = {
  gray: 'bg-cm-ne-bg text-cm-ne', brand: 'bg-cm-lj-bg text-cm-tb', success: 'bg-cm-ok-bg text-cm-ok',
  warning: 'bg-cm-up-bg text-cm-up', error: 'bg-cm-er-bg text-cm-er', blue: 'bg-cm-in-bg text-cm-in',
} as const;
export type Tone = keyof typeof BADGE;
export function Badge({ children, tone = 'gray', dot, size = 'sm', className = '' }: { children: ReactNode; tone?: Tone; dot?: boolean; size?: 'sm' | 'md'; className?: string }) {
  return <span className={cx('inline-flex items-center gap-1.5 rounded-full font-semibold whitespace-nowrap', size === 'sm' ? 'py-[3px] pl-2 pr-[9px] text-[12px] leading-[18px]' : 'px-2.5 py-1 text-[14px] leading-5', BADGE[tone], className)}>{dot && <span className="size-1.5 shrink-0 rounded-full bg-current" />}{children}</span>;
}

/** Ikona u pločici (zamjena za Untitled „featured icon“): blijeda brend pozadina, ikona u boji brenda ili statusa. */
export function FeaturedIcon({ icon: I, size = 'lg', tone = 'brand' }: { icon: Icon; size?: 'md' | 'lg' | 'xl'; tone?: 'modern' | 'brand' | 'error' | 'warning' | 'success'; ripple?: boolean }) {
  const box = { md: 'size-9 rounded-[8px]', lg: 'size-11 rounded-[10px]', xl: 'size-12 rounded-[12px]' }[size];
  const t = { modern: 'bg-cm-pov2 text-cm-i1 border border-cm-ob', brand: 'bg-cm-akt text-cm-tb', error: 'bg-cm-er-bg text-cm-er', warning: 'bg-cm-up-bg text-cm-up', success: 'bg-cm-ok-bg text-cm-ok' }[tone];
  return <span className={cx('inline-flex shrink-0 items-center justify-center', box, t)}><I size={{ md: 18, lg: 20, xl: 24 }[size]} /></span>;
}

/* ───────── C / Gornja traka: naslov stranice lijevo, pretraga, obavijesti i korisnik desno (dolaze iz ljuske) ───────── */
export const CmsTopbarContext = createContext<ReactNode>(null);
/** C / Gornja traka. `list`: na mobilnom naslov je već u zaglavlju aplikacije, pa se ovdje sakriva (ostaje za čitače ekrana). */
export function PageTitle({ kicker, title, children, crumbs, badge, id, list }: { kicker: string; title: string; children?: ReactNode; crumbs?: string[]; badge?: ReactNode; id?: string; list?: boolean }) {
  const controls = useContext(CmsTopbarContext);
  const sub = crumbs ? kicker : null;
  return (
    <div className={cx('mb-[var(--cm-razmak-sekcija)] flex flex-col gap-4', list && !children && 'max-lg:mb-0')}>
      <div className={cx('flex items-start gap-3', list && 'max-lg:sr-only')}>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5"><h1 className="truncate text-[22px] leading-8 font-semibold text-cm-t1 lg:text-[24px]">{title}</h1>{badge}{id && <Badge>ID {id}</Badge>}</div>
          {(sub || (!crumbs && kicker && kicker !== title)) && <p className="mt-0.5 text-[14px] leading-5 text-cm-t3 max-lg:hidden">{sub ?? kicker}</p>}
        </div>
        {controls && <div className="hidden shrink-0 items-center gap-3 lg:flex">{controls}</div>}
      </div>
      {children && <div className="btn-row flex flex-wrap items-center gap-2.5">{children}</div>}
    </div>
  );
}

/** Uvodno zaglavlje kontrolne ploče ("Welcome back, …"). */
export function WelcomeHeader({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) {
  return <PageTitle kicker={sub ?? ''} title={title}>{actions}</PageTitle>;
}

/* ───────── Kartice ───────── */
/** Panel: površina, obrub, radijus kartice (gustina). */
export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`bg-cm-pov rounded-cm-c border border-cm-ob ${className}`}>{children}</div>;
}

/** Zaglavlje kartice (Figma: naslov + podnaslov u paddingu kartice, bez razdjelnika), akcije desno. */
export function CardHeader({ title, badge, description, actions, menu = false }: { title: ReactNode; badge?: ReactNode; description?: ReactNode; actions?: ReactNode; menu?: boolean }) {
  return (
    <div className="flex flex-col gap-3 p-[var(--cm-padding-kartica)] pb-3 md:flex-row md:items-end md:justify-between [&+table]:border-t [&+table]:border-cm-ob [&+div>table]:border-t [&+div>table]:border-cm-ob">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2"><h2 className="text-[16px] leading-6 font-semibold text-cm-t1">{title}</h2>{badge}</div>
        {description && <p className="mt-0.5 text-[14px] leading-5 text-cm-t3">{description}</p>}
      </div>
      {/* menu: zadržano radi kompatibilnosti; dugme s tri tačke se ne prikazuje dok nema stvarnih radnji */}
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
}

/** Metrička kartica (Untitled "Metric item" s trendom i sparkline grafom). */
export function MetricCard({ title, value, trend, trendLabel = 'prošli mjesec', spark, href, icon, footer, wide }: { title: string; value: ReactNode; trend?: number | null; trendLabel?: string; spark?: number[]; href?: string; icon?: Icon; footer?: ReactNode; wide?: boolean }) {
  const up = (trend ?? 0) >= 0;
  const body = (
    <>
      <div className="flex items-center justify-between gap-2"><h3 className="text-[14px] leading-5 font-medium text-cm-t2">{title}</h3>{icon && (() => { const I = icon; return <I size={18} className="shrink-0 text-cm-i2" />; })()}</div>
      <div className="mt-2.5 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[26px] leading-[34px] font-semibold tracking-[-0.6px] text-cm-t1 md:text-[30px] md:leading-[38px]">{typeof value === 'string' || typeof value === 'number' ? <CountUp value={value} /> : value}</p>
          {trend != null && (
            <p className="mt-2.5 flex flex-wrap items-center gap-x-1.5 text-[12px] leading-[18px] font-medium text-cm-t3">
              <span className={`flex items-center gap-0.5 ${up ? 'text-cm-ok' : 'text-cm-er'}`}>{up ? <ArrowUp size={12} /> : <ArrowDown size={12} />}{Math.abs(trend)}%</span>vs {trendLabel}
            </p>
          )}
          {footer && <div className="mt-2.5 text-[12px] leading-[18px] font-medium text-cm-t3">{footer}</div>}
        </div>
        {spark && spark.length > 1 && <span className="hidden sm:block"><Sparkline data={spark} up={up} /></span>}
      </div>
    </>
  );
  const long = wide ?? (title.length > 24 || (typeof footer === 'string' && footer.length > 34) || String(value).length > 8);
  const cls = (long ? 'col-span-2 sm:col-span-1 ' : '') + 'flex min-w-0 flex-col rounded-cm-c border border-cm-ob bg-cm-pov p-[var(--cm-padding-kartica)]';
  return href ? <Link href={href} className={`${cls} transition-colors hover:border-cm-obj`}>{body}</Link> : <div className={cls}>{body}</div>;
}

export function Sparkline({ data, up = true, w = 112, h = 56 }: { data: number[]; up?: boolean; w?: number; h?: number }) {
  const max = Math.max(...data), min = Math.min(...data), r = max - min || 1;
  const pts = data.map((v, i) => [(i / (data.length - 1)) * w, h - 4 - ((v - min) / r) * (h - 8)]);
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const c = up ? 'var(--cm-uspjeh-tekst)' : 'var(--cm-greska-tekst)';
  const id = `sp${up ? 'u' : 'd'}${data.length}${Math.round(data[0] * 10)}`;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="shrink-0" aria-hidden>
      <defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={c} stopOpacity=".18" /><stop offset="1" stopColor={c} stopOpacity="0" /></linearGradient></defs>
      <path d={`${d} L${w},${h} L0,${h} Z`} fill={`url(#${id})`} />
      <path d={d} fill="none" stroke={c} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

/** Stupčasti graf (Untitled "Bar chart" – brand nijanse, naslagani stupci). */
export function BarChart({ labels, series, height = 220 }: { labels: string[]; series: { name: string; data: number[]; color: string }[]; height?: number }) {
  const totals = labels.map((_, i) => series.reduce((s, x) => s + (x.data[i] || 0), 0));
  const max = Math.max(1, ...totals);
  const ticks = [1, 0.75, 0.5, 0.25, 0].map((t) => Math.round(max * t));
  return (
    <div>
      <div className="flex gap-3">
        <div className="flex flex-col justify-between pb-6 text-right text-[12px] leading-[18px] text-cm-t2" style={{ height }}>{ticks.map((t, i) => <span key={i}>{t}</span>)}</div>
        <div className="relative min-w-0 flex-1">
          <div className="absolute inset-x-0 top-0 flex flex-col justify-between" style={{ height: height - 24 }}>{ticks.map((_, i) => <span key={i} className="h-px bg-cm-hover" />)}</div>
          <div className="relative flex items-end justify-between gap-1 sm:gap-2" style={{ height: height - 24 }}>
            {labels.map((l, i) => (
              <div key={l} className="group relative flex h-full flex-1 flex-col-reverse items-center" title={`${l}: ${totals[i]}`}>
                {series.map((s) => <span key={s.name} className="w-full max-w-[32px] first:rounded-b-[2px] last:rounded-t-[6px]" style={{ height: `${((s.data[i] || 0) / max) * 100}%`, background: s.color }} />)}
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between gap-1 sm:gap-2">{labels.map((l, i) => <span key={l} className={`min-w-0 flex-1 truncate text-center text-[12px] leading-[18px] text-cm-t2 ${labels.length > 6 && i % 2 ? "max-sm:invisible" : ""}`}>{l}</span>)}</div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-4">{series.map((s) => <span key={s.name} className="flex items-center gap-2 text-[14px] text-cm-t2"><span className="size-2 rounded-full" style={{ background: s.color }} />{s.name}</span>)}</div>
    </div>
  );
}

/** Untitled "Button group" (segmentirani filter). */
export function ButtonGroup<T extends string>({ items, value, onChange }: { items: { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="inline-flex max-w-full gap-0.5 overflow-x-auto overflow-y-hidden overscroll-x-contain rounded-cm-k bg-cm-hover p-0.5 [scrollbar-width:none]" role="group">
      {items.map((it, i) => (
        <button key={it.value} type="button" onClick={() => onChange(it.value)} aria-pressed={value === it.value}
          className={`flex h-[calc(var(--cm-visina-kontrola)-4px)] items-center gap-2 whitespace-nowrap rounded-[calc(var(--cm-radius-kontrola)-2px)] px-3 text-[14px] leading-5 font-semibold ${value === it.value ? 'bg-cm-pov text-cm-t1 shadow-[0_1px_2px_rgba(0,0,0,0.08)]' : 'text-cm-t2 hover:text-cm-t1'}`}>
          {it.label}
        </button>
      ))}
    </div>
  );
}

/** Untitled "Tabs – underline". */
export function Tabs<T extends string>({ items, value, onChange }: { items: { value: T; label: ReactNode; count?: number }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="-mx-4 flex min-w-0 gap-2 overflow-x-auto overflow-y-hidden overscroll-x-contain px-4 [scrollbar-width:none] lg:mx-0 lg:gap-5 lg:px-0" role="tablist">
      {items.map((it) => {
        const on = value === it.value;
        return (
          <button key={it.value} role="tab" type="button" aria-selected={on} onClick={(e) => { onChange(it.value); e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' }); }}
            className={cx('flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[14px] leading-5 max-lg:rounded-full max-lg:border max-lg:py-1.5 max-lg:pl-3 max-lg:pr-1.5 lg:border-b-2 lg:px-0.5 lg:py-2.5',
              on ? 'font-semibold max-lg:border-cm-t1 max-lg:bg-cm-t1 max-lg:text-cm-pov lg:border-cm-br lg:text-cm-tb' : 'border-cm-ob font-medium text-cm-t2 hover:text-cm-t1 max-lg:bg-cm-pov max-lg:text-cm-t1')}>
            {it.label}{it.count != null && <span className={cx('rounded-full px-1.5 py-px text-[12px] leading-[18px] font-semibold', on ? 'bg-cm-ne-bg text-cm-ne max-lg:bg-white/20 max-lg:text-cm-pov' : 'bg-cm-ne-bg text-cm-ne')}>{it.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Alatna traka liste: tabovi lijevo, filteri i radnje desno (Figma „Alatna traka“).
 *  Mobilni: pretraga iznad tabova (pilule), filteri skriveni, glavna radnja kao traka iznad donje navigacije. */
export function Toolbar({ tabs, children, search, mobileAction }: { tabs?: ReactNode; children?: ReactNode; search?: ReactNode; mobileAction?: ReactNode }) {
  return (
    <>
      {search && <div className="mb-3 lg:hidden">{search}</div>}
      <div className="mb-[var(--cm-razmak-sekcija)] flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="min-w-0 flex-1">{tabs}</div>
        {children && <div className={cx('flex-wrap items-center gap-3 [&_select]:w-auto [&_select]:min-w-[170px]', mobileAction ? 'hidden lg:flex' : 'flex')}>{children}</div>}
      </div>
      {mobileAction && <div className="fixed inset-x-0 bottom-[calc(60px+env(safe-area-inset-bottom))] z-20 bg-gradient-to-t from-cm-okvir via-cm-okvir/90 to-transparent px-4 pb-3 pt-4 lg:hidden [&>*]:w-full">{mobileAction}</div>}
    </>
  );
}

/** Pretraga u listi (C / Pretraga, mobilna varijanta: puna širina, bez prečice). */
export function SearchInput({ value, onChange, placeholder = 'Pretraži naslove' }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <label className="relative block"><span className="sr-only">{placeholder}</span>
      <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-cm-i2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="m21 21-4.35-4.35M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z" /></svg>
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={cx(input, 'pl-9')} />
    </label>
  );
}

/** Mobilna kartica zapisa (lista umjesto tabele ispod lg). */
export function MobileCard({ href, top, title, meta, children }: { href?: string; top?: ReactNode; title: ReactNode; meta?: ReactNode; children?: ReactNode }) {
  const body = (
    <>
      {top && <div className="flex flex-wrap items-center gap-2 text-[12px] leading-[18px] text-cm-t3">{top}</div>}
      <p className="text-[16px] leading-6 font-semibold text-cm-t1">{title}</p>
      {meta && <div className="flex flex-wrap items-center gap-3 text-[12px] leading-[18px] text-cm-t3">{meta}</div>}
      {children}
    </>
  );
  const cls = 'flex flex-col gap-2 rounded-cm-c border border-cm-ob bg-cm-pov p-4';
  return href ? <Link href={href} className={cx(cls, 'hover:border-cm-obj')}>{body}</Link> : <div className={cls}>{body}</div>;
}

/** Kartica s tabelom (Figma „Tabela objava“): zaglavlje na povrsina-2, redovi s obrubom, podnožje s paginacijom. */
export function TableCard({ children, footer, className = '', mobile }: { children: ReactNode; footer?: ReactNode; className?: string; mobile?: ReactNode }) {
  return (
    <>
    {mobile && <div className="flex flex-col gap-3 lg:hidden">{mobile}</div>}
    <div className={cx('overflow-hidden rounded-cm-c border border-cm-ob bg-cm-pov', !!mobile && 'max-lg:hidden', className)}>
      <div className="overflow-x-auto">{children}</div>
      {footer && <div className="border-t border-cm-ob px-4 py-3">{footer}</div>}
    </div>
    </>
  );
}

/** C / Paginacija: redova po stranici lijevo, „Stranica x od y“ sa strelicama desno. */
export function Pagination({ page, pages, onPage, perPage, onPerPage, options = [10, 25, 50] }: { page: number; pages: number; onPage: (p: number) => void; perPage?: number; onPerPage?: (n: number) => void; options?: number[] }) {
  const arrow = 'inline-flex size-7 items-center justify-center rounded-[6px] text-cm-i1 hover:bg-cm-hover disabled:opacity-35 disabled:hover:bg-transparent';
  return (
    <div className="flex items-center justify-between gap-3">
      {perPage != null && onPerPage ? (
        <label className="flex items-center gap-2 text-[14px] leading-5 text-cm-t2"><span className="hidden sm:inline">Redova po stranici</span>
          <span className="relative"><select value={perPage} onChange={(e) => onPerPage(Number(e.target.value))} className="h-8 appearance-none rounded-[6px] border border-cm-obj bg-cm-pov py-0 pl-2.5 pr-7 text-[14px] font-medium text-cm-t1">{options.map((o) => <option key={o}>{o}</option>)}</select><ChevronDown size={14} className="pointer-events-none absolute right-2 top-[9px] text-cm-i2" /></span>
        </label>
      ) : <span />}
      <div className="flex items-center gap-2">
        <button type="button" className={arrow} disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Prethodna stranica"><ChevronLeft size={18} /></button>
        <span className="text-[14px] leading-5 font-medium text-cm-t1 tabular-nums">Stranica {page} od {pages}</span>
        <button type="button" className={arrow} disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Sljedeća stranica"><ChevronRight size={18} /></button>
      </div>
    </div>
  );
}

/** C / Dropdown meni s akcijama reda (opasna akcija odvojena razdjelnikom). */
export type MenuItem = { label: string; icon?: Icon; onClick?: () => void; href?: string; external?: boolean; danger?: boolean; hidden?: boolean };
export function RowMenu({ items, label = 'Radnje' }: { items: MenuItem[]; label?: string }) {
  const [pos, setPos] = useState<React.CSSProperties | null>(null);
  const open = !!pos;
  const setOpen = (v: boolean) => { if (!v) setPos(null); };
  const ref = useRef<HTMLDivElement>(null);
  // meni je „fixed“ da ga ne odsiječe kartica tabele; iznad dugmeta kad je pri dnu ekrana
  const toggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (pos) return setPos(null);
    const r = e.currentTarget.getBoundingClientRect();
    const up = r.bottom + 240 > window.innerHeight;
    setPos({ position: 'fixed', right: window.innerWidth - r.right, ...(up ? { bottom: window.innerHeight - r.top + 4 } : { top: r.bottom + 4 }) });
  };
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setPos(null); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setPos(null); };
    const off = () => setPos(null);
    document.addEventListener('mousedown', close); document.addEventListener('keydown', esc); window.addEventListener('scroll', off, true); window.addEventListener('resize', off);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); window.removeEventListener('scroll', off, true); window.removeEventListener('resize', off); };
  }, [open]);
  const shown = items.filter((i) => !i.hidden);
  const safe = shown.filter((i) => !i.danger), danger = shown.filter((i) => i.danger);
  const item = (i: MenuItem) => {
    const cls = cx('flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-left text-[14px] leading-5 font-medium hover:bg-cm-hover', i.danger ? 'text-cm-er [&_svg]:text-cm-er' : 'text-cm-t1 [&_svg]:text-cm-i2');
    const body = <>{i.icon && <i.icon size={16} />}{i.label}</>;
    if (i.href) return i.external ? <a key={i.label} href={i.href} target="_blank" rel="noopener" role="menuitem" className={cls} onClick={() => setOpen(false)}>{body}</a> : <Link key={i.label} href={i.href} role="menuitem" className={cls} onClick={() => setOpen(false)}>{body}</Link>;
    return <button key={i.label} type="button" role="menuitem" className={cls} onClick={() => { setOpen(false); i.onClick?.(); }}>{body}</button>;
  };
  return (
    <div ref={ref} className="relative inline-flex">
      <button type="button" className={iconBtn} aria-haspopup="menu" aria-expanded={open} aria-label={label} onClick={toggle}><Menu01 /></button>
      {open && (
        <div role="menu" style={pos!} className="z-50 flex w-[240px] flex-col gap-0.5 rounded-[10px] border border-cm-ob bg-cm-pov p-1.5 shadow-[0_12px_16px_-4px_rgba(10,13,18,0.08),0_4px_6px_-2px_rgba(10,13,18,0.03)]">
          {safe.map(item)}
          {safe.length > 0 && danger.length > 0 && <div className="my-0.5 h-px bg-cm-ob" />}
          {danger.map(item)}
        </div>
      )}
    </div>
  );
}

/** Kartica s naslovom unutar paddinga (Figma: „Sadržaj“, „Objava“, „Vrsta i resor“…), bez razdjelnika ispod zaglavlja. */
export function Panel({ title, sub, actions, children, className = '' }: { title?: ReactNode; sub?: ReactNode; actions?: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <section className={cx('flex min-w-0 flex-col gap-4 rounded-cm-c border border-cm-ob bg-cm-pov p-[var(--cm-padding-kartica)]', className)}>
      {(title || actions) && (
        <div className="flex items-end gap-3">
          <div className="min-w-0 flex-1">{title && <h2 className="text-[16px] leading-6 font-semibold text-cm-t1">{title}</h2>}{sub && <p className="text-[14px] leading-5 text-cm-t3">{sub}</p>}</div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

/** Prekidač (toggle) s labelom i opisom. */
export function Switch({ checked, onChange, label, hint, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; hint?: ReactNode; disabled?: boolean }) {
  return (
    <label className={cx('flex items-start gap-3', disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer')}>
      <span className="min-w-0 flex-1"><span className="block text-[14px] leading-5 font-semibold text-cm-t1">{label}</span>{hint && <span className="block text-[12px] leading-[18px] text-cm-t3">{hint}</span>}</span>
      <input type="checkbox" role="switch" className="peer sr-only" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span aria-hidden className={cx('relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition-colors peer-focus-visible:ring-4 peer-focus-visible:ring-[var(--br-ring)]', checked ? 'bg-cm-br' : 'bg-cm-obj')}>
        <span className={cx('absolute top-0.5 size-4 rounded-full bg-white shadow-sm transition-transform', checked ? 'translate-x-[18px]' : 'translate-x-0.5')} />
      </span>
    </label>
  );
}

/** Polje forme po Figmi: labela iznad, pomoćni tekst ispod. */
export function FormField({ label, hint, children, required, count }: { label: ReactNode; hint?: ReactNode; children: ReactNode; required?: boolean; count?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[14px] leading-5 font-medium text-cm-t1">{label}{required && <span className="text-cm-t1">*</span>}</span>
      {children}
      {(hint || count) && <span className="flex justify-between gap-3 text-[12px] leading-[18px] text-cm-t3"><span>{count ?? hint}</span>{count && hint && <span>{hint}</span>}</span>}
    </div>
  );
}

export const btnSm = 'inline-flex h-8 items-center justify-center gap-1.5 rounded-[6px] px-3 text-[12px] leading-[18px] font-semibold [&_svg]:size-4 disabled:opacity-45';

/** C / Modal: ikona, naslov, opis, sadržaj i dugmad (Figma „Dodijeli referenta“). */
export function Modal({ open, onClose, icon: I, title, sub, children, actions }: { open: boolean; onClose: () => void; icon?: Icon; title: string; sub?: ReactNode; children?: ReactNode; actions?: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <>
      <div className="fixed inset-0 z-[55] bg-cm-overlay/50 backdrop-blur-[1px]" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label={title} className="fixed left-1/2 top-1/2 z-[56] flex w-[calc(100%-32px)] max-w-[440px] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-[16px] border border-cm-ob bg-cm-pov p-6 shadow-[0_24px_48px_-12px_rgba(10,13,18,0.18)]">
        <div className="flex items-start gap-3">
          {I && <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-cm-in-bg text-cm-in"><I size={20} /></span>}
          <div className="min-w-0 flex-1"><h2 className="text-[18px] leading-7 font-semibold text-cm-t1">{title}</h2>{sub && <p className="mt-0.5 text-[14px] leading-5 text-cm-t2">{sub}</p>}</div>
          <button type="button" onClick={onClose} className="-mr-1 -mt-1 rounded-[6px] p-1.5 text-cm-i2 hover:bg-cm-hover" aria-label="Zatvori"><svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg></button>
        </div>
        {children}
        {actions && <div className="btn-row flex justify-end gap-2.5">{actions}</div>}
      </div>
    </>
  );
}

/** C / Potvrdni okvir (odabir redova). */
export const checkbox = 'size-[18px] cursor-pointer rounded-[4px] border-cm-obj bg-cm-pov text-[var(--cm-brend-primarna)] focus:ring-[var(--br-ring)]';

/** Untitled "Empty state". */
export function EmptyState({ icon, title, children, action }: { icon: Icon; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <FeaturedIcon icon={icon} size="lg" />
      <p className="mt-4 text-[16px] leading-6 font-semibold text-cm-t1">{title}</p>
      {children && <p className="mt-1 max-w-[352px] text-[14px] leading-5 text-cm-t2">{children}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function Avatar({ name, size = 40, online }: { name: string; size?: number; online?: boolean }) {
  const ini = name.split(/\s+/).map((w) => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center rounded-full bg-cm-brb font-semibold text-cm-tb" style={{ width: size, height: size, fontSize: size * 0.4 }}>
      {ini}{online && <span className="absolute bottom-0 right-0 size-2.5 rounded-full bg-cm-ok ring-[1.5px] ring-[var(--cm-pozadina-povrsina)]" />}
    </span>
  );
}

export function ProgressBar({ value, color = 'var(--cm-brend-primarna)' }: { value: number; color?: string }) {
  return <div className="h-1.5 w-full overflow-hidden rounded-full bg-cm-brb"><div className="h-full rounded-full" style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: color }} /></div>;
}

export const F2Badge = () => <Badge tone="brand" dot>Faza 2</Badge>;

export function Field({ label, hint, children, required }: { label: string; hint?: string; children: ReactNode; required?: boolean }) {
  return (
    <label className="block space-y-1.5">
      <span className="flex items-center justify-between gap-2 text-[14px] leading-5 font-medium text-cm-t1">
        <span>{label}{required && <span className="text-cm-er"> *</span>}</span>
        {hint && <span className="font-normal text-cm-t3">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

export function StatusChip({ status }: { status: string }) {
  const map: Record<string, [Tone, string]> = {
    OBJAVLJENO: ['success', 'Objavljeno'], NACRT: ['gray', 'Nacrt'], ZAKAZANO: ['brand', 'Zakazano'],
    NA_ODOBRENJU: ['blue', 'Na odobrenju'], VRACENO: ['error', 'Vraćeno na doradu'], POVUCENO: ['error', 'Povučeno'],
    ZAPRIMLJEN: ['blue', 'Zaprimljen'], U_OBRADI: ['warning', 'U obradi'], RIJESEN: ['success', 'Riješen'], VAZECA: ['success', 'Važeća'], U_OBNOVI: ['warning', 'U obnovi'], ISTEKLA: ['error', 'Istekla'], VAZECI: ['success', 'Važeći'], ARHIVIRAN: ['gray', 'Arhiviran'], STAVLJEN_VAN_SNAGE: ['warning', 'Van snage'], ZAMIJENJEN: ['gray', 'Zamijenjen'],
  };
  const [tone, label] = map[status] ?? ['gray', status];
  return <Badge tone={tone} dot>{label}</Badge>;
}

export function Toast({ msg, kind = 'ok', onDone }: { msg: string | null; kind?: 'ok' | 'err'; onDone: () => void }) {
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(onDone, 3500);
    return () => clearTimeout(t);
  }, [msg, onDone]);
  if (!msg) return null;
  return (
    <div role="status" className="fixed bottom-6 right-6 z-[60] flex max-w-[400px] items-start gap-3 rounded-cm-c border border-cm-ob bg-cm-pov p-3.5 pr-5 shadow-[0_12px_24px_-6px_rgba(0,0,0,0.18)]">
      <FeaturedIcon icon={kind === 'ok' ? CheckCircle : AlertCircle} tone={kind === 'ok' ? 'success' : 'error'} size="md" />
      <span className="pt-2 text-[14px] leading-5 font-semibold text-cm-t1">{msg}</span>
    </div>
  );
}

export function useToast() {
  const [state, setState] = useState<{ msg: string | null; kind: 'ok' | 'err' }>({ msg: null, kind: 'ok' });
  return {
    ok: (msg: string) => setState({ msg, kind: 'ok' }),
    err: (msg: string) => setState({ msg, kind: 'err' }),
    node: <Toast msg={state.msg} kind={state.kind} onDone={() => setState((s) => ({ ...s, msg: null }))} />,
  };
}
