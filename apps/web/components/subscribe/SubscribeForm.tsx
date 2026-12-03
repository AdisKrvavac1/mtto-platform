'use client';
import { useState } from 'react';
import { CheckCircle } from '@untitledui/icons';
import { HumanCheck, btnP, fieldCls, labelCls } from '@/components/site/CaseForm';
import { TOPICS } from '@/lib/subscribeTopics';


/** Prijava na obavijesti (F4-11): teme, ALTCHA, privola. Potvrda stiže e-mailom. */
export default function SubscribeForm({ email = '', consent }: { email?: string; consent: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState('');
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (!fd.get('altcha')) return setErr('Pričekajte trenutak da se završi provjera da niste robot, pa pošaljite ponovo.');
    if (!fd.get('consent')) return setErr('Za pretplatu je potrebna vaša saglasnost.');
    setBusy(true); setErr('');
    try {
      const r = await fetch('/api/subscriptions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: fd.get('email'), topics: fd.getAll('topics'), lang: document.documentElement.lang || 'bs', altcha: fd.get('altcha'), website: fd.get('website') }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(Array.isArray(j.message) ? j.message[0] : j.message || 'Prijava nije uspjela. Pokušajte ponovo.');
      setDone(j.message || 'Poslali smo vam e-mail za potvrdu.');
    } catch (x: any) { setErr(x.message); } finally { setBusy(false); }
  }
  if (done) return (
    <div role="status" className="flex gap-3 rounded-[12px] bg-[#ecfdf3] p-5 ring-1 ring-inset ring-[#abefc6]">
      <CheckCircle size={24} className="shrink-0 text-[#079455]" />
      <div><p className="text-[16px] font-semibold text-[#074d31]">Provjerite e-mail</p><p className="mt-1 text-[14px] leading-5 text-[#085d3a]">{done} Ako poruka ne stigne za nekoliko minuta, pogledajte i folder neželjene pošte.</p></div>
    </div>
  );
  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="sub-email" className={labelCls}>E-mail adresa</label>
        <input id="sub-email" name="email" type="email" required autoComplete="email" defaultValue={email} placeholder="ime@primjer.ba" className={`${fieldCls} h-11`} />
      </div>
      <fieldset className="flex flex-col gap-3">
        <legend className={`${labelCls} mb-1`}>Šta želite primati</legend>
        {TOPICS.map(([k, l, d]) => (
          <label key={k} className="flex cursor-pointer items-start gap-3 rounded-[12px] p-4 ring-1 ring-inset ring-[#e5e5e5] has-[:checked]:bg-[var(--br-25)] has-[:checked]:ring-[var(--br-300)]">
            <input type="checkbox" name="topics" value={k} defaultChecked={k !== 'SAOPCENJE'} className="mt-0.5 size-4 accent-[var(--br-600)]" />
            <span><span className="block text-[14px] leading-5 font-medium text-[#262626]">{l}</span><span className="block text-[14px] leading-5 text-[#525252]">{d}</span></span>
          </label>
        ))}
      </fieldset>
      <p className="text-[14px] leading-5 text-[#525252]">Šaljemo najviše jedan e-mail dnevno, samo kad ima novih objava.</p>
      <label className="flex items-start gap-3 text-[14px] leading-5 text-[#404040]"><input type="checkbox" name="consent" value="1" required className="mt-0.5 size-4 shrink-0 accent-[var(--br-600)]" />{consent}</label>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      <HumanCheck />
      {err && <p role="alert" className="text-[14px] text-[#b42318]">{err}</p>}
      <button type="submit" disabled={busy} className={`${btnP} self-start`}>{busy ? 'Šaljem…' : 'Pretplati se'}</button>
    </form>
  );
}
