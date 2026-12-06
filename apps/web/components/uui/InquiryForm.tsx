'use client';
import { useState } from 'react';
import { ArrowRight, CheckCircle } from '@untitledui/icons';

const SECTORS = [
  { v: 'info@mtto.gov.ba', l: 'Opći upit (centrala)' },
  { v: 'ministar@mtto.gov.ba', l: 'Kabinet ministra' },
  { v: 'turizam@mtto.gov.ba', l: 'Sektor za turizam i ugostiteljstvo' },
  { v: 'tajnik@mtto.gov.ba', l: 'Tajništvo / pristup informacijama' },
];
const KINDS = ['Opći upit građana ili privrede', 'Zahtjev za slobodan pristup informacijama (ZOSPI)', 'Prijedlog ili primjedba'];

const label = 'text-[14px] leading-5 font-semibold text-[#404040]';
const field = 'bg-white h-12 px-[14px] rounded-[6px] border border-[#d4d4d4] text-[16px] leading-6 text-[#171717] placeholder:text-[#737373] focus:outline-none focus:border-[var(--br-600)] focus:ring-4 focus:ring-[var(--br-ring)] w-full';

/** Upit se šalje putem korisnikovog e-mail klijenta na službenu adresu sektora (bez pohrane podataka na portalu). */
export default function InquiryForm() {
  const [sent, setSent] = useState(false);
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const to = String(f.get('to'));
    const subject = `${f.get('kind')} – ${f.get('name')}`;
    const body = [String(f.get('message')), '', '—', `Ime i prezime: ${f.get('name')}`, f.get('org') ? `Organizacija: ${f.get('org')}` : '', `E-pošta: ${f.get('email')}`, f.get('phone') ? `Telefon: ${f.get('phone')}` : '']
      .filter((l) => l !== '').join('\n');
    window.location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  }
  return (
    <form onSubmit={submit} className="flex w-full flex-col gap-4">
      {/* D / Polje (Figma 336:103694): oznaka 14/600, polje 48 px, r6 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <label className="flex flex-col gap-1.5"><span className={label}>Ime i prezime *</span><input required name="name" autoComplete="name" placeholder="Ime i prezime" className={field} /></label>
        <label className="flex flex-col gap-1.5"><span className={label}>Organizacija / pravno lice (opcionalno)</span><input name="org" autoComplete="organization" placeholder="Naziv organizacije" className={field} /></label>
        <label className="flex flex-col gap-1.5"><span className={label}>E-pošta *</span><input required type="email" name="email" autoComplete="email" placeholder="ime@primjer.ba" className={field} /></label>
        <label className="flex flex-col gap-1.5"><span className={label}>Kontakt telefon (opcionalno)</span><input type="tel" name="phone" autoComplete="tel" placeholder="+387" className={field} /></label>
        <label className="flex flex-col gap-1.5"><span className={label}>Vrsta podneska *</span><select name="kind" className={field}>{KINDS.map((k) => <option key={k}>{k}</option>)}</select></label>
        <label className="flex flex-col gap-1.5"><span className={label}>Nadležni sektor *</span><select name="to" className={field}>{SECTORS.map((x) => <option key={x.v} value={x.v}>{x.l}</option>)}</select></label>
      </div>
      <label className="flex flex-col gap-1.5"><span className={label}>Sadržaj upita ili zahtjeva *</span>
        <textarea required name="message" placeholder="Opišite upit ili informaciju koju tražite." className={`${field} h-[140px] resize-y py-3`} />
        <span className="flex items-center gap-1.5 text-[14px] leading-5 text-[#737373]" role="status">{sent && <CheckCircle size={16} className="text-[#079455]" />}{sent ? 'Otvoren je vaš e-mail program s pripremljenom porukom.' : 'Poruka se šalje putem vašeg e-mail programa na službenu adresu.'}</span>
      </label>
      <label className="flex items-start gap-3">
        <input required type="checkbox" className="mt-1 size-5 shrink-0 rounded-[4px] border-[#d4d4d4] text-[var(--br-700)] focus:ring-[var(--br-ring)]" />
        <span className="flex flex-col gap-0.5"><span className="text-[16px] leading-6 font-semibold text-[#171717]">Saglasnost</span><span className="text-[14px] leading-5 text-[#525252]">Potvrđujem tačnost unesenih podataka i saglasan/na sam da Ministarstvo obrađuje moje lične podatke isključivo radi rješavanja ovog upita.</span></span>
      </label>
      <button className="inline-flex h-[52px] items-center justify-center gap-2 self-start rounded-[6px] bg-[var(--br-700)] px-[22px] text-[16px] leading-6 font-semibold text-white hover:bg-[var(--br-600)]">Pripremi poruku<ArrowRight size={20} /></button>
    </form>
  );
}
