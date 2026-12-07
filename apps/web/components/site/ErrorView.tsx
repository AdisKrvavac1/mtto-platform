'use client';
import { useEffect } from 'react';
import { reportError } from '@/lib/reportError';

/** Zajednički prikaz greške za portal i CMS: kratko objašnjenje, ponovni pokušaj i oznaka za podršku. */
export default function ErrorView({ error, reset, area }: { error: Error & { digest?: string }; reset: () => void; area: 'portal' | 'cms' }) {
  useEffect(() => { reportError(error, area); }, [error, area]);
  return (
    <section className="flex min-h-[60vh] items-center justify-center bg-white px-4 py-16">
      <div className="max-w-[560px] text-center">
        <p className="text-[14px] leading-5 font-semibold text-[var(--br-700)]">Greška</p>
        <h1 className="mt-3 text-[30px] leading-[38px] font-semibold text-[#171717] md:text-[36px] md:leading-[44px]">Stranica se trenutno ne može prikazati</h1>
        <p className="mt-4 text-[16px] leading-6 text-[#525252]">Greška je automatski zabilježena. Pokušajte ponovo za nekoliko trenutaka; ako se ponavlja, javite se Ministarstvu i navedite oznaku ispod.</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <button type="button" onClick={reset} className="inline-flex h-11 items-center justify-center rounded-[8px] bg-[var(--br-600)] px-4 text-[16px] font-semibold text-white hover:bg-[var(--br-700)]">Pokušaj ponovo</button>
          <a href={area === 'cms' ? '/admin' : '/'} className="inline-flex h-11 items-center justify-center rounded-[8px] border border-[#d4d4d4] bg-white px-4 text-[16px] font-semibold text-[#404040] hover:bg-[#fafafa]">{area === 'cms' ? 'Kontrolna ploča' : 'Naslovna'}</a>
        </div>
        {error.digest && <p className="mt-6 text-[12px] leading-[18px] text-[#6b6b6b]">Oznaka greške: <code>{error.digest}</code></p>}
      </div>
    </section>
  );
}
