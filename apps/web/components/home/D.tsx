/* Pravac D (Figma „Novi dizajn MTTO — finalni“ 276:64210): zajednički dijelovi javnog portala.
   Navy akcent (--br-* = navy skala), žuta herzeg-gold i cijan neretva-cyan kao naglasci. */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowRight } from '@untitledui/icons';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
/** Kontejner 1280 px; na 1440 px margine 80 px kao u Figmi. */
export const dwrap = 'mx-auto w-full max-w-[1440px] px-3 lg:px-20';
export const GOLD = 'var(--mtto-institution-herzeg-gold)';
export const CYAN = 'var(--mtto-institution-neretva-cyan)';

const base = 'inline-flex items-center justify-center gap-2 rounded-[6px] font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--br-ring2)]';
/** Pravac D / Dugme: sm 36, md 40, lg 52. */
export const dbtn = {
  sm: `${base} h-9 px-3.5 text-[14px] leading-5`,
  md: `${base} h-10 px-4 text-[14px] leading-5`,
  lg: `${base} h-[52px] px-[22px] text-[16px] leading-6`,
  primary: 'bg-[var(--br-700)] text-white hover:bg-[var(--br-600)]',
  secondary: 'border border-[#d4d4d4] bg-white text-[var(--br-700)] hover:bg-[var(--br-25)]',
  gold: 'bg-[var(--mtto-institution-herzeg-gold)] text-[var(--br-900)] hover:brightness-95',
  darkOutline: 'border border-[var(--br-300)] bg-transparent text-white hover:bg-white/10',
};

