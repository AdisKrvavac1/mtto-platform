'use client';
import { useEffect, useState } from 'react';
import { Bell01, BellOff01 } from '@untitledui/icons';
import { TOPICS } from '@/lib/subscribeTopics';
import { btnP, btnS } from '@/components/site/CaseForm';

type State = 'hidden' | 'ios-install' | 'blocked' | 'off' | 'on' | 'busy';

const b64 = (s: string) => { const p = '='.repeat((4 - (s.length % 4)) % 4); const raw = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(raw, (c) => c.charCodeAt(0)); };

/** F4-11: obavijesti u pregledniku. Ne prikazuje se ako server nema VAPID ključeve ili preglednik ne podržava push. */
export default function PushToggle() {
  const [state, setState] = useState<State>('hidden');
  const [key, setKey] = useState('');
  const [topics, setTopics] = useState<string[]>(['VIJEST', 'JAVNI_POZIV']);
  const [err, setErr] = useState('');

  useEffect(() => {
    (async () => {
      const r = await fetch('/api/push/key').catch(() => null);
      if (!r?.ok) return;
      setKey((await r.json()).publicKey);
      const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
      const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone;
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) return setState(ios && !standalone ? 'ios-install' : 'hidden');
      if (Notification.permission === 'denied') return setState('blocked');
      const reg = await navigator.serviceWorker.getRegistration('/');
      setState((await reg?.pushManager.getSubscription()) ? 'on' : 'off');
    })().catch(() => {});
  }, []);

  async function enable() {
    setErr(''); setState('busy');
    try {
      if ((await Notification.requestPermission()) !== 'granted') return setState('blocked');
      const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
      await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) }));
      const r = await fetch('/api/push/subscriptions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subscription: sub.toJSON(), topics, lang: document.documentElement.lang || 'bs' }) });
      if (!r.ok) { const j = await r.json().catch(() => ({})); await sub.unsubscribe(); throw new Error(j.message || 'Uključivanje nije uspjelo.'); }
      setState('on');
    } catch (e: any) { setErr(e.message || 'Uključivanje nije uspjelo.'); setState('off'); }
  }
  async function disable() {
    setState('busy');
    try {
      const sub = await (await navigator.serviceWorker.getRegistration('/'))?.pushManager.getSubscription();
      if (sub) { await fetch('/api/push/subscriptions', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) }); await sub.unsubscribe(); }
      setState('off');
    } catch { setState('on'); }
  }

  if (state === 'hidden') return null;
  const box = 'rounded-[12px] bg-[#fafafa] p-6 ring-1 ring-inset ring-[#e5e5e5]';
  const head = <h2 className="flex items-center gap-2 text-[18px] leading-7 font-semibold text-[#171717]"><Bell01 size={20} className="text-[var(--br-600)]" />Obavijesti u pregledniku</h2>;
  if (state === 'ios-install') return <div className={box}>{head}<p className="mt-2 text-[14px] leading-5 text-[#525252]">Na iPhoneu i iPadu obavijesti rade kad portal dodate na početni ekran: Dijeli → Dodaj na početni ekran, pa otvorite portal s ikone i vratite se ovdje.</p></div>;
  if (state === 'blocked') return <div className={box}>{head}<p className="mt-2 text-[14px] leading-5 text-[#525252]">Obavijesti su blokirane u postavkama preglednika za ovu stranicu. Dozvolite ih tamo, pa osvježite stranicu.</p></div>;
  return (
    <div className={box}>
      {head}
      {state === 'on' ? (
        <>
          <p className="mt-2 text-[14px] leading-5 text-[#525252]">Uključene su u ovom pregledniku. Javljamo se samo kad ima novih objava, između 7 i 21 sat.</p>
          <button type="button" onClick={disable} className={`${btnS} mt-4`}><BellOff01 size={20} />Isključi</button>
        </>
      ) : (
        <>
          <p className="mt-2 text-[14px] leading-5 text-[#525252]">Bez e-maila: obavijest stiže na ovaj uređaj čim se pojavi nova objava.</p>
          <fieldset className="mt-4 flex flex-col gap-2">
            <legend className="sr-only">Vrste obavijesti u pregledniku</legend>
            {TOPICS.map(([k, l]) => <label key={k} className="flex items-center gap-2.5 text-[14px] text-[#262626]"><input type="checkbox" className="size-4 accent-[var(--br-600)]" checked={topics.includes(k)} onChange={(e) => setTopics(e.target.checked ? [...topics, k] : topics.filter((x) => x !== k))} />{l}</label>)}
          </fieldset>
          {err && <p role="alert" className="mt-3 text-[14px] text-[#b42318]">{err}</p>}
          <button type="button" onClick={enable} disabled={state === 'busy' || !topics.length} className={`${btnP} mt-4`}><Bell01 size={20} />{state === 'busy' ? 'Uključujem…' : 'Uključi obavijesti'}</button>
        </>
      )}
    </div>
  );
}
