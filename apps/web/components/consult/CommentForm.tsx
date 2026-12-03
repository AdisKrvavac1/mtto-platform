'use client';
// F4-07: primjedba na dokument u javnim konsultacijama (ALTCHA, privola, ime objavljeno samo uz dozvolu).
import { useState } from 'react';
import { CheckCircle } from '@untitledui/icons';
import { HumanCheck, btnP, fieldCls, labelCls } from '@/components/site/CaseForm';

export default function CommentForm({ slug, closesLabel }: { slug: string; closesLabel: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr('');
    const fd = new FormData(e.currentTarget);
    if (!fd.get('altcha')) return setErr('Pričekajte trenutak da se završi provjera da niste robot, pa pošaljite ponovo.');
    if (!fd.get('consent')) return setErr('Za slanje primjedbe potrebna je vaša saglasnost.');
    setBusy(true);
    try {
      const body = Object.fromEntries(['name', 'organization', 'email', 'section', 'text', 'altcha', 'website'].map((k) => [k, fd.get(k) ?? '']));
      const r = await fetch(`/api/consultations/${encodeURIComponent(slug)}/comments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, consent: true, publishName: !!fd.get('publishName') }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.message || 'Slanje nije uspjelo. Pokušajte ponovo.');
      setDone(true);
    } catch (x: any) { setErr(x.message); } finally { setBusy(false); }
  }
  if (done) return (
    <div role="status" className="flex gap-3 rounded-[12px] bg-[#ecfdf3] p-5 ring-1 ring-inset ring-[#abefc6]">
      <CheckCircle size={24} className="shrink-0 text-[#079455]" />
      <div><p className="text-[16px] font-semibold text-[#074d31]">Primjedba je poslana</p><p className="mt-1 text-[14px] leading-5 text-[#085d3a]">Odgovor Ministarstva bit će u izvještaju nakon roka. Ako ste ostavili e-mail, poslat ćemo vam link.</p></div>
    </div>
  );
  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <div className="grid gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-1.5"><label htmlFor="c-name" className={labelCls}>Ime i prezime ili naziv *</label><input id="c-name" name="name" required autoComplete="name" className={`${fieldCls} h-11`} /></div>
        <div className="flex flex-col gap-1.5"><label htmlFor="c-org" className={labelCls}>Organizacija</label><input id="c-org" name="organization" autoComplete="organization" className={`${fieldCls} h-11`} placeholder="Udruženje, firma, općina…" /></div>
      </div>
      <div className="flex flex-col gap-1.5"><label htmlFor="c-email" className={labelCls}>E-mail</label><input id="c-email" name="email" type="email" autoComplete="email" className={`${fieldCls} h-11`} placeholder="ime@primjer.ba" /><p className="text-[14px] text-[#525252]">Neobavezno: na njega šaljemo potvrdu i link na izvještaj. Nikad se ne objavljuje.</p></div>
      <div className="flex flex-col gap-1.5"><label htmlFor="c-section" className={labelCls}>Na koji dio se odnosi</label><input id="c-section" name="section" className={`${fieldCls} h-11`} placeholder="npr. član 12, poglavlje 3 ili cijeli dokument" /></div>
      <div className="flex flex-col gap-1.5"><label htmlFor="c-text" className={labelCls}>Primjedba ili prijedlog *</label><textarea id="c-text" name="text" required rows={7} className={`${fieldCls} py-3`} placeholder="Šta predlažete i zašto. Ako predlažete izmjenu teksta, napišite novi tekst." /></div>
      <label className="flex items-start gap-3 text-[14px] leading-5 text-[#404040]"><input type="checkbox" name="publishName" className="mt-0.5 size-4 shrink-0 accent-[var(--br-600)]" />Objavite moje ime i organizaciju uz primjedbu u izvještaju. Bez ovoga piše „Građanin/ka (ime nije objavljeno)“, a naziv organizacije se objavljuje ako ga upišete.</label>
      <label className="flex items-start gap-3 text-[14px] leading-5 text-[#404040]"><input type="checkbox" name="consent" value="1" required className="mt-0.5 size-4 shrink-0 accent-[var(--br-600)]" />Saglasan/na sam da Ministarstvo obrađuje moje podatke radi razmatranja primjedbe i objave izvještaja. E-mail se briše 90 dana nakon objave izvještaja.</label>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      <HumanCheck />
      {err && <p role="alert" className="text-[14px] text-[#b42318]">{err}</p>}
      <div className="flex flex-wrap items-center gap-4"><button type="submit" disabled={busy} className={btnP}>{busy ? 'Šaljem…' : 'Pošalji primjedbu'}</button><span className="text-[14px] text-[#525252]">Rok: {closesLabel}</span></div>
    </form>
  );
}
