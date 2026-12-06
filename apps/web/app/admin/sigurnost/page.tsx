'use client';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { adminFetch, refreshUser, updateUser } from '@/lib/adminApi';
import { Badge, Card, CardHeader, PageTitle, Panel, Switch, btnPrimary, btnSecondary, input, useToast } from '@/components/admin/ui';
import { AlertTriangle, Copy01, Download01, Lock01, Phone01, RefreshCw01, ShieldTick } from '@untitledui/icons';

type Me = { name: string; email: string; mfaEnabled: boolean; sessionMfa: boolean; mfaRequired: boolean; recoveryLeft: number };
type Setup = { qr: string; secret: string };

function CodeInput({ value, onChange, id }: { value: string; onChange: (v: string) => void; id: string }) {
  return (
    <input id={id} className={`${input} !w-[180px] text-center tracking-[0.3em] font-medium`} inputMode="numeric" autoComplete="one-time-code" placeholder="000000"
      maxLength={6} value={value} onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))} />
  );
}

function RecoveryCodes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const text = `MTTO CMS – rezervni kodovi za dvofaktorsku prijavu\nSvaki kod se može iskoristiti samo jednom.\n\n${codes.join('\n')}\n`;
  return (
    <div className="space-y-4">
      <p className="flex items-start gap-2 rounded-[8px] bg-cm-up-bg p-3 text-[14px] leading-5 text-cm-up ring-1 ring-inset ring-cm-up-ob">
        <AlertTriangle size={20} className="shrink-0" />
        Sačuvajte ove kodove na sigurnom mjestu. Prikazuju se samo sada, a trebaju vam ako izgubite telefon.
      </p>
      <ul className="grid max-w-[360px] grid-cols-2 gap-2 font-mono text-[15px] text-cm-t1">
        {codes.map((c) => <li key={c} className="rounded-[6px] bg-cm-pov2 px-3 py-2 text-center ring-1 ring-inset ring-cm-ob">{c}</li>)}
      </ul>
      <div className="flex flex-wrap gap-3">
        <button type="button" className={btnSecondary} onClick={() => navigator.clipboard?.writeText(text)}><Copy01 />Kopiraj</button>
        <a className={btnSecondary} href={`data:text/plain;charset=utf-8,${encodeURIComponent(text)}`} download="mtto-cms-rezervni-kodovi.txt"><Download01 />Preuzmi .txt</a>
        <button type="button" className={btnPrimary} onClick={onDone}>Sačuvao sam kodove</button>
      </div>
    </div>
  );
}

