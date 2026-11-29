'use client';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ChevronDown } from '@untitledui/icons';

const OPTIONS = [['', 'Najnovije'], ['najstarije', 'Najstarije'], ['najcitanije', 'Najčitanije']] as const;

/** Sortiranje objava (Figma „Select“, 168 px): mijenja ?sort i vraća na prvu stranicu. */
export default function SortSelect({ className = '' }: { className?: string }) {
  const router = useRouter(), path = usePathname(), sp = useSearchParams();
  const cur = sp.get('sort') ?? '';
  return (
    <label className={`relative block ${className}`}>
      <span className="sr-only">Redoslijed objava</span>
      <select
        value={cur}
        onChange={(e) => { const q = new URLSearchParams(sp.toString()); if (e.target.value) q.set('sort', e.target.value); else q.delete('sort'); q.delete('page'); router.push(`${path}${q.size ? `?${q}` : ''}`, { scroll: false }); }}
        className="h-11 w-full appearance-none rounded-[8px] border border-[#d4d4d4] bg-white py-2.5 pl-3.5 pr-10 text-[16px] leading-6 font-medium text-[#171717] shadow-[0_1px_2px_rgba(10,13,18,0.05)] focus:border-[var(--br-300)] focus:outline-none focus:ring-4 focus:ring-[var(--br-100)]"
      >
        {OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <ChevronDown size={20} aria-hidden className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#a3a3a3]" />
    </label>
  );
}
