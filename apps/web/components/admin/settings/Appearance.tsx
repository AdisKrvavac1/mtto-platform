'use client';
// Postavke → Izgled CMS-a: tema (svijetla/tamna), akcentna boja, gustina, početna stranica nakon prijave, zadani prikaz kalendara (po korisniku).
import { useEffect, useState } from 'react';
import { adminFetch, getUser, refreshUser } from '@/lib/adminApi';
import { btnPrimary, input } from '@/components/admin/ui';
import { Row, SectionHead } from './Row';

type Ui = { density: 'normal' | 'compact'; startPage: string; calendarView: string; accent: string; theme: 'svijetla' | 'tamna' | 'sistem' };
/** D · Brend akcent (Figma 368:64210): primarna boja i boja aktivne stavke po modu. */
const ACCENTS: [string, string, string, string][] = [
  ['indigo', 'Indigo (zadano)', '#2e318f', '#eeeefa'],
  ['navy', 'Navy', '#0b3a6b', '#edf2f8'],
  ['cijan', 'Cijan', '#0089c2', '#e3f6fd'],
  ['eko', 'Eko', '#13693f', '#e6f4ec'],
  ['zlatna', 'Zlatna', '#b89f06', '#fffbd6'],
];
const OLD: Record<string, string> = { tamnoplava: 'navy', plava: 'cijan', zelena: 'eko', ljubicasta: 'indigo' };
/** Pregled odmah, prije spremanja: atributi ljuske CMS-a. */
function preview(ui: Ui) {
  const el = document.querySelector<HTMLElement>('.cms-theme');
  if (!el) return;
  const dark = ui.theme === 'tamna' || (ui.theme === 'sistem' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  el.dataset.tema = dark ? 'tamna' : 'svijetla';
  el.dataset.akcent = ui.accent;
  el.dataset.gustina = ui.density === 'compact' ? 'kompaktno' : 'udobno';
}
const START: [string, string][] = [['/admin', 'Kontrolna ploča'], ['/admin/kalendar', 'Kalendar'], ['/admin/objave', 'Objave i vijesti'], ['/admin/dokumenti', 'Dokumenti i propisi'], ['/admin/predmeti', 'E-pisarnica'], ['/admin/registri', 'Javni registri'], ['/admin/postavke?tab=obavijesti', 'Interne obavijesti']];

export default function Appearance({ toast }: { toast: { ok: (m: string) => void; err: (m: string) => void } }) {
  const [ui, setUi] = useState<Ui | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { adminFetch<{ ui: Partial<Ui> }>('/admin/me').then((m) => setUi({ density: 'normal', startPage: '/admin', calendarView: 'mjesec', theme: 'svijetla', ...(m.ui ?? {}), accent: OLD[m.ui?.accent ?? ''] ?? m.ui?.accent ?? OLD[getUser()?.tenant?.theme?.cmsAccent ?? ''] ?? getUser()?.tenant?.theme?.cmsAccent ?? 'indigo' })).catch((e) => toast.err(e.message)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!ui) return <div className="h-64 animate-pulse rounded-cm-c bg-cm-hover" />;
  const set = (u: Ui) => { setUi(u); preview(u); };
  async function save() {
    setBusy(true);
    try { await adminFetch('/admin/me', { method: 'PATCH', body: JSON.stringify({ ui }) }); await refreshUser(); toast.ok('Izgled je spremljen'); } catch (x: any) { toast.err(x.message); } finally { setBusy(false); }
  }
  const opt = (on: boolean) => `flex cursor-pointer flex-col gap-2 rounded-cm-c border p-3.5 ${on ? 'border-cm-br bg-cm-akt' : 'border-cm-ob hover:bg-cm-hover'}`;
  const radio = (name: string, on: boolean, onChange: () => void) => <input type="radio" name={name} className="size-4 accent-[var(--cm-brend-primarna)]" checked={on} onChange={onChange} />;
  return (
    <div>
      <SectionHead title="Izgled CMS-a" sub="Važi samo za vaš nalog, na svim uređajima. Promjena se vidi odmah; spremite je da ostane."><button type="button" className={btnPrimary} disabled={busy} onClick={save}>{busy ? 'Spremanje…' : 'Spremi'}</button></SectionHead>
      <Row wide label="Tema" hint="Tamna tema je ugodnija za rad uveče. „Prema uređaju“ prati postavku računara ili telefona.">
        <div className="grid gap-3 sm:grid-cols-3">
          {([['svijetla', 'Svijetla', '#f8fafc', '#ffffff', '#111827'], ['tamna', 'Tamna', '#0d1424', '#141d2e', '#f1f5f9'], ['sistem', 'Prema uređaju', 'linear-gradient(90deg,#f8fafc 50%,#0d1424 50%)', 'transparent', '#6b7280']] as const).map(([v, l, bg, card, fg]) => (
            <label key={v} className={opt(ui.theme === v)}>
              <span className="flex h-16 items-end gap-1.5 rounded-[8px] border border-cm-ob p-2" style={{ background: bg }} aria-hidden><span className="h-6 w-10 rounded-[4px]" style={{ background: card, border: `1px solid ${fg}22` }} /><span className="h-2 w-8 rounded-full" style={{ background: fg, opacity: 0.5 }} /></span>
              <span className="flex items-center gap-2 text-[14px] font-semibold text-cm-t1">{radio('tema', ui.theme === v, () => set({ ...ui, theme: v }))}{l}</span>
            </label>
          ))}
        </div>
      </Row>
      <Row wide label="Akcentna boja" hint="Glavna dugmad, aktivna stavka menija, linkovi i fokus. Bez vašeg izbora vrijedi boja institucije (zadano indigo).">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          {ACCENTS.map(([v, l, c, soft]) => (
            <label key={v} className={opt(ui.accent === v)}>
              <span className="flex items-center gap-2 text-[14px] font-semibold text-cm-t1">{radio('accent', ui.accent === v, () => set({ ...ui, accent: v }))}{l}</span>
              <span className="inline-flex self-start rounded-[8px] px-3 py-1.5 text-[13px] font-semibold text-white" style={{ background: c }}>+ Nova objava</span>
              <span className="inline-flex self-start rounded-[8px] px-2.5 py-1.5 text-[13px] font-semibold" style={{ background: soft, color: c }}>Kontrolna ploča</span>
            </label>
          ))}
        </div>
      </Row>
      <Row wide label="Gustina sučelja" hint="Kompaktno prikazuje više redova; zgodno za duge tabele i predmete.">
        <div className="grid gap-3 sm:grid-cols-2">
          {([['normal', 'Udobno', 'Kontrole 38 px, više prostora. Zadano za urednike.'], ['compact', 'Kompaktno', 'Kontrole 32 px, manji razmaci. Za rad s dugim tabelama.']] as const).map(([v, l, h]) => (
            <label key={v} className={opt(ui.density === v)}><span className="flex items-center gap-2 text-[14px] font-semibold text-cm-t1">{radio('density', ui.density === v, () => set({ ...ui, density: v }))}{l}</span><span className="pl-6 text-[14px] text-cm-t2">{h}</span></label>
          ))}
        </div>
      </Row>
      <Row label="Početna stranica" hint="Otvara se nakon prijave."><select className={input} value={ui.startPage} onChange={(e) => setUi({ ...ui, startPage: e.target.value })}>{START.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Row>
      <Row label="Prikaz kalendara" hint="Na mobitelu se uvijek otvara lista."><select className={input} value={ui.calendarView} onChange={(e) => setUi({ ...ui, calendarView: e.target.value })}><option value="mjesec">Mjesec</option><option value="sedmica">Sedmica</option><option value="dan">Dan</option><option value="lista">Lista (30 dana)</option></select></Row>
    </div>
  );
}
