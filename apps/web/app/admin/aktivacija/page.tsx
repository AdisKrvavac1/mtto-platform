'use client';
// F1-04: aktivacija naloga iz pozivnice. Token je u # dijelu adrese, pa ne ide serveru u zahtjevu za stranicu ni u logove.
import { useEffect, useState } from 'react';
import { adminFetch } from '@/lib/adminApi';
import { btnPrimary, input } from '@/components/admin/ui';
import { AlertCircle, CheckCircle, Eye, EyeOff } from '@untitledui/icons';

const field = input;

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
    <div className="flex min-h-screen flex-col items-center justify-center bg-cm-app px-4 py-12">
      <div className="flex w-full max-w-[440px] flex-col items-center gap-6">
        <a href="/" aria-label="Javni portal" className="flex items-center gap-2.5"><span className="flex size-8 items-center justify-center rounded-[8px] bg-cm-br text-[14px] font-semibold text-cm-tnb">M</span><span className="text-[18px] leading-7 font-semibold text-cm-t1">MTTO CMS</span></a>
        <div className="w-full rounded-[16px] border border-cm-ob bg-cm-pov p-8 shadow-[0_12px_24px_-12px_rgba(10,13,18,0.12)]">
        {done ? (
          <div className="flex flex-col gap-6">
            <span className="flex size-12 items-center justify-center rounded-full bg-cm-ok-bg text-cm-ok ring-8 ring-cm-ok-bg"><CheckCircle size={24} /></span>
            <div><h1 className="text-[24px] leading-8 font-semibold text-cm-t1">Nalog je aktiviran</h1>
              <p className="mt-2 text-[14px] leading-5 text-cm-t2">Prijavite se s e-mailom <strong className="text-cm-t1">{done}</strong> i novom lozinkom. Nakon prijave uključite dvofaktorsku prijavu aplikacijom na telefonu.</p></div>
            <a href="/admin/prijava" className={`${btnPrimary} w-full`}>Na prijavu</a>
          </div>
        ) : token === '' ? (
          <div className="flex flex-col gap-3">
            <h1 className="text-[24px] leading-8 font-semibold text-cm-t1">Link nije potpun</h1>
            <p className="text-[14px] leading-5 text-cm-t2">Otvorite cijeli link iz poruke administratora. Ako je link istekao, zatražite novi.</p>
          </div>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-6" noValidate>
            <div><h1 className="text-[24px] leading-8 font-semibold text-cm-t1">Postavite lozinku</h1>
              <p className="mt-2 text-[14px] leading-5 text-cm-t2">Lozinka za vaš nalog u CMS-u Ministarstva. Najlakše je složiti nekoliko riječi u rečenicu koju pamtite.</p></div>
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
            <button className={`${btnPrimary} w-full`} disabled={busy || token === null}>{busy ? 'Spremanje…' : 'Aktiviraj nalog'}</button>
          </form>
        )}
        </div>
        <p className="text-center text-[12px] leading-[18px] text-cm-t3">© {new Date().getFullYear()} Ministarstvo trgovine, turizma i zaštite okoliša HNK</p>
      </div>
    </div>
  );
}
