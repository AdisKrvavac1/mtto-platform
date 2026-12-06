'use client';
/* 03 · Hero (Figma 448:88431 desktop 1440×900 / 448:89358 mobilni 390×741): fotografije preko cijele širine s preklopom,
   naslov i dugmad preko fotografije, dolje potpis fotografije lijevo i indikator desno. Slider: fotografije se izmjenjuju
   (crossfade); boja i prozirnost preklopa dolaze iz Izgleda portala. Uz smanjeno kretanje u sistemu slike miruju. */
import { useEffect, useState, type ReactNode } from 'react';
import { PauseCircle, PlayCircle } from '@untitledui/icons';

export type Tile = { src: string; srcMobile?: string; alt?: string };

function rgba(hex: string, a: number) {
  const h = /^#?([0-9a-f]{6})$/i.exec((hex || '').trim())?.[1] ?? '171717';
  const n = parseInt(h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a)).toFixed(2)})`;
}

export default function HeroFull({ slides, interval = 6, overlayColor = '#171717', overlayOpacity = 60, children }: { slides: Tile[]; interval?: number; overlayColor?: string; overlayOpacity?: number; children: ReactNode }) {
  const n = slides.length;
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => { if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPaused(true); }, []);
  useEffect(() => {
    if (paused || n < 2) return;
    const t = setInterval(() => { if (!document.hidden) setI((k) => (k + 1) % n); }, Math.max(3, interval || 6) * 1000);
    return () => clearInterval(t);
  }, [paused, n, interval]);
  const cur = slides[i];

  return (
    <section className="relative isolate overflow-hidden bg-[var(--br-700)]">
      <div aria-hidden className="absolute inset-0 -z-10">
        {slides.map((s, k) => (
          <picture key={s.src + k}>
            {s.srcMobile && <source media="(max-width: 767px)" srcSet={s.srcMobile} />}
            <img src={s.src} alt="" loading={k === 0 ? 'eager' : 'lazy'} fetchPriority={k === 0 ? 'high' : 'low'}
              className={`absolute inset-0 size-full object-cover transition-opacity duration-[1500ms] ease-in-out ${k === i ? 'opacity-100' : 'opacity-0'}`} />
          </picture>
        ))}
        <span className="absolute inset-0" style={{ background: rgba(overlayColor, (overlayOpacity ?? 60) / 100) }} />
      </div>
      <div className="mx-auto flex min-h-[741px] max-w-[1440px] flex-col justify-between gap-10 px-3 pb-10 pt-12 lg:min-h-[900px] lg:justify-end lg:gap-16 lg:px-20 lg:pb-16 lg:pt-20">
        {children}
        <div className="flex items-end justify-between gap-4">
          {cur?.alt ? (
            <p className="flex items-center gap-2 rounded-[6px] bg-[var(--br-900)] py-1.5 pl-3 pr-3.5 text-[12px] leading-[18px] font-semibold text-white" aria-live="polite">
              <span aria-hidden className="size-1.5 rounded-full bg-[var(--mtto-institution-neretva-cyan)]" />{cur.alt}
            </p>
          ) : <span />}
          {n > 1 && (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5" role="group" aria-label="Fotografije">
                {slides.map((s, k) => (
                  <button key={k} type="button" onClick={() => setI(k)} aria-label={s.alt ? `Fotografija: ${s.alt}` : `Fotografija ${k + 1}`} aria-current={k === i ? 'true' : undefined}
                    className={`h-1.5 rounded-[3px] transition-all duration-300 ${k === i ? 'w-5 bg-[var(--mtto-institution-herzeg-gold)]' : 'w-1.5 bg-[var(--br-200)] hover:bg-white'}`} />
                ))}
              </div>
              <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? 'Pokreni izmjenu fotografija' : 'Zaustavi izmjenu fotografija'} className="-my-2 flex size-7 items-center justify-center rounded-full text-[var(--br-200)] hover:text-white">
                {paused ? <PlayCircle size={18} /> : <PauseCircle size={18} />}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
