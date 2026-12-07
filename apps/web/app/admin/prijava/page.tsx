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

  // Figma 331:98928 „13 Prijava na portal“: lijevo obrazac 640 (p120), desno tamni pregled CMS-a 800.
  const lbl = 'text-[14px] leading-5 font-semibold text-[#404040]';
  const fld = 'h-12 w-full rounded-[6px] border border-[#d4d4d4] bg-white px-3.5 text-[16px] leading-6 text-[#171717] placeholder:text-[#737373] focus:border-[#0b3a6b] focus:outline-none focus:ring-4 focus:ring-[var(--br-ring)]';
  return (
    <div className="flex min-h-screen bg-white">
      <div className="flex w-full flex-col justify-center px-5 py-14 lg:w-[640px] lg:shrink-0 lg:p-[120px]">
        <div className="flex w-full max-w-[400px] flex-col gap-6">
          <a href="/" aria-label="Javni portal" className="self-start"><img src="/mtto-logo.svg" alt="Ministarstvo trgovine, turizma i zaštite okoliša HNK" className="h-[42px] w-auto" /></a>
          <span className="self-start rounded-[4px] border border-[#87a5c7] py-1 pl-2 pr-[9px] text-[11px] leading-[14px] font-semibold uppercase tracking-[0.06em] text-[#062343]">CMS · MTTO HNK</span>
          <div className="flex flex-col gap-3">
            <p className="text-[14px] leading-5 font-semibold text-[#0b3a6b]">Službeni nalog</p>
            <h1 className="text-[30px] leading-[38px] font-semibold text-[#171717] lg:text-[36px] lg:leading-[44px]">{mfaToken ? 'Potvrda prijave' : 'Prijava u CMS'}</h1>
            <p className="text-[16px] leading-6 text-[#525252] lg:text-[18px] lg:leading-7">{mfaToken ? (useRecovery ? 'Unesite jedan od rezervnih kodova koje ste sačuvali pri uključivanju.' : 'Unesite šestocifreni kod iz aplikacije za autentifikaciju na telefonu.') : 'Dobro došli. Unesite podatke svog službenog naloga.'}</p>
          </div>
          {izrada && <p className="rounded-[12px] border border-[#fedf89] bg-[#fffaeb] p-4 text-[14px] leading-5 text-[#93370d]">Portal i CMS su trenutno <strong>u izradi</strong>. Prijava je moguća samo administratoru platforme.</p>}
          <form onSubmit={submit} className="flex flex-col gap-6" noValidate>
            {mfaToken ? (
              <div className="flex flex-col gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className={lbl}>{useRecovery ? 'Rezervni kod' : 'Kod za potvrdu'}</span>
                  <input key={useRecovery ? 'rc' : 'otp'} className={`${fld} text-center font-medium tracking-[0.3em]`} autoFocus required value={code} onChange={(e) => setCode(useRecovery ? e.target.value.toUpperCase() : e.target.value.replace(/\D/g, '').slice(0, 6))}
                    inputMode={useRecovery ? 'text' : 'numeric'} autoComplete="one-time-code" placeholder={useRecovery ? 'XXXX-XXXX' : '000000'} maxLength={useRecovery ? 9 : 6} aria-describedby="mfa-help" />
                </label>
                <p id="mfa-help" className="flex items-center gap-2 text-[14px] leading-5 text-[#737373]"><Phone01 size={16} />Kod se mijenja svakih 30 sekundi.</p>
                <div className="flex items-center justify-between gap-2 text-[14px] leading-5">
                  <button type="button" className="inline-flex items-center gap-1 font-semibold text-[#525252] hover:text-[#171717]" onClick={() => { setMfaToken(null); setCode(''); setErr(null); setUseRecovery(false); }}><ArrowLeft size={16} />Nazad</button>
                  <button type="button" className="font-semibold text-[#062343] hover:underline" onClick={() => { setUseRecovery((v) => !v); setCode(''); setErr(null); }}>{useRecovery ? 'Koristi kod iz aplikacije' : 'Nemate telefon? Rezervni kod'}</button>
                </div>
              </div>
            ) : (
              <>
                <label className="flex flex-col gap-1.5"><span className={lbl}>E-mail</span><input className={fld} type="email" autoComplete="username" placeholder="ime.prezime@mtto.gov.ba" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
                <label className="flex flex-col gap-1.5"><span className={lbl}>Lozinka</span>
                  <span className="relative"><input className={`${fld} pr-11`} type={show ? 'text' : 'password'} autoComplete="current-password" placeholder="••••••••••" required value={password} onChange={(e) => setPassword(e.target.value)} />
                    <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Sakrij lozinku' : 'Prikaži lozinku'} className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-[6px] text-[#6b6b6b] hover:text-[#404040]">{show ? <EyeOff size={16} /> : <Eye size={16} />}</button></span>
                  <span className="text-[14px] leading-5 text-[#737373]">Sesija traje 8 sati.</span>
                </label>
              </>
            )}
            {err && <p role="alert" className="flex items-start gap-2 rounded-[8px] border border-[#fecdca] bg-[#fef3f2] p-3 text-[14px] leading-5 text-[#b42318]"><AlertCircle size={20} className="shrink-0" />{err}</p>}
            <div className="flex flex-col gap-3">
              <button className="inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-[6px] bg-[#062343] px-[22px] text-[16px] font-semibold text-white hover:bg-[#0b3a6b] disabled:opacity-60" disabled={busy}>{busy ? 'Provjera…' : mfaToken ? 'Potvrdi' : 'Prijavi se'}</button>
              {!mfaToken && <a href="mailto:info@mtto.gov.ba?subject=CMS%20%E2%80%93%20zaboravljena%20lozinka" className="inline-flex h-[52px] w-full items-center justify-center rounded-[6px] border border-[#d4d4d4] bg-white px-[22px] text-[16px] font-semibold text-[#062343] hover:bg-[#f5f8fc]">Zaboravljena lozinka</a>}
            </div>
          </form>
          <p className="flex gap-3.5 text-[18px] leading-[31px] text-[#404040]"><span aria-hidden className="mt-[11px] size-2 shrink-0 bg-[var(--mtto-institution-herzeg-gold)]" /><span>Nemate nalog? Zatražite pristup na <a href="mailto:tajnik@mtto.gov.ba?subject=CMS%20%E2%80%93%20zahtjev%20za%20nalog" className="font-semibold text-[#062343] hover:underline">tajnik@mtto.gov.ba</a>.</span></p>
        </div>
      </div>
      <div className="hidden flex-1 flex-col justify-center gap-6 bg-[#041529] px-20 py-[120px] lg:flex">
        <div className="flex max-w-[640px] flex-col gap-3">
          <p className="text-[14px] leading-5 font-semibold text-[var(--mtto-institution-herzeg-gold)]">CMS · MTTO HNK</p>
          <h2 className="text-[36px] leading-[44px] font-semibold text-white">Uređivanje portala na jednom mjestu</h2>
          <p className="text-[18px] leading-7 text-[#b5c8de]">Vijesti, javni pozivi, registri, dokumenti i prijave građana — za službenike Ministarstva.</p>
        </div>
        <figure className="flex max-w-[640px] flex-col gap-2">
          <span className="flex h-[360px] items-center justify-center rounded-[20px] border border-dashed border-[#5479a8] bg-[#051c36]"><img src="/mtto-logo-bijeli.svg" alt="" className="h-16 w-auto opacity-60" /></span>
          <figcaption className="text-[14px] leading-5 text-[#87a5c7]">Pregled kontrolne ploče CMS-a</figcaption>
        </figure>
        <p className="text-[12px] leading-[18px] text-[#87a5c7]">© {new Date().getFullYear()} Ministarstvo trgovine, turizma i zaštite okoliša HNK</p>
      </div>
    </div>
  );
}