/** Naslov sekcije: nadnaslov 13/semibold, naslov 36/44, opis 16; akcije desno, poravnate dolje. */
export function DHead({ eyebrow, title, text, actions, dark, eyebrowColor }: { eyebrow?: string; title: ReactNode; text?: ReactNode; actions?: ReactNode; dark?: boolean; eyebrowColor?: string }) {
  return (
    <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
      <div className="flex max-w-[880px] flex-col gap-3">
        {eyebrow && <p className="text-[13px] leading-5 font-semibold" style={{ color: eyebrowColor ?? (dark ? GOLD : 'var(--br-600)') }}>{eyebrow}</p>}
        <h2 className={cx('text-[30px] leading-[38px] font-semibold tracking-[-0.02em] md:text-[36px] md:leading-[44px]', dark ? 'text-white' : 'text-[#171717]')}>{title}</h2>
        {text && <p className={cx('max-w-[640px] text-[16px] leading-6', dark ? 'text-[var(--br-200)]' : 'text-[#525252]')}>{text}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-3">{actions}</div>}
    </div>
  );
}

export function Arrow() { return <ArrowRight size={16} aria-hidden />; }

/** Žuti banner „Status predmeta“ (Figma 286:68246 desktop, 286:68264 mobilni). */
/** Žuti banner „Status predmeta“ (Figma 08b). Tekstovi i ikona dolaze iz Izgleda portala na naslovnoj; ostale stranice koriste zadano. */
export function StatusBanner({ title = 'Status predmeta', text = 'Unesite broj predmeta i pogledajte u kojoj je fazi vaš zahtjev — bez poziva i dolaska na šalter.', textShort = 'Unesite broj predmeta i pogledajte u kojoj je fazi vaš zahtjev.', placeholder = 'Broj predmeta', button = 'Provjeri status', icon }: { title?: string; text?: string; textShort?: string; placeholder?: string; button?: string; icon?: ReactNode } = {}) {
  return (
    <section className="bg-[var(--mtto-institution-herzeg-gold)]">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-4 px-3 py-8 lg:flex-row lg:items-center lg:justify-between lg:gap-8 lg:px-20 lg:py-10">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-5">
          <div className="flex items-center gap-3.5 lg:contents">
            <span className="flex size-[46px] shrink-0 items-center justify-center rounded-[12px] bg-[var(--br-900)] text-[var(--mtto-institution-herzeg-gold)] lg:size-[52px] lg:rounded-[16px]" aria-hidden>
              {icon ?? <svg viewBox="0 0 24 24" className="size-[22px] lg:size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M8 13h8M8 17h5" /></svg>}
            </span>
            <h2 className="text-[24px] leading-8 font-semibold text-[var(--br-900)] lg:hidden">{title}</h2>
          </div>
          <div className="flex flex-col gap-1"><h2 className="hidden text-[24px] leading-8 font-semibold text-[var(--br-900)] lg:block">{title}</h2><p className="text-[16px] leading-6 font-medium text-[var(--br-900)]"><span className="lg:hidden">{textShort || text}</span><span className="hidden lg:inline">{text}</span></p></div>
        </div>
        <form action="/e-usluge/status" className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-3">
          <label className="sr-only" htmlFor="status-broj">{placeholder}</label>
          <input id="status-broj" name="broj" placeholder={placeholder} className="h-12 w-full min-w-0 rounded-[6px] border-0 bg-white px-4 text-[16px] leading-6 text-[#171717] placeholder:text-[#525252] lg:w-[280px] lg:px-[18px]" />
          <button className={cx(dbtn.lg, dbtn.primary, 'w-full lg:h-10 lg:w-auto lg:px-4 lg:text-[14px] lg:leading-5')}>{button}<ArrowRight size={18} aria-hidden /></button>
        </form>
      </div>
    </section>
  );
}

/** Graf u kartici okoliša (Figma: 24 stupca 7 px, razmak 4, visina 88, zadnji cijan). */
export function Bars({ values, labels }: { values: (number | null)[]; labels: string[] }) {
  const max = Math.max(1, ...values.map((v) => v ?? 0));
  return (
    <>
      <div className="flex h-[88px] items-end gap-1" aria-hidden>
        {values.map((v, i) => <span key={i} className="min-w-0 flex-1 rounded-[3px]" style={{ height: `${Math.max(4, ((v ?? 0) / max) * 83)}px`, background: i === values.length - 1 ? CYAN : 'var(--br-100)' }} />)}
      </div>
      <div className="flex justify-between text-[12px] leading-[18px] font-medium text-[#737373]">{labels.map((l, i) => <span key={i}>{l}</span>)}</div>
    </>
  );
}

/** Pravac D / Kartica okoliša (Health): r24, p24, razmak 16; vrijednost 48/60. */
export function EkoCard({ icon, title, when, label, value, unit, pill, pillTone, bars, labels, source, href, active }: { icon: ReactNode; title: string; when: string; label: string; value: ReactNode; unit?: string; pill: string; pillTone: 'ok' | 'warn' | 'err' | 'gray'; bars: (number | null)[]; labels: string[]; source: string; href: string; active?: boolean }) {
  const tone = { ok: 'bg-[#ecfdf3] text-[#067647]', warn: 'bg-[#fffaeb] text-[#b54708]', err: 'bg-[#fef3f2] text-[#b42318]', gray: 'bg-[#f5f5f5] text-[#525252]' }[pillTone];
  const dot = { ok: 'bg-[#17b26a]', warn: 'bg-[#f79009]', err: 'bg-[#f04438]', gray: 'bg-[#a3a3a3]' }[pillTone];
  return (
    <Link href={href} scroll={!href.startsWith('?')} aria-current={active ? 'true' : undefined} className={cx('flex w-[300px] shrink-0 snap-start flex-col gap-4 rounded-[24px] bg-white p-6 ring-inset transition-shadow hover:ring-1 hover:ring-[var(--br-300)] lg:w-auto', active && '!ring-2 !ring-[var(--br-700)]')}>
      <span className="flex items-center gap-2"><span className="text-[var(--br-600)]">{icon}</span><span className="flex-1 text-[16px] leading-6 font-semibold text-[var(--br-600)]">{title}</span><span className="text-[14px] leading-5 font-medium text-[#737373]">{when}</span></span>
      <span className="flex flex-col gap-0.5"><span className="text-[12px] leading-[18px] font-semibold text-[#737373]">{label}</span><span className="flex items-baseline gap-1.5"><span className="text-[48px] leading-[60px] font-semibold text-[#171717]">{value}</span>{unit && <span className="text-[18px] leading-7 font-semibold text-[#737373]">{unit}</span>}</span></span>
      <span className={cx('inline-flex items-center gap-1.5 self-start rounded-[6px] px-2.5 py-1 text-[12px] leading-[18px] font-semibold', tone)}><span className={cx('size-2 rounded-full', dot)} />{pill}</span>
      <Bars values={bars} labels={labels} />
      <span className="text-[12px] leading-[18px] text-[#737373]">{source}</span>
    </Link>
  );
}

/** Kartica brze veze (Figma: ikona + zelena oznaka, naslov, opis, podnožje s meta podatkom i linkom). */
export function LinkCard({ icon, tag, tagTone = 'success', title, text, meta, cta, href }: { icon: ReactNode; tag?: string; tagTone?: 'success' | 'gray' | 'warning' | 'brand'; title: string; text: ReactNode; meta?: ReactNode; cta: string; href: string }) {
  const tone = { success: 'bg-[#dcfae6] text-[#067647]', gray: 'bg-[#f5f5f5] text-[#525252]', warning: 'bg-[#fef0c7] text-[#93370d]', brand: 'bg-[var(--br-50)] text-[var(--br-700)]' }[tagTone];
  return (
    <div className="flex flex-col rounded-[16px] border border-[#e5e5e5] bg-white p-6">
      <span className="flex items-start justify-between gap-3"><span className="flex size-10 items-center justify-center rounded-[8px] bg-[var(--br-50)] text-[var(--br-700)]">{icon}</span>{tag && <span className={cx('inline-flex items-center gap-1.5 rounded-[4px] px-2 py-0.5 text-[11px] leading-4 font-semibold uppercase tracking-[0.06em]', tone)}><span aria-hidden className="size-1.5 bg-current" />{tag}</span>}</span>
      <h3 className="mt-5 text-[18px] leading-7 font-semibold text-[#171717]">{title}</h3>
      <p className="mt-1 flex-1 text-[14px] leading-5 text-[#525252]">{text}</p>
      <span className="mt-5 flex items-center justify-between gap-3 border-t border-[#e5e5e5] pt-4 text-[13px]"><span className="flex items-center gap-1.5 text-[#525252]">{meta}</span><Link href={href} className="inline-flex shrink-0 items-center gap-1 font-semibold text-[var(--br-700)] hover:underline">{cta}<svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M7 17 17 7M7 7h10v10" /></svg></Link></span>
    </div>
  );
}

/** Info traka (plavi okvir s ikonom i). */
export function InfoNote({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cx('flex items-start gap-3 rounded-[10px] border border-[var(--br-100)] bg-white px-4 py-3.5 text-[14px] leading-5 text-[var(--br-800)]', className)}>
      <svg viewBox="0 0 24 24" className="mt-px size-5 shrink-0 text-[var(--br-700)]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" /></svg>
      <span>{children}</span>
    </p>
  );
}


