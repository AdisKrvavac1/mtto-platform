'use client';
// Postavke → Izgled: gustina tabela, početna stranica nakon prijave, zadani prikaz kalendara (po korisniku).
import { useEffect, useState } from 'react';
import { adminFetch, refreshUser } from '@/lib/adminApi';
import { btnPrimary, input } from '@/components/admin/ui';
import { Row, SectionHead } from './Row';

type Ui = { density: 'normal' | 'compact'; startPage: string; calendarView: string };
const START: [string, string][] = [['/admin', 'Kontrolna ploča'], ['/admin/kalendar', 'Kalendar'], ['/admin/objave', 'Objave i vijesti'], ['/admin/dokumenti', 'Dokumenti i propisi'], ['/admin/predmeti', 'E-pisarnica'], ['/admin/registri', 'Javni registri'], ['/admin/postavke?tab=obavijesti', 'Interne obavijesti']];

export default function Appearance({ toast }: { toast: { ok: (m: string) => void; err: (m: string) => void } }) {
  const [ui, setUi] = useState<Ui | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { adminFetch<{ ui: Partial<Ui> }>('/admin/me').then((m) => setUi({ density: 'normal', startPage: '/admin', calendarView: 'mjesec', ...(m.ui ?? {}) })).catch((e) => toast.err(e.message)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!ui) return <div className="h-64 animate-pulse rounded-[12px] bg-[#f5f5f5]" />;
  async function save() {
    setBusy(true);
    try { await adminFetch('/admin/me', { method: 'PATCH', body: JSON.stringify({ ui }) }); await refreshUser(); toast.ok('Izgled je spremljen'); } catch (x: any) { toast.err(x.message); } finally { setBusy(false); }
  }
  const opt = (on: boolean) => `flex cursor-pointer flex-col gap-1 rounded-[12px] p-4 ring-inset ${on ? 'bg-[#f9f5ff] ring-2 ring-[#7f56d9]' : 'ring-1 ring-[#e5e5e5] hover:bg-[#fafafa]'}`;
  return (
    <div>
      <SectionHead title="Izgled" sub="Važi samo za vaš nalog, na svim uređajima."><button type="button" className={btnPrimary} disabled={busy} onClick={save}>{busy ? 'Spremanje…' : 'Spremi'}</button></SectionHead>
      <Row label="Gustina tabela" hint="Zbijeno prikazuje više redova na ekranu.">
        <div className="grid gap-3 sm:grid-cols-2">
          {([['normal', 'Prozračno', 'Zadano, lakše za čitanje'], ['compact', 'Zbijeno', 'Manji razmaci u tabelama']] as const).map(([v, l, h]) => (
            <label key={v} className={opt(ui.density === v)}><span className="flex items-center gap-2 text-[14px] font-semibold text-[#171717]"><input type="radio" name="density" className="accent-[#7f56d9]" checked={ui.density === v} onChange={() => setUi({ ...ui, density: v })} />{l}</span><span className="pl-6 text-[14px] text-[#525252]">{h}</span></label>
          ))}
        </div>
      </Row>
      <Row label="Početna stranica" hint="Otvara se nakon prijave."><select className={input} value={ui.startPage} onChange={(e) => setUi({ ...ui, startPage: e.target.value })}>{START.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Row>
      <Row label="Prikaz kalendara" hint="Na mobitelu se uvijek otvara lista."><select className={input} value={ui.calendarView} onChange={(e) => setUi({ ...ui, calendarView: e.target.value })}><option value="mjesec">Mjesec</option><option value="sedmica">Sedmica</option><option value="dan">Dan</option><option value="lista">Lista (30 dana)</option></select></Row>
      <Row label="Tamna tema" hint="Dolazi s unificiranim dizajn sistemom."><p className="text-[14px] text-[#525252]">CMS još koristi fiksne boje; tamna tema se uvodi kad sve boje pređu na tokene iz Figme.</p></Row>
    </div>
  );
}
