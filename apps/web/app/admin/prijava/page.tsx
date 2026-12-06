'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { login, verifyMfa } from '@/lib/adminApi';
import { btnPrimary, input } from '@/components/admin/ui';
import { AlertCircle, ArrowLeft, Eye, EyeOff, Phone01, ShieldTick } from '@untitledui/icons';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [mfaToken, setMfaToken] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [useRecovery, setUseRecovery] = useState(false);
  // U izradi (ADR 0039): CMS je preusmjerio ovamo jer pristup ima samo administrator platforme
  const [izrada, setIzrada] = useState(false);
  useEffect(() => { setIzrada(new URLSearchParams(location.search).has('izrada')); }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      if (mfaToken) {
        await verifyMfa(mfaToken, code);
        router.replace('/admin');
        return;
      }
      const r = await login(email, password);
      if (r.mfaToken) { setMfaToken(r.mfaToken); setPassword(''); return; }
      router.replace(r.setupRequired ? '/admin/sigurnost?obavezno=1' : '/admin');
    } catch (e: any) {
      setErr(e.message || 'Prijava nije uspjela');
    } finally {
      setBusy(false);
    }
  }

  const [show, setShow] = useState(false);
  const field = input;

  // Untitled UI PRO – "Log in / Split mockup" (1646:403218)
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-cm-app px-4 py-12">
          <div className="flex w-full max-w-[440px] flex-col items-center gap-6">
            <a href="/" aria-label="Javni portal" className="flex items-center gap-2.5"><span className="flex size-8 items-center justify-center rounded-[8px] bg-cm-br text-[14px] font-semibold text-cm-tnb">M</span><span className="text-[18px] leading-7 font-semibold text-cm-t1">MTTO CMS</span></a>
            <div className="flex w-full flex-col gap-5 rounded-[16px] border border-cm-ob bg-cm-pov p-8 shadow-[0_12px_24px_-12px_rgba(10,13,18,0.12)]">
              <div className="flex flex-col gap-3">
                <h1 className="text-[24px] leading-8 font-semibold text-cm-t1">{mfaToken ? 'Potvrda prijave' : 'Prijava u CMS'}</h1>
                <p className="text-[14px] leading-5 text-cm-t2">{mfaToken ? (useRecovery ? 'Unesite jedan od rezervnih kodova koje ste sačuvali pri uključivanju.' : 'Unesite šestocifreni kod iz aplikacije za autentifikaciju na telefonu.') : 'Dobro došli. Unesite podatke svog službenog naloga.'}</p>
              </div>
              {izrada && <p className="rounded-[12px] bg-cm-up-bg p-4 text-[14px] leading-5 text-cm-up ring-1 ring-cm-up-ob">Portal i CMS su trenutno <strong>u izradi</strong>. Prijava je moguća samo administratoru platforme.</p>}
              <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
                {mfaToken ? (
                  <div className="flex flex-col gap-4">
                    <label className="flex flex-col gap-1.5">
                      <span className="text-[14px] leading-5 font-medium text-cm-t2">{useRecovery ? 'Rezervni kod' : 'Kod za potvrdu'}</span>
                      <input key={useRecovery ? 'rc' : 'otp'} className={`${field} tracking-[0.3em] text-center font-medium`} autoFocus required value={code} onChange={(e) => setCode(useRecovery ? e.target.value.toUpperCase() : e.target.value.replace(/\D/g, '').slice(0, 6))}
                        inputMode={useRecovery ? 'text' : 'numeric'} autoComplete="one-time-code" placeholder={useRecovery ? 'XXXX-XXXX' : '000000'} maxLength={useRecovery ? 9 : 6} aria-describedby="mfa-help" />
                    </label>
                    <p id="mfa-help" className="flex items-center gap-2 text-[14px] leading-5 text-cm-t2"><Phone01 size={16} className="text-cm-i2" />Kod se mijenja svakih 30 sekundi.</p>
                    <div className="flex items-center justify-between gap-2 text-[14px] leading-5">
                      <button type="button" className="inline-flex items-center gap-1 font-semibold text-cm-t2 hover:text-cm-t1" onClick={() => { setMfaToken(null); setCode(''); setErr(null); setUseRecovery(false); }}><ArrowLeft size={16} />Nazad</button>
                      <button type="button" className="font-semibold text-cm-tb hover:underline" onClick={() => { setUseRecovery((v) => !v); setCode(''); setErr(null); }}>{useRecovery ? 'Koristi kod iz aplikacije' : 'Nemate telefon? Rezervni kod'}</button>
                    </div>
                  </div>
                ) : (<>
                <div className="flex flex-col gap-5">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[14px] leading-5 font-medium text-cm-t1">E-mail</span>
                    <input className={field} type="email" autoComplete="username" placeholder="ime.prezime@mtto.gov.ba" required value={email} onChange={(e) => setEmail(e.target.value)} />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[14px] leading-5 font-medium text-cm-t1">Lozinka</span>
                    <span className="relative">
                      <input className={`${field} pr-11`} type={show ? 'text' : 'password'} autoComplete="current-password" placeholder="••••••••••••" required value={password} onChange={(e) => setPassword(e.target.value)} />
                      <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Sakrij lozinku' : 'Prikaži lozinku'} className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 text-cm-i2 hover:text-cm-t2">{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
                    </span>
                  </label>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] leading-[18px] text-cm-t3">Sesija traje 8 sati</span>
                  <a href="mailto:info@mtto.gov.ba?subject=CMS%20%E2%80%93%20zaboravljena%20lozinka" className="text-[12px] leading-[18px] font-semibold text-cm-tb hover:underline">Zaboravljena lozinka</a>
                </div>
                </>)}
                {err && <p role="alert" className="flex items-start gap-2 p-3 rounded-[8px] border border-cm-er-ob bg-cm-er-bg text-cm-er text-[14px] leading-5"><AlertCircle size={20} className="shrink-0" />{err}</p>}
                <button className={`${btnPrimary} w-full`} disabled={busy}>{busy ? 'Provjera…' : mfaToken ? 'Potvrdi' : 'Prijavi se'}</button>
              </form>
              <p className="text-center text-[14px] leading-5 text-cm-t2">Nemate nalog? <a href="mailto:tajnik@mtto.gov.ba?subject=CMS%20%E2%80%93%20zahtjev%20za%20nalog" className="hover:text-cm-tb hover:underline">Zatražite pristup</a></p>
            </div>
            <footer className="text-center text-[12px] leading-[18px] text-cm-t3">© {new Date().getFullYear()} Ministarstvo trgovine, turizma i zaštite okoliša HNK</footer>
          </div>
    </div>
  );
}
