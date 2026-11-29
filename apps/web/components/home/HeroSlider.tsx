'use client';
/* Pozadina hero sekcije: 4–5 fotografija, svaka 5 s, blagi prelaz (crossfade). Uz smanjeno kretanje u sistemu slike miruju. */
import { useEffect, useState } from 'react';
import { PauseCircle, PlayCircle } from '@untitledui/icons';

export type Slide = { src: string; srcMobile?: string | null; alt?: string };

export default function HeroSlider({ slides, interval = 5000 }: { slides: Slide[]; interval?: number }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPaused(true);
  }, []);
  useEffect(() => {
    if (paused || slides.length < 2) return;
    const t = setInterval(() => { if (!document.hidden) setI((k) => (k + 1) % slides.length); }, interval);
    return () => clearInterval(t);
  }, [paused, slides.length, interval]);
  return (
    <>
      <div aria-hidden className="absolute inset-0 -z-10">
        {slides.map((s, k) => (
          <picture key={s.src + k}>
            {s.srcMobile && <source media="(max-width: 767px)" srcSet={s.srcMobile} />}
            <img src={s.src} alt="" loading={k === 0 ? 'eager' : 'lazy'} fetchPriority={k === 0 ? 'high' : 'low'}
              className={`absolute inset-0 size-full object-cover transition-opacity duration-[1500ms] ease-in-out ${k === i ? 'opacity-100' : 'opacity-0'}`} />
          </picture>
        ))}
      </div>
      {slides.length > 1 && (
        <div className="absolute bottom-[86px] right-4 z-10 flex items-center gap-2 md:bottom-[96px] md:right-8 min-[1344px]:right-[calc((100vw-1280px)/2)]">
          <div className="flex items-center gap-1.5" role="group" aria-label="Fotografije">
            {slides.map((s, k) => (
              <button key={k} type="button" onClick={() => setI(k)} aria-label={s.alt ? `Fotografija: ${s.alt}` : `Fotografija ${k + 1}`} aria-current={k === i ? 'true' : undefined}
                className={`h-1.5 rounded-full transition-all duration-300 ${k === i ? 'w-6 bg-white' : 'w-1.5 bg-white/50 hover:bg-white/80'}`} />
            ))}
          </div>
          <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? 'Pokreni izmjenu fotografija' : 'Zaustavi izmjenu fotografija'} className="flex size-7 items-center justify-center rounded-full text-white/80 hover:text-white">
            {paused ? <PlayCircle size={20} /> : <PauseCircle size={20} />}
          </button>
        </div>
      )}
    </>
  );
}
