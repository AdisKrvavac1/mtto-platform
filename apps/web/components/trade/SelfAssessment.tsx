'use client';
// F4-03: samoprocjena po kontrolnoj listi. Odgovori ostaju u ovom pregledniku: ništa se ne šalje ni ne čuva.
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CheckCircle, Printer, RefreshCcw01 } from '@untitledui/icons';
import type { Checklist } from '@/lib/trade';

type A = 'da' | 'ne' | 'na';
const OPTS: [A, string][] = [['da', 'Da'], ['ne', 'Ne'], ['na', 'Ne odnosi se']];

export default function SelfAssessment({ list }: { list: Checklist }) {
  const [ans, setAns] = useState<Record<string, A>>({});
  const all = useMemo(() => list.sections.flatMap((s) => s.items), [list]);
  const answered = all.filter((i) => ans[i.id]).length;
  const fix = all.filter((i) => ans[i.id] === 'ne');
  const ok = all.filter((i) => ans[i.id] === 'da').length;
  const relevant = all.filter((i) => ans[i.id] && ans[i.id] !== 'na').length;
  const done = answered === all.length;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex flex-col gap-8">
        {list.sections.map((s, si) => (
          <fieldset key={s.title} className="rounded-[12px] bg-white ring-1 ring-inset ring-[#e5e5e5]">
            <legend className="sr-only">{s.title}</legend>
            <div className="flex items-center justify-between gap-3 border-b border-[#e5e5e5] px-6 py-4">
              <h2 className="text-[18px] leading-7 font-semibold text-[#171717]">{si + 1}. {s.title}</h2>
              <span className="text-[14px] text-[#737373]">{s.items.filter((i) => ans[i.id]).length} / {s.items.length}</span>
            </div>
            <ol className="divide-y divide-[#e5e5e5]">
              {s.items.map((it) => (
                <li key={it.id} className="flex flex-col gap-3 px-6 py-4 md:flex-row md:items-start md:justify-between md:gap-6">
                  <div className="min-w-0">
                    <p id={`q-${it.id}`} className="text-[16px] leading-6 text-[#171717]">{it.text}</p>
                    {it.hint && <p className="mt-1 text-[14px] text-[#525252]">{it.hint}</p>}
                    {(it.legal || it.link) && <p className="mt-1 text-[12px] text-[#737373]">{it.legal}{it.link && <> · <Link href={it.link} className="font-semibold text-[var(--br-700)] hover:underline">Više</Link></>}</p>}
                  </div>
                  <div role="radiogroup" aria-labelledby={`q-${it.id}`} className="flex w-full shrink-0 overflow-hidden rounded-[8px] ring-1 ring-inset ring-[#d4d4d4] md:inline-flex md:w-auto print:hidden">
                    {OPTS.map(([v, l]) => {
                      const on = ans[it.id] === v;
                      const tone = on ? (v === 'da' ? 'bg-[#ecfdf3] text-[#067647]' : v === 'ne' ? 'bg-[#fef3f2] text-[#b42318]' : 'bg-[#f5f5f5] text-[#404040]') : 'bg-white text-[#525252] hover:bg-[#fafafa]';
                      return <button key={v} type="button" role="radio" aria-checked={on} onClick={() => setAns({ ...ans, [it.id]: v })} className={`h-10 flex-1 whitespace-nowrap border-l border-[#d4d4d4] px-3.5 md:flex-none text-[14px] font-semibold first:border-l-0 ${tone}`}>{l}</button>;
                    })}
                  </div>
                  <p className="hidden text-[14px] font-semibold print:block">{ans[it.id] ? OPTS.find(([v]) => v === ans[it.id])![1] : '—'}</p>
                </li>
              ))}
            </ol>
          </fieldset>
        ))}
      </div>

      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div className="rounded-[12px] bg-[#fafafa] p-6 ring-1 ring-inset ring-[#e5e5e5]" aria-live="polite">
          <p className="text-[14px] font-medium text-[#525252]">Odgovoreno</p>
          <p className="mt-1 text-[30px] leading-[38px] font-semibold text-[#171717]">{answered} / {all.length}</p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#e5e5e5]"><div className="h-full rounded-full bg-[var(--br-600)] transition-[width]" style={{ width: `${(100 * answered) / all.length}%` }} /></div>
          {relevant > 0 && <p className="mt-4 text-[14px] text-[#404040]">Usklađeno: <b>{ok}</b> od {relevant} pitanja koja se odnose na vaš objekat.</p>}
          {fix.length > 0 ? (
            <div className="mt-5 border-t border-[#e5e5e5] pt-5">
              <p className="flex items-center gap-2 text-[16px] font-semibold text-[#b42318]"><AlertTriangle size={20} />Za ispraviti ({fix.length})</p>
              <ul className="mt-3 flex flex-col gap-3">{fix.map((i) => <li key={i.id} className="text-[14px] text-[#404040]">{i.text}{i.legal && <span className="block text-[12px] text-[#737373]">{i.legal}</span>}</li>)}</ul>
            </div>
          ) : done && <p className="mt-5 flex items-center gap-2 border-t border-[#e5e5e5] pt-5 text-[16px] font-semibold text-[#067647]"><CheckCircle size={20} />Sve provjere su usklađene.</p>}
          <div className="mt-6 flex flex-wrap gap-2 print:hidden">
            <button type="button" onClick={() => window.print()} disabled={!answered} className="inline-flex h-10 items-center gap-1.5 rounded-[8px] bg-[var(--br-600)] px-3.5 text-[14px] font-semibold text-white hover:bg-[var(--br-700)] disabled:opacity-50"><Printer size={20} />Odštampaj</button>
            <button type="button" onClick={() => setAns({})} disabled={!answered} className="inline-flex h-10 items-center gap-1.5 rounded-[8px] bg-white px-3.5 text-[14px] font-semibold text-[#404040] ring-1 ring-inset ring-[#d4d4d4] hover:bg-[#fafafa] disabled:opacity-50"><RefreshCcw01 size={20} />Počni ispočetka</button>
          </div>
          <p className="mt-4 text-[12px] text-[#737373]">Odgovori se ne šalju Ministarstvu i ne čuvaju se: nestaju kad zatvorite stranicu.</p>
        </div>
      </aside>
    </div>
  );
}
