'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { TOPICS } from '@/lib/subscribeTopics';
import { btnP, btnS } from '@/components/site/CaseForm';

type Mode = 'potvrda' | 'odjava' | 'postavke';
const msg = (j: any, d: string) => (Array.isArray(j?.message) ? j.message[0] : j?.message) || d;

/** Potvrda, odjava i postavke pretplate preko tokena iz e-maila. Odjava traži klik (pregledači linkova ne smiju odjaviti). */
export default function TokenAction({ mode, token }: { mode: Mode; token: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'ok' | 'err'>(mode === 'odjava' ? 'idle' : 'busy');
  const [err, setErr] = useState('');
  const [sub, setSub] = useState<{ email: string; topics: string[] } | null>(null);
  const [topics, setTopics] = useState<string[]>([]);
  const api = (p: string, init?: RequestInit) => fetch(`/api/subscriptions/${p}/${encodeURIComponent(token)}`, { ...init, headers: { 'Content-Type': 'application/json' } }).then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(msg(j, 'Link nije ispravan ili je istekao.')); return j; });

  useEffect(() => {
    if (!token) { setState('err'); setErr('Link nije potpun. Otvorite ga ponovo iz e-maila.'); return; }
    if (mode === 'potvrda') api('confirm', { method: 'POST' }).then(() => setState('ok')).catch((e) => { setErr(e.message); setState('err'); });
    if (mode === 'postavke') api('manage').then((j) => { setSub(j); setTopics(j.topics); setState('idle'); }).catch((e) => { setErr(e.message); setState('err'); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, token]);

  const box = 'rounded-[12px] p-6 ring-1 ring-inset';
  if (state === 'err') return <div role="alert" className={`${box} bg-[#fef3f2] ring-[#fecdca]`}><p className="font-semibold text-[#912018]">{err}</p><Link href="/obavijesti" className="mt-3 inline-block text-[14px] font-semibold text-[var(--br-700)]">Prijava na obavijesti</Link></div>;
  if (state === 'busy' && mode !== 'postavke') return <p role="status" className="text-[16px] text-[#525252]">Obrađujem…</p>;

  if (mode === 'potvrda') return <div role="status" className={`${box} bg-[#ecfdf3] ring-[#abefc6]`}><p className="text-[18px] font-semibold text-[#074d31]">Pretplata je potvrđena</p><p className="mt-1 text-[16px] text-[#085d3a]">Prvi pregled novih objava stiže sljedećeg jutra u kojem ima nešto novo. Postavke i odjavu imate u svakoj poruci.</p></div>;

  if (mode === 'odjava') return state === 'ok'
    ? <div role="status" className={`${box} bg-[#fafafa] ring-[#e5e5e5]`}><p className="text-[18px] font-semibold text-[#171717]">Odjavljeni ste</p><p className="mt-1 text-[16px] text-[#525252]">Više nećete primati obavijesti. Pretplatiti se možete ponovo u svakom trenutku.</p></div>
    : <div className="flex flex-col items-start gap-4"><p className="text-[16px] text-[#525252]">Potvrdite da više ne želite primati obavijesti portala Ministarstva.</p><button type="button" className={btnP} disabled={state === 'busy'} onClick={() => { setState('busy'); api('unsubscribe', { method: 'POST' }).then(() => setState('ok')).catch((e) => { setErr(e.message); setState('err'); }); }}>Odjavi me</button></div>;

  if (!sub) return <p role="status" className="text-[16px] text-[#525252]">Učitavam…</p>;
  return (
    <div className="flex flex-col gap-5">
      <p className="text-[16px] text-[#525252]">Pretplata za <b className="text-[#171717]">{sub.email}</b></p>
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-[14px] font-medium text-[#404040]">Šta želite primati</legend>
        {TOPICS.map(([k, l]) => <label key={k} className="flex items-center gap-3 text-[16px] text-[#262626]"><input type="checkbox" className="size-4 accent-[var(--br-600)]" checked={topics.includes(k)} onChange={(e) => setTopics(e.target.checked ? [...topics, k] : topics.filter((x) => x !== k))} />{l}</label>)}
      </fieldset>
      {state === 'ok' && <p role="status" className="text-[14px] font-semibold text-[#067647]">Sačuvano.</p>}
      <div className="flex flex-wrap gap-3">
        <button type="button" className={btnP} disabled={!topics.length} onClick={() => api('manage', { method: 'PUT', body: JSON.stringify({ topics }) }).then(() => setState('ok')).catch((e) => { setErr(e.message); setState('err'); })}>Sačuvaj</button>
        <Link href={`/obavijesti/odjava?t=${encodeURIComponent(token)}`} className={btnS}>Odjavi se</Link>
      </div>
    </div>
  );
}
