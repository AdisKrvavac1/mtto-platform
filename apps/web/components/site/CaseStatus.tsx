'use client';
// F2-05: praćenje statusa predmeta (broj + kod) i dopuna kad Ministarstvo traži dopunu.
import { useEffect, useState } from 'react';
import { CASE_STATUS, type CaseStatus } from '@/lib/cases';
import { dateLong, dateTime } from '@/lib/format';
import { Badge } from '@/components/uui';
import { FilePicker, HumanCheck, btnP, fieldCls, labelCls } from '@/components/site/CaseForm';
import { AlertCircle, ArrowRight, CheckCircle, Send01 } from '@untitledui/icons';

const dField = 'h-12 w-full rounded-[6px] border border-[#d4d4d4] bg-white px-3.5 text-[16px] leading-6 text-[#171717] placeholder:text-[#6b6b6b] focus:border-[var(--br-600)] focus:outline-none focus:ring-4 focus:ring-[var(--br-ring)]';

type Ev = { kind: string; toStatus: CaseStatus | null; statusLabel: string | null; note: string; createdAt: string };
type St = { number: string; form: string; status: CaseStatus; statusLabel: string; receivedAt: string; dueAt: string; closedAt: string | null; canSupplement: boolean; events: Ev[] };

const STEP: Record<string, string> = { PRIJEM: 'Zahtjev zaprimljen', DOPUNA_PODNOSIOCA: 'Vaša dopuna', PREGLED: 'Pregled objekta', RJESENJE: 'Rješenje' };

export default function CaseStatusLookup() {
  const [number, setNumber] = useState('');
  const [code, setCode] = useState('');
  const [st, setSt] = useState<St | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { const b = new URLSearchParams(location.search).get('broj'); if (b) setNumber(b); }, []);

  async function look(e?: React.FormEvent) {
    e?.preventDefault();
    setErr(''); setBusy(true);
    try {
      const r = await fetch('/api/cases/status', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ number, code }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.message || 'Provjera nije uspjela.');
      setSt(j);
    } catch (x: any) { setSt(null); setErr(x.message); } finally { setBusy(false); }
  }

  return (
    <div className="space-y-8">
      {/* 04 · Provjera statusa (Figma 313:79844): obrazac 832 + „Šta vidite“ 400 */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-12">
        <form onSubmit={look} className="flex flex-col gap-5 rounded-[20px] bg-[var(--br-25)] p-5 lg:flex-1 lg:p-8">
          <div className="flex flex-col gap-3"><p className="text-[14px] leading-5 font-semibold text-[var(--br-600)]">Provjera</p><h2 className="text-[30px] leading-[38px] font-semibold text-[#171717] lg:text-[36px] lg:leading-[44px]">Unesite podatke s potvrde o prijemu</h2></div>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="flex flex-col gap-1.5"><label htmlFor="broj" className="text-[14px] leading-5 font-semibold text-[#404040]">Broj predmeta</label><input id="broj" className={dField} value={number} onChange={(e) => setNumber(e.target.value)} placeholder="npr. UP/1-07-128/26" required autoComplete="off" /><span className="text-[14px] leading-5 text-[#6b6b6b]">Nalazi se na potvrdi o prijemu.</span></div>
            <div className="flex flex-col gap-1.5"><label htmlFor="kod" className="text-[14px] leading-5 font-semibold text-[#404040]">Kod za praćenje</label><input id="kod" className={dField} value={code} onChange={(e) => setCode(e.target.value)} placeholder="Kod s potvrde o prijemu" required autoComplete="off" /><span className="text-[14px] leading-5 text-[#6b6b6b]">Dobijate ga odmah po podnošenju zahtjeva.</span></div>
          </div>
          {err && <p className="flex items-start gap-2 text-[14px] text-[#b42318]" role="alert"><AlertCircle size={20} className="shrink-0" />{err}</p>}
          <div className="flex flex-col gap-3 lg:flex-row">
            <button className="inline-flex h-[52px] items-center justify-center gap-2 rounded-[6px] bg-[var(--br-700)] px-[22px] text-[16px] font-semibold text-white hover:bg-[var(--br-600)] disabled:opacity-60 lg:h-10 lg:px-4 lg:text-[14px]" disabled={busy}>Provjeri<ArrowRight size={16} /></button>
            <a href="/e-usluge/obrasci" className="inline-flex h-[52px] items-center justify-center rounded-[6px] border border-[#d4d4d4] bg-white px-[22px] text-[16px] font-semibold text-[var(--br-700)] hover:bg-[var(--br-25)] lg:h-10 lg:px-4 lg:text-[14px]">Elektronski zahtjevi</a>
          </div>
        </form>
        <div className="flex flex-col gap-4 lg:w-[400px] lg:shrink-0">
          <div className="flex flex-col gap-3"><p className="text-[14px] leading-5 font-semibold text-[var(--br-600)]">Nakon provjere</p><h2 className="text-[30px] leading-[38px] font-semibold text-[#171717] lg:text-[36px] lg:leading-[44px]">Šta vidite</h2></div>
          <ul className="flex flex-col gap-4">{['Gdje je zahtjev u postupku', 'Rok za rješavanje', 'Poruke Ministarstva', 'Dostava dopune kad se traži'].map((x) => <li key={x} className="flex gap-3.5 text-[18px] leading-[31px] text-[#404040]"><span aria-hidden className="mt-[11px] size-2 shrink-0 bg-[var(--mtto-institution-herzeg-gold)]" />{x}</li>)}</ul>
        </div>
      </div>

      {st && (
        <section aria-live="polite" className="rounded-[16px] bg-white p-6 ring-1 ring-inset ring-[#e5e5e5] md:p-8">
          <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
            <div>
              <p className="font-mono text-[14px] text-[#525252]">{st.number}</p>
              <h2 className="mt-1 text-[24px] font-semibold leading-8 text-[#171717]">{st.form}</h2>
            </div>
            <Badge tone={CASE_STATUS[st.status].tone} dot size="md">{st.statusLabel}</Badge>
          </div>
          <dl className="mt-6 grid gap-4 sm:grid-cols-3">
            <div><dt className="text-[14px] text-[#525252]">Zaprimljen</dt><dd className="text-[16px] font-medium text-[#171717]">{dateLong(st.receivedAt)}</dd></div>
            <div><dt className="text-[14px] text-[#525252]">{st.closedAt ? 'Zatvoren' : 'Rok za rješavanje'}</dt><dd className="text-[16px] font-medium text-[#171717]">{dateLong(st.closedAt ?? st.dueAt)}{st.status === 'DOPUNA' && <span className="block text-[14px] font-normal text-[#525252]">Rok miruje dok čekamo dopunu.</span>}</dd></div>
          </dl>
          <h3 className="mt-8 text-[16px] font-semibold text-[#171717]">Tok predmeta</h3>
          <ol className="mt-3">
            {st.events.map((e, i) => (
              <li key={i} className="relative border-l border-[#e5e5e5] pb-5 pl-5 last:pb-0">
                <span className="absolute -left-[5px] top-[7px] size-[9px] rounded-full bg-[var(--br-600)]" />
                <p className="text-[14px] font-medium text-[#171717]">{e.statusLabel ?? STEP[e.kind] ?? 'Korak'} <span className="font-normal text-[#6b6b6b]">· {dateTime(e.createdAt)}</span></p>
                {e.note && <p className="mt-1 whitespace-pre-wrap text-[14px] text-[#404040]">{e.note}</p>}
              </li>
            ))}
          </ol>
          {st.canSupplement && <Supplement number={st.number} code={code} onDone={() => look()} />}
        </section>
      )}
    </div>
  );
}

