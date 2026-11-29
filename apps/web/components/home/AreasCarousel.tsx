'use client';
/* „Zaštićena područja i prirodni rezervati“ (Figma: Testimonial section kao vrtuljak kartica). */
import Link from 'next/link';
import { useRef } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from '@untitledui/icons';

export type Area = { title: string; text: string; img: string; alt: string; href: string };

export default function AreasCarousel({ items }: { items: Area[] }) {
  const track = useRef<HTMLDivElement>(null);
  const go = (dir: 1 | -1) => {
    const el = track.current; if (!el) return;
    const card = el.querySelector('a'); const step = card ? card.getBoundingClientRect().width + 32 : 400;
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };
  const arrow = 'flex size-12 items-center justify-center rounded-full text-[#a3a3a3] ring-1 ring-inset ring-[#e5e5e5] transition-colors hover:bg-[#fafafa] hover:text-[#525252] md:size-14';
  return (
    <div className="flex flex-col gap-8">
      <div ref={track} className="flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-pl-4 px-4 pb-1 [scrollbar-width:none] md:gap-8 md:scroll-pl-8 md:px-8 min-[1344px]:scroll-pl-[calc((100vw-1280px)/2)] min-[1344px]:pl-[calc((100vw-1280px)/2)] [&::-webkit-scrollbar]:hidden" aria-label="Zaštićena područja">
        {items.map((a) => (
          <Link key={a.title} href={a.href} className="group flex w-[320px] shrink-0 snap-start flex-col overflow-hidden rounded-[16px] bg-white ring-1 ring-inset ring-black/10 md:w-[384px]">
            <span className="block h-[214px] overflow-hidden border-b border-black/10 md:h-[260px]"><img src={a.img} alt={a.alt} className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" /></span>
            <span className="flex flex-1 flex-col gap-5 p-6">
              <span className="flex flex-col gap-1">
                <span className="text-[18px] leading-7 font-semibold text-[#171717] md:text-[20px] md:leading-[30px]">{a.title}</span>
                <span className="text-[16px] leading-6 text-[#525252]">{a.text}</span>
              </span>
              <span className="mt-auto inline-flex items-center gap-1.5 text-[16px] leading-6 font-semibold text-[var(--br-700)]">Saznaj više<ArrowUpRight size={20} className="text-[var(--br-600)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></span>
            </span>
          </Link>
        ))}
      </div>
      <div className="mx-auto flex w-full max-w-[1344px] gap-8 px-4 md:px-8">
        <button type="button" onClick={() => go(-1)} className={arrow} aria-label="Prethodna područja"><ArrowLeft size={24} /></button>
        <button type="button" onClick={() => go(1)} className={arrow} aria-label="Sljedeća područja"><ArrowRight size={24} /></button>
      </div>
    </div>
  );
}
