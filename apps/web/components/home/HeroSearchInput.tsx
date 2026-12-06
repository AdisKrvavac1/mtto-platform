'use client';
import { useEffect, useState } from 'react';

/** Polje pretrage u heroju: tekst placeholdera kao u Figmi za desktop i mobilni. */
export default function HeroSearchInput({ placeholder = 'Pretražite usluge, obrasce, registre i dokumente…', placeholderShort = 'Usluge, obrasci, registri…' }: { placeholder?: string; placeholderShort?: string }) {
  const [wide, setWide] = useState(true);
  useEffect(() => { const m = window.matchMedia('(min-width: 1024px)'); const f = () => setWide(m.matches); f(); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);
  return <input name="q" type="search" placeholder={wide ? placeholder : placeholderShort || placeholder} className="min-w-0 flex-1 border-0 bg-transparent p-0 text-[16px] leading-6 text-[#171717] placeholder:text-[#737373] focus:outline-none lg:text-[18px] lg:leading-7" />;
}