function Supplement({ number, code, onDone }: { number: string; code: string; onDone: () => void }) {
  const [files, setFiles] = useState<File[]>([]);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (!fd.get('altcha')) return setErr('Pričekajte da se završi provjera da niste robot.');
    const body = new FormData();
    body.append('number', number); body.append('code', code); body.append('note', String(fd.get('note') ?? '')); body.append('altcha', String(fd.get('altcha')));
    files.forEach((f) => body.append('files', f, f.name));
    setBusy(true); setErr('');
    try {
      const r = await fetch('/api/cases/supplement', { method: 'POST', body });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.message || 'Dopuna nije poslana.');
      setOk(true); setFiles([]); onDone();
    } catch (x: any) { setErr(x.message); } finally { setBusy(false); }
  }
  if (ok) return <p className="mt-8 flex items-center gap-2 rounded-[8px] bg-[#ecfdf3] p-4 text-[14px] font-medium text-[#067647] ring-1 ring-inset ring-[#abefc6]"><CheckCircle size={20} />Dopuna je poslana i dodana u predmet.</p>;
  return (
    <form onSubmit={send} className="mt-8 space-y-5 border-t border-[#e5e5e5] pt-8">
      <h3 className="text-[18px] font-semibold text-[#171717]">Dostavite dopunu</h3>
      <div><label htmlFor="note" className={labelCls}>Poruka</label><textarea id="note" name="note" rows={3} className={`${fieldCls} mt-1.5 py-2.5`} /></div>
      <FilePicker files={files} setFiles={setFiles} />
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between"><HumanCheck /><button className={btnP} disabled={busy}><Send01 size={20} />Pošalji dopunu</button></div>
      {err && <p className="text-[14px] text-[#b42318]" role="alert">{err}</p>}
    </form>
  );
}