function SecurityPage() {
  const forced = useSearchParams().get('obavezno') === '1';
  const toast = useToast();
  const [me, setMe] = useState<Me | null>(null);
  const [setup, setSetup] = useState<Setup | null>(null);
  const [code, setCode] = useState('');
  const [codes, setCodes] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [disable, setDisable] = useState({ password: '', code: '' });
  const [regen, setRegen] = useState('');

  const load = () => adminFetch<Me>('/auth/me').then(setMe).catch((e) => toast.err(e.message));
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function run<T>(fn: () => Promise<T>) {
    setBusy(true);
    try { return await fn(); } catch (e: any) { toast.err(e.message); return undefined; } finally { setBusy(false); }
  }

  const start = () => run(async () => { setSetup(await adminFetch<Setup>('/auth/mfa/setup', { method: 'POST' })); setCode(''); });
  const enable = () => run(async () => {
    const r = await adminFetch<{ recoveryCodes: string[] }>('/auth/mfa/enable', { method: 'POST', body: JSON.stringify({ code }) });
    updateUser({ mfaEnabled: true });
    setCodes(r.recoveryCodes); setSetup(null); setCode('');
    toast.ok('Dvofaktorska prijava je uključena');
    await load();
  });
  const newCodes = () => run(async () => {
    const r = await adminFetch<{ recoveryCodes: string[] }>('/auth/mfa/recovery', { method: 'POST', body: JSON.stringify({ code: regen }) });
    setCodes(r.recoveryCodes); setRegen('');
    await load();
  });
  const turnOff = () => run(async () => {
    await adminFetch('/auth/mfa/disable', { method: 'POST', body: JSON.stringify(disable) });
    updateUser({ mfaEnabled: false });
    setDisable({ password: '', code: '' });
    toast.ok('Dvofaktorska prijava je isključena');
    await load();
  });

  return (
    <>
      <PageTitle kicker="Dvofaktorska prijava štiti CMS i kad neko sazna vašu lozinku." title="Sigurnost naloga" />

      {forced && me && !me.mfaEnabled && (
        <p role="alert" className="mt-6 flex items-start gap-3 rounded-[12px] bg-cm-er-bg p-4 text-[14px] leading-5 text-cm-er ring-1 ring-inset ring-cm-er-ob">
          <Lock01 size={20} className="shrink-0" />
          Dvofaktorska prijava je obavezna za sve korisnike CMS-a. Uključite je da biste nastavili s radom.
        </p>
      )}

      <div className="grid items-start gap-[var(--cm-razmak-sekcija)] xl:grid-cols-[minmax(0,1fr)_400px]">
      <Card>
        <CardHeader
          title="Dvofaktorska prijava (MFA)"
          badge={me ? (me.mfaEnabled ? <Badge tone="success" dot>Uključena</Badge> : <Badge tone="warning" dot>Isključena</Badge>) : undefined}
          description="Pri svakoj prijavi, pored lozinke, unosite kod iz aplikacije na telefonu: Google Authenticator, Microsoft Authenticator, Authy ili sličnu."
        />
        <div className="space-y-6 p-4 md:p-6">
          {!me && <p className="text-[14px] text-cm-t2">Učitavanje…</p>}

          {codes && <RecoveryCodes codes={codes} onDone={() => { setCodes(null); if (forced) location.href = '/admin'; }} />}

          {me && !me.mfaEnabled && !setup && !codes && (
            <div className="flex flex-wrap items-center gap-4">
              <span className="flex size-12 items-center justify-center rounded-[10px] ring-1 ring-inset ring-cm-ob"><Phone01 size={24} className="text-cm-t2" /></span>
              <p className="max-w-[520px] flex-1 text-[14px] leading-5 text-cm-t2">Postavljanje traje oko minutu. Trebat će vam telefon s instaliranom aplikacijom za autentifikaciju.</p>
              <button type="button" className={btnPrimary} disabled={busy} onClick={start}><ShieldTick />Uključi dvofaktorsku prijavu</button>
            </div>
          )}

          {setup && (
            <ol className="grid gap-6 lg:grid-cols-[auto_minmax(0,1fr)]">
              <li className="flex flex-col items-start gap-3">
                <span className="text-[14px] font-semibold text-cm-t1">1. Skenirajte QR kod aplikacijom</span>
                <img src={setup.qr} alt="QR kod za aplikaciju za autentifikaciju" width={220} height={220} className="rounded-[8px] ring-1 ring-inset ring-cm-ob" />
              </li>
              <li className="flex flex-col gap-4">
                <div>
                  <span className="text-[14px] font-semibold text-cm-t1">Ne možete skenirati?</span>
                  <p className="mt-1 text-[14px] leading-5 text-cm-t2">U aplikaciji odaberite ručni unos i upišite ključ:</p>
                  <code className="mt-2 inline-block rounded-[6px] bg-cm-pov2 px-3 py-2 font-mono text-[14px] tracking-wider text-cm-t1 ring-1 ring-inset ring-cm-ob">{setup.secret}</code>
                </div>
                <div className="space-y-2">
                  <label htmlFor="mfa-enable" className="block text-[14px] font-semibold text-cm-t1">2. Upišite šestocifreni kod iz aplikacije</label>
                  <div className="flex flex-wrap items-center gap-3">
                    <CodeInput id="mfa-enable" value={code} onChange={setCode} />
                    <button type="button" className={btnPrimary} disabled={busy || code.length !== 6} onClick={enable}>Potvrdi i uključi</button>
                    <button type="button" className={btnSecondary} disabled={busy} onClick={() => setSetup(null)}>Odustani</button>
                  </div>
                </div>
              </li>
            </ol>
          )}

          {me?.mfaEnabled && !codes && (
            <div className="grid gap-6 lg:grid-cols-2">
              <section className="space-y-3 rounded-[12px] p-4 ring-1 ring-inset ring-cm-ob">
                <h3 className="text-[16px] font-semibold text-cm-t1">Rezervni kodovi</h3>
                <p className="text-[14px] leading-5 text-cm-t2">Preostalo neiskorištenih kodova: <b className="text-cm-t1">{me.recoveryLeft}</b>. Novi kodovi poništavaju stare.</p>
                <div className="flex flex-wrap items-center gap-3">
                  <CodeInput id="mfa-regen" value={regen} onChange={setRegen} />
                  <button type="button" className={btnSecondary} disabled={busy || regen.length !== 6} onClick={newCodes}><RefreshCw01 />Novi kodovi</button>
                </div>
              </section>
              <section className="space-y-3 rounded-[12px] p-4 ring-1 ring-inset ring-cm-ob">
                <h3 className="text-[16px] font-semibold text-cm-t1">Isključivanje</h3>
                {me.mfaRequired ? (
                  <p className="text-[14px] leading-5 text-cm-t2">Dvofaktorska prijava je obavezna za sve korisnike CMS-a i ne može se isključiti.</p>
                ) : (
                  <>
                    <p className="text-[14px] leading-5 text-cm-t2">Potvrdite lozinkom i kodom iz aplikacije.</p>
                    <div className="flex flex-wrap items-center gap-3">
                      <input type="password" aria-label="Lozinka" autoComplete="current-password" placeholder="Lozinka" className={`${input} !w-[200px]`} value={disable.password} onChange={(e) => setDisable((d) => ({ ...d, password: e.target.value }))} />
                      <CodeInput id="mfa-off" value={disable.code} onChange={(v) => setDisable((d) => ({ ...d, code: v }))} />
                      <button type="button" className={btnSecondary} disabled={busy || !disable.password || disable.code.length !== 6} onClick={turnOff}>Isključi</button>
                    </div>
                  </>
                )}
              </section>
            </div>
          )}
        </div>
      </Card>
      <LookPanel />
      </div>
      {toast.node}
    </>
  );
}

