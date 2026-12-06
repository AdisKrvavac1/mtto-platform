/* Pravac D (Figma „Novi dizajn MTTO — finalni“ 276:64210): zajednički dijelovi javnog portala.
   Navy akcent (--br-* = navy skala), žuta herzeg-gold i cijan neretva-cyan kao naglasci. */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowRight } from '@untitledui/icons';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
/** Kontejner 1280 px; na 1440 px margine 80 px kao u Figmi. */
export const dwrap = 'mx-auto w-full max-w-[1344px] px-4 md:px-8';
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

/** Žuti banner „Status predmeta“ (Figma 286:68246). */
export function StatusBanner() {
  return (
    <section className="bg-[var(--mtto-institution-herzeg-gold)]">
      <div className={cx(dwrap, 'flex flex-col gap-4 py-8 md:flex-row md:items-center md:justify-between')}>
        <div className="flex items-center gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-[10px] bg-[var(--br-900)] text-[var(--mtto-institution-herzeg-gold)]" aria-hidden>
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M8 13h8M8 17h5" /></svg>
          </span>
          <div><h2 className="text-[20px] leading-[30px] font-semibold text-[var(--br-900)]">Status predmeta</h2><p className="text-[14px] leading-5 font-medium text-[var(--br-900)]">Unesite broj predmeta i pogledajte u kojoj je fazi vaš zahtjev — bez poziva i dolaska na šalter.</p></div>
        </div>
        <form action="/e-usluge/status" className="flex gap-2">
          <label className="sr-only" htmlFor="status-broj">Broj predmeta</label>
          <input id="status-broj" name="broj" placeholder="Broj predmeta" className="h-10 w-full min-w-0 rounded-[6px] border border-transparent bg-white px-3.5 text-[14px] text-[#171717] placeholder:text-[#737373] md:w-[280px]" />
          <button className={cx(dbtn.md, dbtn.primary)}>Provjeri status<Arrow /></button>
        </form>
      </div>
    </section>
  );
}

/** Stupčasti graf u karticama eko-monitoringa (zadnji stupac istaknut cijanom). */
export function Bars({ values, labels }: { values: (number | null)[]; labels: string[] }) {
  const max = Math.max(1, ...values.map((v) => v ?? 0));
  return (
    <div>
      <div className="flex h-[52px] items-end gap-[3px]" aria-hidden>
        {values.map((v, i) => <span key={i} className="flex-1 rounded-t-[2px]" style={{ height: `${Math.max(4, ((v ?? 0) / max) * 100)}%`, background: i === values.length - 1 ? CYAN : 'var(--br-100)' }} />)}
      </div>
      <div className="mt-2 flex justify-between text-[11px] leading-4 text-[#737373]">{labels.map((l, i) => <span key={i}>{l}</span>)}</div>
    </div>
  );
}

export function EkoCard({ icon, title, when, label, value, unit, pill, pillTone, bars, labels, source, href }: { icon: ReactNode; title: string; when: string; label: string; value: ReactNode; unit?: string; pill: string; pillTone: 'ok' | 'warn' | 'err' | 'gray'; bars: (number | null)[]; labels: string[]; source: string; href: string }) {
  const tone = { ok: 'bg-[#ecfdf3] text-[#067647]', warn: 'bg-[#fffaeb] text-[#b54708]', err: 'bg-[#fef3f2] text-[#b42318]', gray: 'bg-[#f5f5f5] text-[#525252]' }[pillTone];
  const dot = { ok: 'bg-[#17b26a]', warn: 'bg-[#f79009]', err: 'bg-[#f04438]', gray: 'bg-[#a3a3a3]' }[pillTone];
  return (
    <Link href={href} className="flex flex-col gap-3 rounded-[16px] bg-white p-6 transition-shadow hover:shadow-[0_12px_16px_-4px_rgba(10,13,18,0.08)]">
      <span className="flex items-center justify-between gap-2"><span className="flex items-center gap-2 text-[14px] leading-5 font-semibold text-[var(--br-700)]">{icon}{title}</span><span className="text-[12px] leading-[18px] text-[#737373]">{when}</span></span>
      <span className="text-[12px] leading-[18px] font-medium text-[#404040]">{label}</span>
      <span className="flex items-baseline gap-1.5"><span className="text-[36px] leading-[44px] font-semibold tracking-[-0.02em] text-[#171717]">{value}</span>{unit && <span className="text-[16px] font-medium text-[#525252]">{unit}</span>}</span>
      <span className={cx('inline-flex items-center gap-1.5 self-start rounded-full px-2 py-0.5 text-[12px] leading-[18px] font-medium', tone)}><span className={cx('size-1.5 rounded-full', dot)} />{pill}</span>
      <Bars values={bars} labels={labels} />
      <span className="border-t border-[#f5f5f5] pt-3 text-[12px] leading-[18px] text-[#737373]">{source}</span>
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
