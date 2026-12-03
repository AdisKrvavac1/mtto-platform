'use client';
// Brza pretraga CMS-a (Ctrl/⌘+K ili ikona uz logotip): stranice menija odmah, sadržaj (objave, dokumenti,
// kalendar, zaposleni, registri, predmeti, pozivi) iz /admin/search/quick. Strelice biraju, Enter otvara, Esc zatvara.
import { useEffect, useMemo, useRef, useState } from 'react';
import { adminFetch } from '@/lib/adminApi';
import { ArrowRight, SearchLg } from '@untitledui/icons';

type Item = { href: string; label: string; icon: React.FC<any>; keywords?: string };
type Hit = { title: string; sub: string; href: string };
type Group = { key: string; label: string; items: Hit[] };
const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');

export default function CommandPalette({ items, onClose, onGo }: { items: Item[]; onClose: () => void; onGo: (href: string) => void }) {
  const [q, setQ] = useState('');
  const [remote, setRemote] = useState<Group[]>([]);
  const [busy, setBusy] = useState(false);
  const [sel, setSel] = useState(0);
  const box = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => { box.current?.focus(); }, []);
  useEffect(() => {
    if (q.trim().length < 2) { setRemote([]); return; }
    setBusy(true);
    const t = setTimeout(() => adminFetch<{ groups: Group[] }>(`/admin/search/quick?q=${encodeURIComponent(q.trim())}`).then((r) => setRemote(r.groups)).catch(() => setRemote([])).finally(() => setBusy(false)), 200);
    return () => clearTimeout(t);
  }, [q]);
  const pages = useMemo(() => {
    const f = fold(q.trim());
    return items.filter((i) => !f || fold(`${i.label} ${i.keywords ?? ''}`).includes(f)).slice(0, f ? 6 : 8);
  }, [items, q]);
  const flat: Hit[] = [...pages.map((p) => ({ title: p.label, sub: 'Stranica', href: p.href })), ...remote.flatMap((g) => g.items)];
  useEffect(() => { setSel(0); }, [q, remote.length]);
  useEffect(() => { list.current?.querySelector(`[data-i="${sel}"]`)?.scrollIntoView({ block: 'nearest' }); }, [sel]);
  function key(e: React.KeyboardEvent) {
    if (e.key === 'Escape') { e.preventDefault(); onClose(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(flat.length - 1, s + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
    else if (e.key === 'Enter' && flat[sel]) { e.preventDefault(); onGo(flat[sel].href); }
  }
  let idx = -1;
  const row = (h: Hit, Icon?: React.FC<any>) => {
    idx++; const i = idx;
    return (
      <li key={`${h.href}-${i}`} data-i={i} role="option" aria-selected={sel === i}>
        <button type="button" onMouseMove={() => setSel(i)} onClick={() => onGo(h.href)} className={`flex w-full items-center gap-3 rounded-[8px] px-3 py-2 text-left ${sel === i ? 'bg-[#f5f5f5]' : ''}`}>
          {Icon ? <Icon size={20} className="shrink-0 text-[#737373]" /> : <span className="size-2 shrink-0 rounded-full bg-[var(--br-300)]" />}
          <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-medium text-[#171717]">{h.title}</span>{h.sub && h.sub !== 'Stranica' && <span className="block truncate text-[12px] text-[#737373]">{h.sub}</span>}</span>
          {sel === i && <ArrowRight size={16} className="shrink-0 text-[#a3a3a3]" />}
        </button>
      </li>
    );
  };
  return (
    <>
      <div className="fixed inset-0 z-[70] bg-[#0a0d12]/60 backdrop-blur-[2px]" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label="Pretraga CMS-a" className="fixed left-1/2 top-[10vh] z-[71] w-[calc(100%-32px)] max-w-[640px] -translate-x-1/2 overflow-hidden rounded-[12px] bg-white shadow-[0_24px_48px_-12px_rgba(10,13,18,0.18)] ring-1 ring-[#e5e5e5]">
        <div className="flex items-center gap-3 border-b border-[#e5e5e5] px-4">
          <SearchLg size={20} className="shrink-0 text-[#a3a3a3]" />
          <input ref={box} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={key} role="combobox" aria-expanded="true" aria-controls="cmdk-list" aria-autocomplete="list"
            placeholder="Traži stranicu, objavu, dokument, osobu…" style={{ boxShadow: "none", outline: "none" }} className="h-14 min-w-0 flex-1 border-0 bg-transparent p-0 text-[16px] text-[#171717] placeholder:text-[#737373] !shadow-none focus:outline-none focus:ring-0" />
          <kbd className="rounded-[4px] px-1.5 text-[12px] leading-[18px] font-medium text-[#737373] ring-1 ring-inset ring-[#e5e5e5]">Esc</kbd>
        </div>
        <ul ref={list} id="cmdk-list" role="listbox" className="max-h-[60vh] overflow-y-auto p-2">
          {pages.length > 0 && <li className="px-3 pb-1 pt-2 text-[12px] font-semibold text-[#737373]" role="presentation">Stranice</li>}
          {pages.map((p) => row({ title: p.label, sub: 'Stranica', href: p.href }, p.icon))}
          {remote.map((g) => [<li key={g.key} role="presentation" className="px-3 pb-1 pt-3 text-[12px] font-semibold text-[#737373]">{g.label}</li>, ...g.items.map((h) => row(h))])}
          {q.trim().length >= 2 && !busy && flat.length === 0 && <li className="px-3 py-6 text-center text-[14px] text-[#525252]">Nema rezultata za „{q.trim()}“.</li>}
          {busy && <li className="px-3 py-2 text-[12px] text-[#737373]">Tražim…</li>}
        </ul>
        <p className="flex gap-4 border-t border-[#e5e5e5] px-4 py-2 text-[12px] text-[#737373]"><span>↑↓ izbor</span><span>Enter otvara</span><span>Ctrl/⌘ K otvara pretragu</span></p>
      </div>
    </>
  );
}