/* ───────── Figma 1:1 osnova (desktop 1440 / mobilni 390) ───────── */
export type Act = { label: string; href: string; v?: 'primary' | 'secondary' | 'gold' | 'outlineDark'; arrow?: boolean; external?: boolean };
const ACT_V = { primary: dbtn.primary, secondary: dbtn.secondary, gold: dbtn.gold, outlineDark: 'border border-[var(--br-300)] bg-[var(--br-700)] text-white hover:bg-white/10' };
/** Pravac D / Dugme: size md (40) ili lg (52). */
export function Btn({ a, size = 'md', className }: { a: Act; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const cls = cx(dbtn[size], ACT_V[a.v ?? 'secondary'], className);
  const body = <>{a.label}{a.arrow && <ArrowRight size={size === 'lg' ? 20 : 16} aria-hidden />}</>;
  return a.external || /^(https?:|mailto:|tel:|\/api\/)|\/izvoz|\/csv|\.(csv|ics|json)(\?|$)/.test(a.href) ? <a href={a.href} className={cls} {...(a.external ? { target: '_blank', rel: 'noopener' } : {})}>{body}</a> : <Link href={a.href} className={cls}>{body}</Link>;
}
const primFirst = (acts: Act[]) => [...acts].sort((x, y) => Number(['primary', 'gold'].includes(y.v ?? '')) - Number(['primary', 'gold'].includes(x.v ?? '')));
/** Mobilna dugmad sekcije: puna širina, 40 px (Figma 12/2026), primarno prvo. */
export function MobileActs({ acts, className }: { acts?: Act[]; className?: string }) {
  if (!acts?.length) return null;
  return <div className={cx('flex flex-col gap-2.5 lg:hidden', className)}>{primFirst(acts).map((a) => <Btn key={a.label} a={a} size="md" className="w-full" />)}</div>;
}
/** Sekcija: pozadina, 112/80 (desktop) i 56/20 (mobilni); zaglavlje + sadržaj + mobilna dugmad. */
export function Sec({ id, bg = 'bg-white', dark, eyebrow, title, text, acts, children, className, gap = 'gap-7 lg:gap-12' }: { id?: string; bg?: string; dark?: boolean; eyebrow?: string; title?: ReactNode; text?: ReactNode; acts?: Act[]; children?: ReactNode; className?: string; gap?: string }) {
  return (
    <section id={id} className={cx('scroll-mt-24', bg, className)}>
      <div className={cx('mx-auto flex w-full max-w-[1440px] flex-col px-3 py-14 lg:px-20 lg:py-[112px]', gap)}>
        {title && <SHead eyebrow={eyebrow} title={title} text={text} acts={acts} dark={dark} />}
        {children}
        <MobileActs acts={acts} />
      </div>
    </section>
  );
}
/** Naslov sekcije (Figma „Naslov sekcije“): lijevo 620 px, akcije desno (samo desktop). */
export function SHead({ eyebrow, title, text, acts, dark }: { eyebrow?: string; title: ReactNode; text?: ReactNode; acts?: Act[]; dark?: boolean }) {
  return (
    <div className="flex items-end justify-between gap-8">
      <div className="flex max-w-[620px] flex-col gap-2.5 lg:gap-3.5">
        {eyebrow && <p className={cx('text-[14px] leading-5 font-semibold', dark ? 'text-[var(--mtto-institution-herzeg-gold)]' : 'text-[var(--br-600)]')}>{eyebrow}</p>}
        <h2 className={cx('text-[30px] leading-[38px] font-semibold lg:text-[36px] lg:leading-[44px]', dark ? 'text-white' : 'text-[#171717]')}>{title}</h2>
        {text && <p className={cx('text-[16px] leading-6 lg:text-[18px] lg:leading-7', dark ? 'text-[var(--br-200)]' : 'text-[#525252]')}>{text}</p>}
      </div>
      {acts?.length ? <div className="hidden shrink-0 gap-3 lg:flex">{acts.map((a) => <Btn key={a.label} a={a} />)}</div> : null}
    </div>
  );
}
/** Okvir fotografije: slika ili Figma placeholder (navy 50, obrub 200, ikona). */
export function Photo({ src, alt = '', className, dark }: { src?: string | null; alt?: string; className?: string; dark?: boolean }) {
  return src
    ? <span className={cx('block overflow-hidden', className)}><img src={src} alt={alt} loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" /></span>
    : <span aria-hidden className={cx('flex items-center justify-center border border-dashed', dark ? 'border-[#5479a8] bg-[var(--br-600)] text-[var(--br-200)]' : 'border-[var(--br-200)] bg-[var(--br-50)] text-[#5479a8]', className)}><svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-5-5L5 21" /></svg></span>;
}
/** Red kartica: na mobilnom horizontalni scroll (širina kartice), na desktopu mreža. */
export function Scroll({ children, cols = 'lg:grid-cols-4', gap = 'gap-3 lg:gap-4', dots = 0 }: { children: ReactNode; cols?: string; gap?: string; dots?: number }) {
  return (
    <div className="flex flex-col gap-7">
      <div className={cx('-mx-3 flex snap-x snap-mandatory scroll-px-3 overflow-x-auto px-3 [scrollbar-width:none] lg:mx-0 lg:grid lg:overflow-visible lg:px-0', cols, gap)}>{children}</div>
      {dots > 1 && <div aria-hidden className="flex gap-1.5 lg:hidden">{Array.from({ length: dots }, (_, i) => <span key={i} className={cx('h-1.5 rounded-[3px]', i === 0 ? 'w-5 bg-[var(--br-700)]' : 'w-1.5 bg-[var(--br-200)]')} />)}</div>}
    </div>
  );
}
/** Oznaka vrste (Figma „Marker“ oznaka 11 px, verzal, kvadratna tačka). */
export function Mark({ children, solid }: { children: ReactNode; solid?: boolean }) {
  return solid
    ? <span className="inline-flex h-6 items-center rounded-[6px] bg-[var(--br-700)] px-2.5 text-[12px] leading-[18px] font-semibold text-white">{children}</span>
    : <span className="inline-flex h-6 items-center gap-1.5 rounded-[4px] border border-[var(--br-100)] bg-[var(--br-50)] pl-2 pr-[9px] text-[11px] leading-4 font-semibold uppercase tracking-[0.06em] text-[var(--br-700)]"><span className="size-1.5 bg-[var(--br-700)]" />{children}</span>;
}

/* ───────── Podstranice (Figma: sekcije 96/80 desktop, 56/20 mobilni; „D / Naslov sekcije“ 840 px) ───────── */
/** Sekcija podstranice. `acts` desno od naslova (desktop); na mobilnom ispod naslova: jedno dugme ostaje md, više dugmadi puna širina. */
export function Sub({ id, bg = 'bg-white', dark, eyebrow, title, text, acts, children, className, gap = 'gap-6 lg:gap-10', mobileFull }: { id?: string; bg?: string; dark?: boolean; eyebrow?: string; title?: ReactNode; text?: ReactNode; acts?: Act[]; children?: ReactNode; className?: string; gap?: string; mobileFull?: boolean }) {
  return (
    <section id={id} className={cx('scroll-mt-24', bg, className)}>
      <div className={cx('mx-auto flex w-full max-w-[1440px] flex-col px-3 py-14 lg:px-20 lg:py-24', gap)}>
        {title && (
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex max-w-[840px] flex-col gap-3">
              {eyebrow && <p className={cx('text-[14px] leading-5 font-semibold', dark ? 'text-[var(--mtto-institution-herzeg-gold)]' : 'text-[var(--br-600)]')}>{eyebrow}</p>}
              <h2 className={cx('text-[30px] leading-[38px] font-semibold lg:text-[36px] lg:leading-[44px]', dark ? 'text-white' : 'text-[#171717]')}>{title}</h2>
              {text && <p className={cx('text-[16px] leading-6 lg:text-[18px] lg:leading-7', dark ? 'text-[var(--br-200)]' : 'text-[#525252]')}>{text}</p>}
            </div>
            {acts?.length ? (
              <>
                <div className="hidden shrink-0 gap-3 lg:flex">{acts.map((a) => <Btn key={a.label} a={a} />)}</div>
                {acts.length === 1 && !mobileFull ? <div className="lg:hidden"><Btn a={acts[0]} /></div> : <MobileActs acts={acts} className="gap-3" />}
              </>
            ) : null}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}
/** D / Napomena (info traka). */
export function Note({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cx('flex items-start gap-3.5 rounded-[12px] border border-[var(--br-100)] bg-[var(--br-25)] px-5 py-4 text-[16px] leading-6 text-[var(--br-700)]', className)}>
      <svg viewBox="0 0 24 24" className="mt-0.5 size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" /></svg>
      <span>{children}</span>
    </p>
  );
}
/** D / Vijest — red (sličica 96×72, oznaka, datum, naslov). */
export function NewsRow({ href, img, tag, date, title }: { href: string; img?: string | null; tag: ReactNode; date: string; title: string }) {
  return (
    <Link href={href} className="group flex gap-3.5 border-t border-[#e5e5e5] py-4">
      <Photo src={img} className="h-[72px] w-24 shrink-0 rounded-[10px] !border-0" />
      <span className="flex min-w-0 flex-col gap-1.5"><span className="flex flex-wrap items-center gap-2">{tag}<span className="text-[12px] leading-[18px] font-medium text-[#737373]">{date}</span></span><span className="text-[16px] leading-6 font-semibold text-[#171717] group-hover:text-[var(--br-700)]">{title}</span></span>
    </Link>
  );
}

/** D / Kartica usluge (Figma 335:103941): p28, razmak 20, r20; značka 46, zelena oznaka, naslov 20/30, opis, podnožje. */
export function ServiceCard({ icon, tag, tagTone = 'success', title, text, meta, cta, href }: { icon: ReactNode; tag?: string; tagTone?: 'success' | 'gray' | 'warning' | 'brand'; title: string; text: ReactNode; meta?: ReactNode; cta?: string; href?: string }) {
  const tone = { success: 'border-[#c7e6d3] bg-[#e6f4ec] text-[#0f5533]', gray: 'border-[#e5e5e5] bg-[#fafafa] text-[#404040]', warning: 'border-[#fedf89] bg-[#fffaeb] text-[#93370d]', brand: 'border-[var(--br-100)] bg-[var(--br-50)] text-[var(--br-700)]' }[tagTone];
  return (
    <div className="flex flex-col gap-5 rounded-[20px] border border-[#e5e5e5] bg-white p-7">
      <span className="flex items-start justify-between gap-3"><span className="flex size-[46px] items-center justify-center rounded-[12px] bg-[var(--br-50)] text-[var(--br-700)]">{icon}</span>{tag && <span className={cx('inline-flex items-center gap-1.5 rounded-[4px] border py-1 pl-2 pr-[9px] text-[11px] leading-[14px] font-semibold uppercase tracking-[0.06em]', tone)}><span aria-hidden className="size-1.5 bg-current" />{tag}</span>}</span>
      <span className="flex flex-col gap-2"><h3 className="text-[20px] leading-[30px] font-semibold text-[#171717]">{title}</h3><div className="text-[16px] leading-6 text-[#525252]">{text}</div></span>
      {(meta || cta) && <span className="mt-auto flex items-center justify-between gap-3 border-t border-[#e5e5e5] pt-4 text-[14px] leading-5"><span className="flex items-center gap-1.5 font-medium text-[#525252]"><svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>{meta}</span>{cta && href && <Link href={href} className="inline-flex shrink-0 items-center gap-1.5 font-semibold text-[var(--br-700)] hover:underline">{cta}<svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M7 17 17 7M7 7h10v10" /></svg></Link>}</span>}
    </div>
  );
}

/** D / Statistika (Figma: bijela, obrub #d4d4d4, r16, p20/24; vrijednost 30/38, oznaka 14/500). */
export function Stats({ items, cols = 'lg:grid-cols-4', dark }: { items: [ReactNode, string][]; cols?: string; dark?: boolean }) {
  return (
    <dl className={cx('grid grid-cols-2 gap-3 lg:gap-6', cols)}>
      {items.map(([v, l]) => (
        <div key={l} className={cx('flex min-w-0 flex-col-reverse justify-end gap-1 rounded-[16px] px-6 py-5', dark ? '' : 'border border-[#d4d4d4] bg-white')}>
          <dt className={cx('text-[14px] leading-5 font-medium', dark ? 'text-[var(--br-200)]' : 'text-[#525252]')}>{l}</dt>
          <dd className={cx('truncate text-[30px] leading-[38px] font-semibold', dark ? 'text-white' : 'text-[#171717]')}>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
/** D / Kartica registra (tamna): značka 46, naslov 20/30, opis, podnožje meta + Pretraži. */
export function RegCard({ icon, title, text, meta, href, cta = 'Pretraži' }: { icon: ReactNode; title: string; text: ReactNode; meta: ReactNode; href: string; cta?: string }) {
  return (
    <Link href={href} className="group flex flex-col gap-6 rounded-[20px] border border-[var(--br-600)] bg-[var(--br-700)] p-7 transition-colors hover:border-[var(--mtto-institution-herzeg-gold)] hover:bg-[var(--br-600)]">
      <span className="flex size-[46px] items-center justify-center rounded-[12px] bg-[var(--br-600)] text-[var(--mtto-institution-herzeg-gold)]">{icon}</span>
      <span className="text-[20px] leading-[30px] font-semibold text-white">{title}</span>
      <span className="text-[14px] leading-5 text-[var(--br-200)]">{text}</span>
      <span className="mt-auto flex items-center justify-between border-t border-[var(--br-600)] pt-4 text-[14px] leading-5"><span className="font-medium text-[var(--br-300)]">{meta}</span><span className="inline-flex items-center gap-1.5 font-semibold text-[var(--mtto-institution-herzeg-gold)]">{cta}<svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M7 17 17 7M7 7h10v10" /></svg></span></span>
    </Link>
  );
}
/** Pravac D / Kartica vijesti (fotografija 200, oznaka + datum, naslov 18/28, opis 14). */
export function NewsCard({ href, img, tag, date, title, text }: { href: string; img?: string | null; tag: ReactNode; date: string; title: string; text?: string | null }) {
  return (
    <Link href={href} className="group flex flex-col gap-4">
      <span className="relative block"><Photo src={img} className="h-[200px] rounded-[16px] border border-[var(--br-200)]" />
        <span aria-hidden className="absolute inset-0 rounded-[16px] bg-[var(--br-900)] opacity-0 transition-opacity group-hover:opacity-30" />
        <span className="absolute left-4 top-4 hidden items-center gap-1.5 rounded-[6px] bg-[var(--mtto-institution-herzeg-gold)] py-2 pl-3.5 pr-3 text-[14px] leading-5 font-semibold text-[var(--br-900)] group-hover:inline-flex">Pročitaj<svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M7 17 17 7M7 7h10v10" /></svg></span></span>
      <span className="flex flex-wrap items-center gap-2.5">{tag}<span className="text-[12px] leading-[18px] font-medium text-[#737373]">{date}</span></span>
      <span className="text-[18px] leading-7 font-semibold text-[#171717] group-hover:text-[var(--br-600)]">{title}</span>
      {text && <span className="line-clamp-2 text-[14px] leading-5 text-[#525252]">{text}</span>}
    </Link>
  );
}
/** D / Polje (oznaka 14/600 + polje 48 px). */
export const fieldCls = 'h-12 w-full rounded-[6px] border border-[#d4d4d4] bg-white px-3.5 text-[16px] leading-6 text-[#171717] placeholder:text-[#737373] focus:border-[var(--br-600)] focus:outline-none focus:ring-4 focus:ring-[var(--br-ring)]';
export const labelCls = 'text-[14px] leading-5 font-semibold text-[#404040]';
/** Dugmad na dnu sadržaja sekcije: desktop 40 px u redu, mobilni puna širina 52 px. */
export function BottomActs({ acts }: { acts: Act[] }) {
  return <><div className="hidden flex-wrap gap-3 lg:flex">{acts.map((a) => <Btn key={a.label} a={a} />)}</div><MobileActs acts={acts} className="gap-3" /></>;
}
/** D / Stavka liste: kvadratni zlatni marker 8 px, tekst 18/31. */
export function Bullets({ items }: { items: ReactNode[] }) {
  return <ul className="flex flex-col gap-4">{items.map((x, i) => <li key={i} className="flex gap-3.5 text-[18px] leading-[31px] text-[#404040]"><span aria-hidden className="mt-[11px] size-2 shrink-0 bg-[var(--mtto-institution-herzeg-gold)]" /><span>{x}</span></li>)}</ul>;
}
/** Pravac D / Kartica sektora: opcionalna fotografija 168, značka 50 preko ruba, naslov 20/30, opis, „Detalji“. */
export function SectorCard({ icon, title, text, href, cta = 'Detalji', photo }: { icon: ReactNode; title: string; text: ReactNode; href?: string; cta?: string; photo?: string | null | false }) {
  const badge = <span className="flex size-[50px] items-center justify-center rounded-[14px] border border-[#e5e5e5] bg-white text-[var(--br-700)]">{icon}</span>;
  return (
    <div className="relative flex flex-col overflow-hidden rounded-[20px] border border-[#e5e5e5] bg-white">
      {photo !== false && photo !== undefined && <><Photo src={photo} className="h-[168px] !rounded-none !border-0 max-lg:hidden" /><span className="absolute left-6 top-[144px] max-lg:hidden">{badge}</span></>}
      <div className={cx('flex flex-1 flex-col gap-3 p-6', photo !== false && photo !== undefined ? 'lg:pt-10' : '')}>
        <span className={cx(photo !== false && photo !== undefined && 'lg:hidden')}>{badge}</span>
        <h3 className="text-[20px] leading-[30px] font-semibold text-[#171717]">{title}</h3>
        <p className="text-[14px] leading-5 text-[#525252]">{text}</p>
        {href && <Link href={href} className="mt-auto inline-flex items-center gap-1.5 pt-2 text-[14px] leading-5 font-semibold text-[var(--br-700)] hover:underline">{cta}<svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M7 17 17 7M7 7h10v10" /></svg></Link>}
      </div>
    </div>
  );
}
/** Pravac D / Kartica destinacije: fotografija 300, tip, naslov, opis. */
export function PlaceCard({ img, kicker, title, text, href }: { img?: string | null; kicker?: string; title: string; text?: string; href?: string }) {
  const body = <><Photo src={img} className="h-[300px] rounded-[16px] border border-[var(--br-200)]" /><span className="flex flex-col gap-1.5">{kicker && <span className="text-[12px] leading-[18px] font-semibold text-[var(--br-600)]">{kicker}</span>}<span className="text-[18px] leading-7 font-semibold text-[#171717]">{title}</span>{text && <span className="text-[14px] leading-5 text-[#525252]">{text}</span>}</span></>;
  return href ? <Link href={href} className="group flex flex-col gap-3.5">{body}</Link> : <div className="flex flex-col gap-3.5">{body}</div>;
}
/** D / CTA sekcija (zlatna): tekst 720 + dugmad 52 px; mobilni puna širina. */
export function GoldCta({ eyebrow, title, text, acts }: { eyebrow: string; title: ReactNode; text?: ReactNode; acts: Act[] }) {
  return (
    <section className="bg-[var(--mtto-institution-herzeg-gold)]">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-8 px-3 py-14 lg:flex-row lg:items-center lg:justify-between lg:px-20 lg:py-24">
        <div className="flex max-w-[720px] flex-col gap-3"><p className="text-[14px] leading-5 font-semibold text-[var(--br-900)]">{eyebrow}</p><h2 className="text-[30px] leading-[38px] font-semibold text-[#020d1a] lg:text-[36px] lg:leading-[44px]">{title}</h2>{text && <p className="text-[16px] leading-6 text-[var(--br-800)] lg:text-[18px] lg:leading-7">{text}</p>}</div>
        <div className="flex shrink-0 flex-col gap-3 lg:flex-row">{acts.map((x) => <Btn key={x.label} a={x} size="lg" className="max-lg:w-full" />)}</div>
      </div>
    </section>
  );
}
/** D / Red registra u tabeli (bijela kartica r20): zaglavlje 11 px verzal; mobilni redovi sa statusom na vrhu. */
export type RegRow = { key: string; href?: string; title: ReactNode; meta?: ReactNode; c2?: ReactNode; c3?: ReactNode; status?: ReactNode };
export function RegTable({ head, rows, empty = 'Nema zapisa.', bordered }: { head: [string, string, string, string]; rows: RegRow[]; empty?: string; bordered?: boolean }) {
  const grid = 'lg:grid-cols-[596px_220px_minmax(0,1fr)_120px_20px]';
  return (
    <div className={cx('overflow-hidden rounded-[20px] bg-white px-4 lg:px-0', bordered && 'border border-[#d4d4d4]')}>
      <div className={cx('hidden gap-6 border-b border-[#d4d4d4] bg-[var(--br-25)] px-6 py-3 text-[11px] leading-[14px] font-semibold uppercase tracking-[0.06em] text-[#737373] lg:grid', grid)}>{head.map((h) => <span key={h}>{h}</span>)}<span /></div>
      <ul>
        {rows.map((r) => {
          const body = (
            <>
              {r.status && <span className="lg:hidden">{r.status}</span>}
              <span className="flex min-w-0 flex-col gap-0.5"><b className="text-[16px] leading-6 font-semibold text-[#171717]">{r.title}</b>{r.meta && <span className="text-[14px] leading-5 text-[#525252]">{r.meta}</span>}</span>
              <span className="flex flex-wrap gap-x-3 text-[14px] leading-5 text-[#404040] lg:contents"><span>{r.c2}</span><span>{r.c3}</span></span>
              <span className="hidden lg:block">{r.status}</span>
              <svg viewBox="0 0 24 24" className="hidden size-5 text-[#a3a3a3] group-hover:text-[var(--br-700)] lg:block" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="m9 18 6-6-6-6" /></svg>
            </>
          );
          const cls = cx('group flex flex-col gap-1.5 py-4 lg:grid lg:items-center lg:gap-6 lg:px-6 lg:py-[18px]', grid, r.href && 'lg:hover:bg-[var(--br-25)]');
          return <li key={r.key} className="border-b border-[#d4d4d4] last:border-0">{r.href ? <Link href={r.href} className={cls}>{body}</Link> : <div className={cls}>{body}</div>}</li>;
        })}
        {rows.length === 0 && empty && <li className="px-6 py-10 text-center text-[15px] text-[#525252]">{empty}</li>}
      </ul>
    </div>
  );
}
/** D / Polje (padajući izbornik) za filtere registra. */
export function SelectField({ label, name, value, options, all }: { label: string; name: string; value?: string; options: [string, string][]; all: string }) {
  return (
    <label className="flex min-w-0 flex-1 flex-col gap-1.5"><span className={labelCls}>{label}</span>
      <span className="relative"><select name={name} defaultValue={value ?? ''} className={cx(fieldCls, 'appearance-none !bg-none pr-10')}><option value="">{all}</option>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select><svg viewBox="0 0 24 24" className="pointer-events-none absolute right-3.5 top-1/2 size-5 -translate-y-1/2 text-[#737373]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="m6 9 6 6 6-6" /></svg></span>
    </label>
  );
}
/** D / Harmonika: pitanje 18/600, dugme 30 (zlatno kad je otvoreno), odgovor 16. */
export function Accordion({ items, firstOpen = true }: { items: { q: string; a: ReactNode }[]; firstOpen?: boolean }) {
  return (
    <div className="flex flex-col">
      {items.map((r, i) => (
        <details key={r.q} open={firstOpen && i === 0} className="group border-b border-[#e5e5e5] py-5">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-[18px] leading-7 font-semibold text-[#171717] group-open:text-[var(--br-700)] [&::-webkit-details-marker]:hidden">
            {r.q}
            <span aria-hidden className="flex size-[30px] shrink-0 items-center justify-center rounded-[6px] bg-[var(--br-50)] text-[var(--br-700)] group-open:bg-[var(--mtto-institution-herzeg-gold)] group-open:text-[var(--br-900)]"><svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M5 12h14" /><path d="M12 5v14" className="group-open:hidden" /></svg></span>
          </summary>
          <div className="mt-3 text-[16px] leading-6 text-[#525252]">{r.a}</div>
        </details>
      ))}
    </div>
  );
}
/** D / Datum — stavka: kvadrat 56 (plavo nedjelja, zeleno praznik), naziv 16/600, opis 14. */
export function DateItem({ date, title, text, green }: { date: Date; title: string; text: ReactNode; green?: boolean }) {
  return (
    <div className="flex items-center gap-4 rounded-[16px] border border-[#d4d4d4] bg-white p-3">
      <span className={cx('flex size-14 shrink-0 flex-col items-center justify-center rounded-[12px]', green ? 'bg-[#c7e6d3] text-[#0f5533]' : 'bg-[var(--br-50)] text-[var(--br-700)]')}><b className="text-[20px] leading-[30px] font-semibold">{date.getDate()}</b><span className="text-[12px] leading-[18px] font-medium">{date.getMonth() + 1}.</span></span>
      <span className="flex min-w-0 flex-col gap-0.5"><b className="text-[16px] leading-6 font-semibold text-[#171717]">{title}</b><span className="text-[14px] leading-5 text-[#525252]">{text}</span></span>
    </div>
  );
}
/** D / Stavka liste s brojem: navy oznaka 27×28 r6, tekst 18/31, podebljani naslov. */
export function NumList({ items }: { items: [string, ReactNode][] }) {
  return <ol className="flex flex-col gap-3">{items.map(([t, x], i) => <li key={t} className="flex gap-4 text-[18px] leading-[31px] text-[#404040]"><span className="mt-0.5 flex h-7 min-w-[27px] shrink-0 items-center justify-center rounded-[6px] bg-[var(--br-700)] text-[14px] leading-5 font-semibold text-white">{i + 1}</span><span><b className="font-semibold text-[#171717]">{t}</b>{x ? <> — {x}</> : null}</span></li>)}</ol>;
}
/** Naslov sekcije bez dugmadi (za kolone unutar Sub). */
export function SubHead({ eyebrow, title, text, dark }: { eyebrow?: string; title: ReactNode; text?: ReactNode; dark?: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      {eyebrow && <p className={cx('text-[14px] leading-5 font-semibold', dark ? 'text-[var(--mtto-institution-herzeg-gold)]' : 'text-[var(--br-600)]')}>{eyebrow}</p>}
      <h2 className={cx('text-[30px] leading-[38px] font-semibold lg:text-[36px] lg:leading-[44px]', dark ? 'text-white' : 'text-[#171717]')}>{title}</h2>
      {text && <p className={cx('text-[16px] leading-6 lg:text-[18px] lg:leading-7', dark ? 'text-[var(--br-200)]' : 'text-[#525252]')}>{text}</p>}
    </div>
  );
}
