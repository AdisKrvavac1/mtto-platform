/* Zajednički dijelovi nove naslovne (Figma „MTTO dizajn sistem“, Početna, 2026-11). Vrijednosti su iz Untitled UI elemenata u Foundations. */
import Link from 'next/link';
import type { ComponentType, ReactNode, SVGProps } from 'react';
import { ArrowNarrowUpRight } from '@untitledui/icons';

export type Icon = ComponentType<SVGProps<SVGSVGElement> & { size?: number }>;
export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/** Kontejner 1280 px (token layout/container) s marginama 16 / 32 px. */
export const wrap = 'mx-auto w-full max-w-[1344px] px-4 md:px-8';

export const SKEU = 'shadow-[0_1px_2px_rgba(0,0,0,0.05),inset_0_-2px_0_rgba(0,0,0,0.05),inset_0_0_0_1px_rgba(0,0,0,0.18)]';
const base = 'inline-flex items-center justify-center rounded-[8px] font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--br-ring2)]';
export const btn = {
  md: `${base} h-10 gap-1 px-[14px] text-[14px] leading-5`,
  lg: `${base} h-11 gap-1.5 px-4 text-[16px] leading-6`,
  xl: `${base} h-12 gap-1.5 px-[18px] text-[16px] leading-6`,
  primary: `border-2 border-white/10 bg-[var(--br-600)] text-white hover:bg-[var(--br-700)] ${SKEU}`,
  secondary: `bg-white text-[#404040] ring-1 ring-inset ring-[#d4d4d4] hover:bg-[#fafafa] hover:text-[#171717] ${SKEU}`,
};

/** Naslov sekcije: nadnaslov, naslov 36/44 (30/38 mobilni), podnaslov 20/30 (16/24 mobilni), opcionalna akcija desno. */
export function SectionHead({ eyebrow, title, text, action, dark, width = 'max-w-[768px]', eyebrowClass }: { eyebrow: string; title: ReactNode; text?: ReactNode; action?: ReactNode; dark?: boolean; width?: string; eyebrowClass?: string }) {
  return (
    <div className="flex flex-col gap-4 md:gap-8 lg:flex-row lg:items-start lg:justify-between">
      <div className={cx('flex flex-col gap-2 md:gap-5', width)}>
        <div className="flex flex-col gap-2 md:gap-3">
          <p className={cx('text-[14px] leading-5 font-semibold md:text-[16px] md:leading-6', eyebrowClass ?? (dark ? 'text-[#3ccb7f]' : 'text-[var(--br-600)]'))}>{eyebrow}</p>
          <h2 className={cx('text-[30px] leading-[38px] font-semibold tracking-[-0.02em] md:text-[36px] md:leading-[44px]', dark ? 'text-white' : 'text-[#171717]')}>{title}</h2>
        </div>
        {text && <p className={cx('text-[16px] leading-6 md:text-[20px] md:leading-[30px]', dark ? 'text-[var(--br-200)]' : 'text-[#525252]')}>{text}</p>}
      </div>
      {action}
    </div>
  );
}

/** Untitled „Link color“ dugme sa strelicom. */
export function MoreLink({ href, children, icon: I = ArrowNarrowUpRight, size = 'xl' }: { href: string; children: ReactNode; icon?: Icon; size?: 'lg' | 'xl' }) {
  return (
    <Link href={href} className={cx('group inline-flex shrink-0 items-center gap-1.5 font-semibold text-[var(--br-600)] transition-colors hover:text-[var(--br-800)]', size === 'xl' ? 'text-[14px] leading-5 md:text-[16px] md:leading-6' : 'text-[16px] leading-6')}>
      {children}<I size={20} className="text-[var(--br-500)] transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

/** Featured icon „Dark“ (48 px, 40 px na mobilnom): pločica u boji brenda sa skeuomorfnim rubom. */
export function FeatIconDark({ icon: I }: { icon: Icon }) {
  return (
    <span className={cx('relative flex size-10 shrink-0 items-center justify-center rounded-[8px] bg-[var(--br-600)] text-white md:size-12 md:rounded-[10px]', SKEU)}>
      <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit] border-2 border-transparent [background:linear-gradient(180deg,rgba(255,255,255,0.12),rgba(255,255,255,0))_border-box] [mask:linear-gradient(#000_0_0)_padding-box_exclude,linear-gradient(#000_0_0)]" />
      <I size={20} className="md:size-6" />
    </span>
  );
}

/** Untitled „_Feature text“ kartica sa featured ikonom (siva podloga). */
export function FeatureCard({ icon, title, text, href, cta }: { icon: Icon; title: string; text: string; href: string; cta: string }) {
  return (
    <Link href={href} className="group flex flex-col gap-5 rounded-[8px] bg-[#fafafa] px-4 py-5 transition-colors hover:bg-[#f5f5f5] md:gap-10 md:p-6">
      <FeatIconDark icon={icon} />
      <span className="flex flex-col gap-4">
        <span className="flex flex-col gap-1">
          <span className="text-[20px] leading-[30px] font-semibold text-[#171717] md:text-[24px] md:leading-8">{title}</span>
          <span className="text-[16px] leading-6 text-[#525252]">{text}</span>
        </span>
        <span className="inline-flex items-center gap-1.5 text-[16px] leading-6 font-semibold text-[var(--br-600)] group-hover:text-[var(--br-800)]">{cta}<svg viewBox="0 0 20 20" className="size-5 text-[var(--br-500)] transition-transform group-hover:translate-x-1" fill="none" aria-hidden><path d="M4.17 10h11.66m0 0L10 4.17M15.83 10 10 15.83" stroke="currentColor" strokeWidth="1.67" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
      </span>
    </Link>
  );
}

/** Untitled pill značka s točkom. */
const PILL = {
  green: 'bg-[#f0fdf4] text-[#15803d] ring-[#bbf7d0]', yellow: 'bg-[#fefce8] text-[#a16207] ring-[#fef08a]', purple: 'bg-[#faf5ff] text-[#7e22ce] ring-[#e9d5ff]',
  sky: 'bg-[#f0f9ff] text-[#0369a1] ring-[#bae6fd]', blue: 'bg-[#eff8ff] text-[#175cd3] ring-[#b2ddff]', gray: 'bg-[#fafafa] text-[#404040] ring-[#e5e5e5]',
} as const;
const PILL_DOT = { green: 'bg-[#22c55e]', yellow: 'bg-[#eab308]', purple: 'bg-[#a855f7]', sky: 'bg-[#0ea5e9]', blue: 'bg-[#2e90fa]', gray: 'bg-[#a3a3a3]' } as const;
export type PillTone = keyof typeof PILL;
export function Pill({ tone = 'gray', dot, size = 'md', children }: { tone?: PillTone; dot?: boolean; size?: 'sm' | 'md' | 'lg'; children: ReactNode }) {
  const sz = { sm: 'px-2 py-0.5 text-[12px] leading-[18px]', md: 'px-2.5 py-0.5 text-[14px] leading-5', lg: 'px-3 py-1 text-[14px] leading-5' }[size];
  return <span className={cx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-medium ring-1 ring-inset', sz, dot && 'pl-2', PILL[tone])}>{dot && <span className={cx('size-1.5 rounded-full', PILL_DOT[tone])} />}{children}</span>;
}