export default function Page() {
  return <Suspense fallback={null}><SecurityPage /></Suspense>;
}

/** Izgled sučelja (Figma „Sigurnost naloga“): brzi prekidači za temu i gustinu; ostalo u Postavke → Izgled. */
function LookPanel() {
  const [ui, setUi] = useState<Record<string, any> | null>(null);
  useEffect(() => { adminFetch<{ ui: Record<string, any> }>('/admin/me').then((m) => setUi(m.ui ?? {})).catch(() => setUi({})); }, []);
  async function save(patch: Record<string, any>) {
    const next = { ...(ui ?? {}), ...patch };
    setUi(next);
    const el = document.querySelector<HTMLElement>('.cms-theme');
    if (el) { if (patch.theme) el.dataset.tema = patch.theme === 'tamna' ? 'tamna' : 'svijetla'; if (patch.density) el.dataset.gustina = patch.density === 'compact' ? 'kompaktno' : 'udobno'; }
    try { await adminFetch('/admin/me', { method: 'PATCH', body: JSON.stringify({ ui: next }) }); await refreshUser(); } catch { /* prikaz ostaje, spremanje se ponavlja u Postavkama */ }
  }
  return (
    <Panel title="Izgled sučelja" sub="Lične postavke prikaza CMS-a.">
      <Switch label="Tamna tema" hint="Koristi tamnu temu CMS-a. Više opcija u Postavke → Izgled." disabled={!ui} checked={ui?.theme === 'tamna'} onChange={(v) => save({ theme: v ? 'tamna' : 'svijetla' })} />
      <div className="border-t border-cm-ob pt-3"><Switch label="Kompaktna gustina" hint="Manji razmaci i niži redovi tabela." disabled={!ui} checked={ui?.density === 'compact'} onChange={(v) => save({ density: v ? 'compact' : 'normal' })} /></div>
    </Panel>
  );
}
