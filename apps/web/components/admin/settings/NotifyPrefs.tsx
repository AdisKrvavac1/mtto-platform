'use client';
// Postavke → Obavještenja: tabela prekidača po vrsti događaja (u CMS-u uvijek, e-mail i push po izboru)
// i push u ovom pregledniku (service worker /sw.js, ključ sa servera).
import { useEffect, useState } from 'react';
import { adminFetch } from '@/lib/adminApi';
import { Badge, Card, btnPrimary, btnSecondary, td, th, tr } from '@/components/admin/ui';
import { Bell01, CheckCircle } from '@untitledui/icons';
import { SectionHead } from './Row';

type Prefs = Record<string, { email: boolean; push: boolean }>;
type D = { prefs: Prefs; kinds: Record<string, string>; push: { enabled: boolean; key: string | null; devices: number } };
type Toast = { ok: (m: string) => void; err: (m: string) => void };

const b64 = (s: string) => { const p = '='.repeat((4 - (s.length % 4)) % 4); const r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...r].map((c) => c.charCodeAt(0))); };

function Switch({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)}
      className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors disabled:opacity-40 ${on ? 'bg-[var(--br-600)]' : 'bg-[#e5e5e5]'}`}>
      <span className={`absolute top-0.5 size-4 rounded-full bg-white shadow-sm transition-transform ${on ? 'translate-x-[18px]' : 'translate-x-0.5'}`} />
    </button>
  );
}

export default function NotifyPrefs({ toast }: { toast: Toast }) {
  const [d, setD] = useState<D | null>(null);
  const [here, setHere] = useState<'da' | 'ne' | 'nepodrzano'>('ne');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    adminFetch<D>('/admin/notifications/prefs').then(setD).catch((e) => toast.err(e.message));
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) { setHere('nepodrzano'); return; }
    navigator.serviceWorker.getRegistration('/').then((r) => r?.pushManager.getSubscription()).then((s) => setHere(s ? 'da' : 'ne')).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!d) return <div className="h-64 animate-pulse rounded-[12px] bg-[#f5f5f5]" />;
  async function set(kind: string, ch: 'email' | 'push', v: boolean) {
    const prefs = { ...d!.prefs, [kind]: { ...d!.prefs[kind], [ch]: v } };
    setD({ ...d!, prefs });
    try { setD(await adminFetch<D>('/admin/notifications/prefs', { method: 'POST', body: JSON.stringify({ prefs }) })); } catch (x: any) { toast.err(x.message); }
  }
  async function enablePush() {
    if (!d?.push.key) return; setBusy(true);
    try {
      if ((await Notification.requestPermission()) !== 'granted') throw new Error('Preglednik nije dozvolio obavijesti. Dozvolite ih u postavkama stranice.');
      const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
      await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(d.push.key) }));
      setD(await adminFetch<D>('/admin/notifications/push', { method: 'POST', body: JSON.stringify({ subscription: sub.toJSON() }) }));
      setHere('da'); toast.ok('Push je uključen u ovom pregledniku');
    } catch (x: any) { toast.err(x.message); } finally { setBusy(false); }
  }
  async function disablePush() {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.getRegistration('/'); const sub = await reg?.pushManager.getSubscription();
      setD(await adminFetch<D>('/admin/notifications/push', { method: 'DELETE', body: JSON.stringify({ endpoint: sub?.endpoint }) }));
      await sub?.unsubscribe(); setHere('ne'); toast.ok('Push je isključen u ovom pregledniku');
    } catch (x: any) { toast.err(x.message); } finally { setBusy(false); }
  }
  return (
    <div>
      <SectionHead title="Obavještenja" sub="Šta vam CMS javlja i kojim putem. U CMS-u (zvono u meniju) vidite sve, a e-mail i push birate po vrsti.">
        <button type="button" className={btnSecondary} onClick={async () => { try { await adminFetch('/admin/notifications/test', { method: 'POST' }); toast.ok('Probna obavijest je poslana uključenim kanalima'); } catch (x: any) { toast.err(x.message); } }}><Bell01 />Pošalji probnu</button>
      </SectionHead>
      <Card className="mt-6 overflow-hidden">
        <div className="overflow-x-auto"><table className="w-full min-w-[640px]">
          <thead><tr><th className={th}>Vrsta</th><th className={`${th} text-center`}>U CMS-u</th><th className={`${th} text-center`}>E-mail</th><th className={`${th} text-center`}>Push</th></tr></thead>
          <tbody>{Object.entries(d.kinds).map(([k, label]) => (
            <tr key={k} className={tr}>
              <td className={td}><span className="font-medium text-[#171717]">{label.split(':')[0]}</span><span className="block text-[12px]">{label.split(':').slice(1).join(':').trim()}</span></td>
              <td className={`${td} text-center`}><CheckCircle size={20} className="inline text-[#17b26a]" aria-label="Uvijek" /></td>
              <td className={`${td} text-center`}><Switch on={d.prefs[k]?.email} onChange={(v) => set(k, 'email', v)} label={`E-mail: ${label}`} /></td>
              <td className={`${td} text-center`}><Switch on={d.prefs[k]?.push} disabled={!d.push.enabled} onChange={(v) => set(k, 'push', v)} label={`Push: ${label}`} /></td>
            </tr>))}</tbody>
        </table></div>
      </Card>
      <Card className="mt-6 flex flex-wrap items-center gap-4 p-5 md:p-6">
        <span className="flex size-10 items-center justify-center rounded-[8px] text-[#525252] ring-1 ring-inset ring-[#d4d4d4]"><Bell01 size={20} /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold text-[#171717]">Push u ovom pregledniku {here === 'da' && <Badge tone="success" dot>Uključen</Badge>}</p>
          <p className="text-[14px] text-[#525252]">{!d.push.enabled ? 'Push nije uključen na serveru.' : here === 'nepodrzano' ? 'Ovaj preglednik ne podržava push obavijesti.' : `Obavijesti stižu i kad CMS nije otvoren. Uređaja s pushom: ${d.push.devices}.`}</p>
        </div>
        {d.push.enabled && here !== 'nepodrzano' && (here === 'da'
          ? <button type="button" className={btnSecondary} disabled={busy} onClick={disablePush}>Isključi ovdje</button>
          : <button type="button" className={btnPrimary} disabled={busy} onClick={enablePush}>Uključi ovdje</button>)}
      </Card>
    </div>
  );
}
