'use client';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ChevronDown } from '@untitledui/icons';

const OPTIONS = [['', 'Najnovije prvo'], ['najstarije', 'Najstarije prvo'], ['najcitanije', 'Najčitanije']] as const;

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
        className="h-10 w-full appearance-none rounded-[6px] border border-[#d4d4d4] bg-white py-[9px] pl-3.5 pr-9 text-[14px] leading-5 font-semibold text-[#404040] focus:border-[var(--br-600)] focus:outline-none focus:ring-4 focus:ring-[var(--br-ring)]"
      >
        {OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <ChevronDown size={16} aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#525252]" />
    </label>
  );
}
