'use client';
// E-pisarnica: lista predmeta uz spis (Figma „E-pisarnica · predmet“): pilule, pretraga, kartice predmeta.
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { adminFetch } from '@/lib/adminApi';
import { daysLeft } from '@/lib/cases';
import { SearchInput } from '@/components/admin/ui';

type Item = { id: string; number: string; status: string; applicantName: string; formTitle: string; receivedAt: string; dueAt: string; closedAt: string | null; anonymous: boolean; protectIdentity: boolean };
type Res = { items: Item[]; counts: Record<string, number>; overdue: number };
type Tab = 'OTVORENI' | 'MOJI' | 'ROK' | 'ZATVORENI';
const TABS: [Tab, string][] = [['OTVORENI', 'Otvoreni'], ['MOJI', 'Moji'], ['ROK', 'Rok istekao'], ['ZATVORENI', 'Zatvoreni']];

export default function CaseList({ current }: { current: string }) {
  const [tab, setTab] = useState<Tab>('OTVORENI');
  const [q, setQ] = useState('');
  const [res, setRes] = useState<Res | null>(null);
  const [counts, setCounts] = useState<Partial<Record<Tab, number>>>({});
  useEffect(() => {
    const p = new URLSearchParams({ limit: '100', status: tab === 'MOJI' || tab === 'ROK' ? 'OTVORENI' : tab });
    if (tab === 'MOJI') p.set('mine', '1');
    if (tab === 'ROK') p.set('overdue', '1');
    if (q) p.set('q', q);
    const t = setTimeout(() => adminFetch<Res>(`/admin/cases?${p}`).then((r) => { setRes(r); setCounts((c) => ({ ...c, [tab]: r.items.length })); }).catch(() => {}), q ? 250 : 0);
    return () => clearTimeout(t);
  }, [tab, q]);
  useEffect(() => {
    // brojevi za pilule (bez pretrage)
    (['MOJI', 'ZATVORENI'] as Tab[]).forEach((t) => {
      const p = new URLSearchParams({ limit: '100', status: t === 'MOJI' ? 'OTVORENI' : t });
      if (t === 'MOJI') p.set('mine', '1');
      adminFetch<Res>(`/admin/cases?${p}`).then((r) => setCounts((c) => ({ ...c, [t]: r.items.length }))).catch(() => {});
    });
  }, []);
  const c = res?.counts ?? {};
  const n: Record<Tab, number | undefined> = { OTVORENI: (c.ZAPRIMLJEN ?? 0) + (c.U_OBRADI ?? 0) + (c.DOPUNA ?? 0), MOJI: counts.MOJI, ROK: res?.overdue, ZATVORENI: counts.ZATVORENI };

  return (
    <aside className="flex flex-col border-cm-ob bg-cm-pov max-lg:hidden lg:sticky lg:top-0 lg:-my-6 lg:-ml-7 lg:h-[calc(100vh-42px)] lg:border-r">
      <div className="flex flex-col gap-3 p-4">
        <Link href="/admin/predmeti" className="text-[18px] leading-7 font-semibold text-cm-t1 hover:text-cm-tb">E-pisarnica</Link>
        <div className="flex flex-wrap gap-2">
          {TABS.map(([v, l]) => (
            <button key={v} type="button" onClick={() => setTab(v)} className={`flex items-center gap-1.5 rounded-full border py-1 pl-3 pr-1.5 text-[14px] leading-5 ${tab === v ? 'border-cm-t1 bg-cm-t1 font-semibold text-cm-pov' : 'border-cm-ob font-medium text-cm-t1 hover:bg-cm-hover'}`}>
              {l}<span className={`rounded-full px-1.5 text-[12px] leading-[18px] font-semibold ${tab === v ? 'bg-white/20' : 'bg-cm-ne-bg text-cm-ne'}`}>{n[v] ?? 0}</span>
            </button>
          ))}
        </div>
        <SearchInput value={q} onChange={setQ} placeholder="Broj predmeta ili podnosilac" />
      </div>
      <ul className="flex-1 overflow-y-auto border-t border-cm-ob">
        {!res && <li className="m-4 h-20 animate-pulse rounded-cm-k bg-cm-hover" />}
        {res && res.items.length === 0 && <li className="p-4 text-[14px] text-cm-t3">Nema predmeta.</li>}
        {res?.items.map((i) => {
          const d = daysLeft(i.dueAt);
          const on = i.id === current;
          return (
            <li key={i.id} className="border-b border-cm-ob">
              <Link href={`/admin/predmeti/${i.id}`} aria-current={on ? 'page' : undefined} className={`flex flex-col gap-1 px-4 py-3.5 ${on ? 'bg-cm-akt' : 'hover:bg-cm-hover'}`}>
                <span className="flex justify-between text-[12px] leading-[18px] font-medium text-cm-t2"><span>{i.number}</span><span className="text-cm-t3">{new Date(i.receivedAt).getDate()}. {new Date(i.receivedAt).getMonth() + 1}.</span></span>
                <span className="line-clamp-2 text-[14px] leading-5 font-semibold text-cm-t1">{i.formTitle}</span>
                <span className="flex justify-between gap-2 text-[12px] leading-[18px]"><span className={`truncate ${i.anonymous || i.protectIdentity ? 'italic text-cm-t3' : 'text-cm-t2'}`}>{i.applicantName}</span>
                  {!i.closedAt && i.status !== 'DOPUNA' && <span className={`shrink-0 font-semibold ${d < 0 ? 'text-cm-er' : 'text-cm-up'}`}>{d < 0 ? `kasni ${-d} d.` : `još ${d} d.`}</span>}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
