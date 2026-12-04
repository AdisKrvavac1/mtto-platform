'use client';
// Postavke → Izgled: akcentna boja, gustina tabela, početna stranica nakon prijave, zadani prikaz kalendara (po korisniku).
import { useEffect, useState } from 'react';
import { adminFetch, getUser, refreshUser } from '@/lib/adminApi';
import { btnPrimary, input } from '@/components/admin/ui';
import { Row, SectionHead } from './Row';

type Ui = { density: 'normal' | 'compact'; startPage: string; calendarView: string; accent: string };
const ACCENTS: [string, string, string, string, string][] = [
  ['tamnoplava', 'Tamnoplava portala (zadana)', '#062343', '#0b3a6b', 'Primarna boja CMS-a: ista tamna kao zaglavlja portala; kontrast 15,8:1.'],
  ['plava', 'Plava portala', '#1570ef', '#175cd3', 'Ista plava kao dugmad na portalu; kontrast 4,6:1 (WCAG AA).'],
  ['zelena', 'Zelena (grb, okoliš)', '#087443', '#095c37', 'Tamnija zelena iz akcenta portala; kontrast 5,9:1.'],
  ['ljubicasta', 'Ljubičasta', '#7f56d9', '#6941c6', 'Ranija boja CMS-a (Untitled UI).'],
];
const START: [string, string][] = [['/admin', 'Kontrolna ploča'], ['/admin/kalendar', 'Kalendar'], ['/admin/objave', 'Objave i vijesti'], ['/admin/dokumenti', 'Dokumenti i propisi'], ['/admin/predmeti', 'E-pisarnica'], ['/admin/registri', 'Javni registri'], ['/admin/postavke?tab=obavijesti', 'Interne obavijesti']];

export default function Appearance({ toast }: { toast: { ok: (m: string) => void; err: (m: string) => void } }) {
  const [ui, setUi] = useState<Ui | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { adminFetch<{ ui: Partial<Ui> }>('/admin/me').then((m) => setUi({ density: 'normal', startPage: '/admin', calendarView: 'mjesec', accent: getUser()?.tenant?.theme?.cmsAccent ?? 'tamnoplava', ...(m.ui ?? {}) })).catch((e) => toast.err(e.message)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!ui) return <div className="h-64 animate-pulse rounded-[12px] bg-[#f5f5f5]" />;
  async function save() {
    setBusy(true);
    try { await adminFetch('/admin/me', { method: 'PATCH', body: JSON.stringify({ ui }) }); await refreshUser(); toast.ok('Izgled je spremljen'); } catch (x: any) { toast.err(x.message); } finally { setBusy(false); }
  }
  const opt = (on: boolean) => `flex cursor-pointer flex-col gap-1 rounded-[12px] p-4 ring-inset ${on ? 'bg-[var(--br-50)] ring-2 ring-[var(--br-600)]' : 'ring-1 ring-[#e5e5e5] hover:bg-[#fafafa]'}`;
  return (
    <div>
      <SectionHead title="Izgled" sub="Važi samo za vaš nalog, na svim uređajima."><button type="button" className={btnPrimary} disabled={busy} onClick={save}>{busy ? 'Spremanje…' : 'Spremi'}</button></SectionHead>
      <Row label="Akcentna boja" hint="Glavna dugmad, linkovi, aktivni tabovi i fokus. Bez vašeg izbora vrijedi boja institucije (zadano tamnoplava portala); izbor važi samo za vas.">
        <div className="grid gap-3 sm:grid-cols-2">
          {ACCENTS.map(([v, l, c, h, d]) => (
            <label key={v} className={opt(ui.accent === v)}>
              <span className="flex items-center gap-2 text-[14px] font-semibold text-[#171717]"><input type="radio" name="accent" className="accent-[var(--br-600)]" checked={ui.accent === v} onChange={() => setUi({ ...ui, accent: v })} />{l}</span>
              <span className="mt-2 flex flex-wrap gap-2 pl-6">
                <span className="inline-flex h-9 items-center rounded-[8px] border-2 border-white/10 px-3 text-[14px] font-semibold text-white shadow-[inset_0_0_0_1px_rgba(10,13,18,0.18)]" style={{ background: c }}>Spremi</span>
                <span className="inline-flex h-9 items-center rounded-[8px] border-2 border-white/10 px-3 text-[14px] font-semibold text-white shadow-[inset_0_0_0_1px_rgba(10,13,18,0.18)]" style={{ background: h }}>Prelaz mišem</span>
              </span>
              <span className="pl-6 text-[12px] leading-[18px] text-[#525252]">{d}</span>
            </label>
          ))}
        </div>
      </Row>
      <Row label="Gustina tabela" hint="Zbijeno prikazuje više redova na ekranu.">
        <div className="grid gap-3 sm:grid-cols-2">
          {([['normal', 'Prozračno', 'Zadano, lakše za čitanje'], ['compact', 'Zbijeno', 'Manji razmaci u tabelama']] as const).map(([v, l, h]) => (
            <label key={v} className={opt(ui.density === v)}><span className="flex items-center gap-2 text-[14px] font-semibold text-[#171717]"><input type="radio" name="density" className="accent-[var(--br-600)]" checked={ui.density === v} onChange={() => setUi({ ...ui, density: v })} />{l}</span><span className="pl-6 text-[14px] text-[#525252]">{h}</span></label>
          ))}
        </div>
      </Row>
      <Row label="Početna stranica" hint="Otvara se nakon prijave."><select className={input} value={ui.startPage} onChange={(e) => setUi({ ...ui, startPage: e.target.value })}>{START.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Row>
      <Row label="Prikaz kalendara" hint="Na mobitelu se uvijek otvara lista."><select className={input} value={ui.calendarView} onChange={(e) => setUi({ ...ui, calendarView: e.target.value })}><option value="mjesec">Mjesec</option><option value="sedmica">Sedmica</option><option value="dan">Dan</option><option value="lista">Lista (30 dana)</option></select></Row>
      <Row label="Tamna tema" hint="Dolazi s unificiranim dizajn sistemom."><p className="text-[14px] text-[#525252]">CMS još koristi fiksne boje; tamna tema se uvodi kad sve boje pređu na tokene iz Figme.</p></Row>
    </div>
  );
}
