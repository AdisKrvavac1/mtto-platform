'use client';
// F1-04: aktivacija naloga iz pozivnice. Token je u # dijelu adrese, pa ne ide serveru u zahtjevu za stranicu ni u logove.
import { useEffect, useState } from 'react';
import { adminFetch } from '@/lib/adminApi';
import { AlertCircle, CheckCircle, Eye, EyeOff } from '@untitledui/icons';

const field = 'w-full h-11 px-[14px] rounded-[8px] bg-cm-pov border border-cm-obj text-[16px] leading-6 text-cm-t1 placeholder:text-cm-t3 shadow-[0_1px_2px_rgba(10,13,18,0.05)] focus:outline-none focus:border-[var(--br-300)] focus:ring-4 focus:ring-[var(--br-500)]/25';

export default function ActivatePage() {
  const [token, setToken] = useState<string | null>(null);
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    const t = new URLSearchParams(location.hash.slice(1)).get('t');
    setToken(t || '');
    if (t) history.replaceState(null, '', location.pathname); // token ne ostaje u historiji preglednika
  }, []);

  const rules = [
    { ok: pw.length >= 12, label: 'Najmanje 12 znakova' },
    { ok: pw.length > 0 && pw === pw2, label: 'Obje lozinke su iste' },
  ];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    if (!rules.every((r) => r.ok)) { setErr('Lozinka ne ispunjava uslove ispod.'); return; }
    setBusy(true);
    try {
      const r = await adminFetch<{ email: string }>('/auth/activate', { method: 'POST', body: JSON.stringify({ token, password: pw }) });
      setDone(r.email);
    } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-cm-pov px-4 py-12">
      <div className="flex w-full max-w-[400px] flex-col gap-10">
        <a href="/" aria-label="Javni portal MTTO"><img src="/mtto-logo.svg" alt="Ministarstvo trgovine, turizma i zaštite okoliša HNK" className="h-12 w-auto" /></a>
        {done ? (
          <div className="flex flex-col gap-6">
            <span className="flex size-12 items-center justify-center rounded-full bg-cm-ok-bg text-cm-ok ring-8 ring-cm-ok-bg"><CheckCircle size={24} /></span>
            <div><h1 className="text-[24px] leading-8 font-semibold text-cm-t1">Nalog je aktiviran</h1>
              <p className="mt-2 text-[16px] leading-6 text-cm-t2">Prijavite se s e-mailom <strong className="text-cm-t1">{done}</strong> i novom lozinkom. Nakon prijave uključite dvofaktorsku prijavu aplikacijom na telefonu.</p></div>
            <a href="/admin/prijava" className="flex h-11 items-center justify-center rounded-[8px] bg-[var(--br-600)] text-[16px] font-semibold text-white hover:bg-[var(--br-700)]">Na prijavu</a>
          </div>
        ) : token === '' ? (
          <div className="flex flex-col gap-3">
            <h1 className="text-[24px] leading-8 font-semibold text-cm-t1">Link nije potpun</h1>
            <p className="text-[16px] leading-6 text-cm-t2">Otvorite cijeli link iz poruke administratora. Ako je link istekao, zatražite novi.</p>
          </div>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-6" noValidate>
            <div><h1 className="text-[24px] leading-8 lg:text-[30px] lg:leading-[38px] font-semibold text-cm-t1">Postavite lozinku</h1>
              <p className="mt-2 text-[16px] leading-6 text-cm-t2">Lozinka za vaš nalog u CMS-u Ministarstva. Najlakše je složiti nekoliko riječi u rečenicu koju pamtite.</p></div>
            <label className="flex flex-col gap-1.5">
              <span className="text-[14px] leading-5 font-medium text-cm-t2">Nova lozinka</span>
              <span className="relative">
                <input className={`${field} pr-11`} type={show ? 'text' : 'password'} autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} required autoFocus />
                <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Sakrij lozinku' : 'Prikaži lozinku'} className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 text-cm-i2 hover:text-cm-t2">{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
              </span>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-[14px] leading-5 font-medium text-cm-t2">Ponovite lozinku</span>
              <input className={field} type={show ? 'text' : 'password'} autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} required />
            </label>
            <ul className="flex flex-col gap-2 text-[14px] leading-5" aria-live="polite">
              {rules.map((r) => <li key={r.label} className={`flex items-center gap-2 ${r.ok ? 'text-cm-ok' : 'text-cm-t2'}`}><CheckCircle size={16} className={r.ok ? 'text-cm-ok' : 'text-cm-i2'} />{r.label}</li>)}
            </ul>
            {err && <p role="alert" className="flex items-start gap-2 rounded-[8px] border border-cm-er-ob bg-cm-er-bg p-3 text-[14px] leading-5 text-cm-er"><AlertCircle size={20} className="shrink-0" />{err}</p>}
            <button className="h-11 w-full rounded-[8px] bg-[var(--br-600)] text-[16px] font-semibold text-white hover:bg-[var(--br-700)] disabled:opacity-60" disabled={busy || token === null}>{busy ? 'Spremanje…' : 'Aktiviraj nalog'}</button>
          </form>
        )}
      </div>
    </div>
  );
}
