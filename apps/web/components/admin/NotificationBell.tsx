'use client';
// Zvono u meniju CMS-a: obavještenja prijavljenog korisnika (kalendar, interne obavijesti, odobrenja, predmeti, rokovi).
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { adminFetch } from '@/lib/adminApi';
import { dateTime } from '@/lib/format';
import { Bell01, Settings01 } from '@untitledui/icons';

type N = { id: string; kind: string; title: string; body: string; url: string; readAt: string | null; createdAt: string };

export default function NotificationBell({ size = 20 }: { size?: number }) {
  const router = useRouter();
  const [d, setD] = useState<{ items: N[]; unread: number }>({ items: [], unread: 0 });
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number }>({ left: 0, top: 0 });
  const btn = useRef<HTMLButtonElement>(null); const pop = useRef<HTMLDivElement>(null);
  const load = () => adminFetch<typeof d>('/admin/notifications?limit=15').then(setD).catch(() => {});
  useEffect(() => { load(); const t = setInterval(load, 60_000); return () => clearInterval(t); }, []);
  useEffect(() => {
    if (!open) return;
    const r = btn.current!.getBoundingClientRect();
    setPos({ left: Math.max(8, Math.min(r.left, window.innerWidth - 392)), top: r.bottom + 6 });
    const out = (e: MouseEvent) => { if (!pop.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); } };
    document.addEventListener('mousedown', out); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', out); document.removeEventListener('keydown', esc); };
  }, [open]);
  async function go(n: N) {
    setOpen(false);
    if (!n.readAt) { await adminFetch('/admin/notifications/read', { method: 'POST', body: JSON.stringify({ id: n.id }) }).catch(() => {}); load(); }
    if (n.url) router.push(n.url);
  }
  return (
    <>
      <button ref={btn} type="button" onClick={() => { setOpen(!open); if (!open) load(); }} aria-haspopup="dialog" aria-expanded={open} aria-label={`Obavještenja${d.unread ? `: ${d.unread} novih` : ''}`} title="Obavještenja"
        className="relative rounded-[8px] p-2 text-[#737373] hover:bg-[#fafafa] hover:text-[#404040]">
        <Bell01 size={size} />
        {d.unread > 0 && <span className="absolute right-1 top-1 flex min-w-4 items-center justify-center rounded-full bg-[#d92d20] px-1 text-[10px] leading-4 font-semibold text-white">{d.unread > 9 ? '9+' : d.unread}</span>}
      </button>
      {open && (
        <div ref={pop} role="dialog" aria-label="Obavještenja" style={pos} className="fixed z-[60] w-[380px] max-w-[calc(100vw-16px)] overflow-hidden rounded-[12px] bg-white shadow-[0_12px_16px_-4px_rgba(10,13,18,0.08),0_4px_6px_-2px_rgba(10,13,18,0.03)] ring-1 ring-[#e5e5e5]">
          <div className="flex items-center justify-between border-b border-[#e5e5e5] px-4 py-3">
            <p className="text-[14px] font-semibold text-[#171717]">Obavještenja</p>
            <span className="flex items-center gap-1">
              {d.unread > 0 && <button type="button" className="rounded-[6px] px-2 py-1 text-[12px] font-semibold text-[var(--br-700)] hover:bg-[var(--br-50)]" onClick={async () => { await adminFetch('/admin/notifications/read', { method: 'POST', body: JSON.stringify({ all: true }) }).catch(() => {}); load(); }}>Označi sve pročitano</button>}
              <button type="button" className="rounded-[6px] p-1.5 text-[#a3a3a3] hover:bg-[#fafafa]" aria-label="Postavke obavještenja" onClick={() => { setOpen(false); router.push('/admin/postavke?tab=obavjestenja'); }}><Settings01 size={16} /></button>
            </span>
          </div>
          {d.items.length === 0 ? <p className="px-4 py-8 text-center text-[14px] text-[#525252]">Nema obavještenja.</p> : (
            <ul className="max-h-[420px] divide-y divide-[#f0f0f0] overflow-y-auto">
              {d.items.map((n) => (
                <li key={n.id}><button type="button" onClick={() => go(n)} className="flex w-full gap-3 px-4 py-3 text-left hover:bg-[#fafafa]">
                  <span className={`mt-1.5 size-2 shrink-0 rounded-full ${n.readAt ? 'bg-transparent' : 'bg-[var(--br-600)]'}`} />
                  <span className="min-w-0 flex-1">
                    <span className={`block text-[14px] leading-5 ${n.readAt ? 'text-[#404040]' : 'font-semibold text-[#171717]'}`}>{n.title}</span>
                    {n.body && <span className="block truncate text-[12px] text-[#525252]">{n.body}</span>}
                    <span className="block text-[12px] text-[#a3a3a3]">{dateTime(n.createdAt)}</span>
                  </span>
                </button></li>
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  );
}
