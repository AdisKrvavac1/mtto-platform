'use client';
// F3-05: prijava sigurnosnog propusta (ALTCHA; kontakt neobavezan, uz privolu). Prijava ide samo administratorima platforme.
import { useState } from 'react';
import { CheckCircle } from '@untitledui/icons';
import { HumanCheck, btnP, fieldCls, labelCls } from '@/components/site/CaseForm';

export default function SecurityReportForm() {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [number, setNumber] = useState('');
  const [mailed, setMailed] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr('');
    const fd = new FormData(e.currentTarget);
    const contact = String(fd.get('name') ?? '').trim() || String(fd.get('email') ?? '').trim();
    if (String(fd.get('description') ?? '').trim().length < 30) return setErr('Opišite propust (najmanje 30 znakova): gdje je, kako se ponavlja i šta se njime može postići.');
    if (contact && !fd.get('consent')) return setErr('Ako ostavljate ime ili e-mail, označite saglasnost za obradu podataka.');
    if (!fd.get('altcha')) return setErr('Pričekajte trenutak da se završi provjera da niste robot, pa pošaljite ponovo.');
    setBusy(true);
    try {
      const body = Object.fromEntries(['title', 'description', 'url', 'name', 'email', 'altcha', 'website'].map((k) => [k, fd.get(k) ?? '']));
      const r = await fetch('/api/security-reports', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, consent: !!fd.get('consent') }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.message || 'Slanje nije uspjelo. Pokušajte ponovo.');
      setMailed(!!String(fd.get('email') ?? '').trim());
      setNumber(j.number ?? '');
    } catch (x: any) { setErr(x.message); } finally { setBusy(false); }
  }
  if (number) return (
    <div role="status" className="flex gap-3 rounded-[12px] bg-[#ecfdf3] p-5 ring-1 ring-inset ring-[#abefc6]">
      <CheckCircle size={24} className="shrink-0 text-[#079455]" />
      <div>
        <p className="text-[16px] font-semibold text-[#074d31]">Prijava je primljena pod brojem {number}</p>
        <p className="mt-1 text-[14px] leading-5 text-[#085d3a]">Proslijeđena je administratorima platforme. {mailed ? 'Potvrdu smo poslali na vaš e-mail.' : 'Sačuvajte broj prijave ako nam se budete javljali.'} Molimo da detalje ne objavljujete dok propust ne otklonimo.</p>
      </div>
    </div>
  );
  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5"><label htmlFor="s-title" className={labelCls}>Kratak naziv</label><input id="s-title" name="title" maxLength={160} className={`${fieldCls} h-11`} placeholder="npr. Skripta se izvršava u pretrazi" /></div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="s-desc" className={labelCls}>Opis propusta *</label>
        <textarea id="s-desc" name="description" required rows={8} maxLength={8000} aria-describedby="s-desc-h" className={`${fieldCls} py-3`} placeholder="Gdje je propust, koraci da se ponovi, šta se njime može postići." />
        <p id="s-desc-h" className="text-[14px] leading-5 text-[#525252]">Ne šaljite lozinke, ključeve ni lične podatke koje ste možda vidjeli; dovoljno je opisati gdje su dostupni.</p>
      </div>
      <div className="flex flex-col gap-1.5"><label htmlFor="s-url" className={labelCls}>Adresa stranice ili API rute</label><input id="s-url" name="url" maxLength={500} className={`${fieldCls} h-11`} placeholder="https://… ili /putanja" /></div>
      <div className="grid gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-1.5"><label htmlFor="s-name" className={labelCls}>Ime ili nadimak</label><input id="s-name" name="name" maxLength={120} autoComplete="name" className={`${fieldCls} h-11`} /></div>
        <div className="flex flex-col gap-1.5"><label htmlFor="s-email" className={labelCls}>E-mail</label><input id="s-email" name="email" type="email" maxLength={200} autoComplete="email" className={`${fieldCls} h-11`} placeholder="ime@primjer.ba" /></div>
      </div>
      <p className="-mt-2 text-[14px] leading-5 text-[#525252]">Ime i e-mail nisu obavezni. S e-mailom vam šaljemo potvrdu i javljamo se kad propust otklonimo.</p>
      <label className="flex items-start gap-3 text-[14px] leading-5 text-[#404040]"><input type="checkbox" name="consent" value="1" className="mt-0.5 size-4 shrink-0 accent-[var(--br-600)]" />Saglasan/na sam da Ministarstvo obrađuje moje ime i e-mail radi obrade ove prijave. Brišu se 12 mjeseci nakon zatvaranja prijave.</label>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      <HumanCheck />
      {err && <p role="alert" className="text-[14px] text-[#b42318]">{err}</p>}
      <div><button type="submit" disabled={busy} className={btnP}>{busy ? 'Šaljem…' : 'Pošalji prijavu'}</button></div>
    </form>
  );
}
