'use client';
// F2-05: uređivanje elektronskog obrasca (polja kao u registry builderu, plus rok i prilozi).
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { adminFetch, useSectors } from '@/lib/adminApi';
import type { CmsForm, Route } from '@/lib/cases';
import FieldsEditor, { type Draft, type Flag, draft, toFields } from '@/components/admin/FieldsEditor';
import { Badge, FormField, Panel, Switch, btnPrimary, btnSecondary, input, useToast } from '@/components/admin/ui';
import { ArrowRight, Eye, Plus } from '@untitledui/icons';

const FLAGS: Flag[] = [{ k: 'required', label: 'Obavezno', hint: 'Zahtjev se ne može poslati bez ove vrijednosti' }, { k: 'list', label: 'U tabeli', hint: 'Kolona u listi predmeta' }];

export default function FormSettings({ form, canPublish, onSaved }: { form?: CmsForm; canPublish: boolean; onSaved?: (f: CmsForm) => void }) {
  const router = useRouter();
  const toast = useToast();
  const sectors = useSectors();
  const [s, setS] = useState({
    title: form?.title ?? '', description: form?.description ?? '', legalBasis: form?.legalBasis ?? '', sector: form?.sector ?? '',
    slaDays: form?.slaDays ?? 30, attachments: form?.attachments ?? 'OPCIONO', attachmentHint: form?.attachmentHint ?? '', active: form?.active ?? false,
    allowAnonymous: form?.allowAnonymous ?? false, protectIdentity: form?.protectIdentity ?? false,
  });
  const [routing, setRouting] = useState<Route[]>(form?.routing ?? []);
  const updRoute = (i: number, p: Partial<Route>) => setRouting((rs) => rs.map((r, j) => (j === i ? { ...r, ...p } : r)));
  const [fields, setFields] = useState<Draft[]>(() => form?.fields.map((f) => draft(f, true)) ?? [draft({ key: '', label: '', type: 'text', required: true }, false)]);
  const [busy, setBusy] = useState(false);
  const locked = !canPublish;
  const set = (k: keyof typeof s, v: any) => setS((x) => ({ ...x, [k]: v }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const body = JSON.stringify({ ...s, sector: s.sector || null, fields: toFields(fields), routing });
      const f = form ? await adminFetch<CmsForm>(`/admin/forms/${form.id}`, { method: 'PATCH', body }) : await adminFetch<CmsForm>('/admin/forms', { method: 'POST', body });
      toast.ok(form ? 'Obrazac spremljen' : 'Obrazac kreiran');
      if (form) { setFields(f.fields.map((x) => draft(x, true))); onSaved?.(f); } else router.push(`/admin/predmeti/obrasci/${f.id}`);
    } catch (err: any) { toast.err(err.message); } finally { setBusy(false); }
  }

  const [editRoute, setEditRoute] = useState<number | null>(null);
  return (
    <form onSubmit={save}>
      <div className="mb-[var(--cm-razmak-sekcija)] flex flex-wrap items-center gap-3">
        <span className="flex flex-1 flex-wrap gap-2">{s.active ? <Badge tone="success" dot>Aktivan</Badge> : <Badge tone="gray" dot>{form ? 'Isključen' : 'Nacrt'}</Badge>}{form?.active && <Badge tone="success">Na portalu</Badge>}{form?.isDemo && <Badge tone="warning" dot>Probni</Badge>}</span>
        <div className="btn-row flex gap-2.5">
          {form?.active && <a className={btnSecondary} href={`/e-usluge/obrasci/${form.slug}`} target="_blank" rel="noopener"><Eye />Pregled</a>}
          {!form && <button type="button" className={btnSecondary} onClick={() => router.push('/admin/predmeti/obrasci')}>Odustani</button>}
          {!locked && <button className={btnPrimary} disabled={busy}><Plus />{form ? 'Spremi obrazac' : 'Kreiraj obrazac'}</button>}
        </div>
      </div>
      <div className="grid items-start gap-[var(--cm-razmak-sekcija)] lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-[var(--cm-razmak-sekcija)]">
          <Panel title="Obrazac" sub="Naslov i opis vidi građanin na portalu prije popunjavanja.">
            <FormField label="Naziv" required><input className={input} value={s.title} required minLength={3} disabled={locked} onChange={(e) => set('title', e.target.value)} placeholder="npr. Zahtjev za izdavanje licence turističkog vodiča" /></FormField>
            <FormField label="Sektor" hint="Predmete obrađuju referenti sektora"><select className={input} value={s.sector} disabled={locked} onChange={(e) => set('sector', e.target.value)}><option value="">Svi sektori</option>{sectors.filter((x) => x.active || x.key === s.sector).map((x) => <option key={x.id} value={x.key}>{x.name}</option>)}</select></FormField>
            <FormField label="Opis za građane"><input className={input} value={s.description} disabled={locked} onChange={(e) => set('description', e.target.value)} placeholder="Ko podnosi zahtjev, šta je potrebno i šta slijedi nakon podnošenja" /></FormField>
            <FormField label="Pravni osnov"><input className={input} value={s.legalBasis} disabled={locked} onChange={(e) => set('legalBasis', e.target.value)} /></FormField>
            <FormField label="Rok za rješavanje (dana)" hint="Od prijema; miruje dok se čeka dopuna"><input type="number" min={1} max={365} className={input} value={s.slaDays} disabled={locked} onChange={(e) => set('slaDays', Number(e.target.value))} /></FormField>
          </Panel>
          <Panel title={`Polja · ${fields.length}`} sub="Ime, kontakt i saglasnost za obradu podataka dodaju se automatski na kraju obrasca.">
            <FieldsEditor fields={fields} setFields={setFields} locked={locked} flags={FLAGS} />
          </Panel>
        </div>
        <div className="flex flex-col gap-[var(--cm-razmak-sekcija)]">
          <Panel title="Prilozi">
            <FormField label="Prilozi"><select className={input} value={s.attachments} disabled={locked} onChange={(e) => set('attachments', e.target.value)}><option value="NE">Bez priloga</option><option value="OPCIONO">Neobavezni</option><option value="OBAVEZNO">Obavezni</option></select></FormField>
            <FormField label="Koji prilozi" hint="PDF ili fotografija, do 5 datoteka po 5 MB"><input className={input} value={s.attachmentHint} disabled={locked || s.attachments === 'NE'} onChange={(e) => set('attachmentHint', e.target.value)} placeholder="npr. Kopija lične karte i uvjerenje o položenom ispitu" /></FormField>
            <div className="border-t border-cm-ob pt-3"><Switch checked={s.active} disabled={locked} onChange={(v) => set('active', v)} label="Aktivan na portalu" hint="Građani mogu podnositi zahtjev. Isključite kad se obrazac mijenja ili postupak više ne vodi elektronski." /></div>
          </Panel>
          <Panel title="Prijave i usmjeravanje" sub="Za prijave inspekciji i slične obrasce: anonimnost, zaštita identiteta i kome predmet ide.">
            <Switch checked={s.allowAnonymous} disabled={locked} onChange={(v) => set('allowAnonymous', v)} label="Dozvoli anonimnu prijavu" hint="Bez imena i kontakta; praćenje samo brojem i kodom." />
            <div className="border-t border-cm-ob pt-3"><Switch checked={s.protectIdentity} disabled={locked} onChange={(v) => set('protectIdentity', v)} label="Zaštiti identitet podnosioca" hint="Ime i kontakt skriveni u e-pisarnici; otkrivaju se uz razlog, upisano u dnevnik." /></div>
            <div className="border-t border-cm-ob pt-3">
              <p className="text-[14px] leading-5 font-semibold text-cm-t1">Usmjeravanje</p>
              <p className="mt-1 text-[12px] leading-[18px] text-cm-t3">Prvo pravilo koje odgovara određuje sektor predmeta i oznaku nadležnosti. Vrijednost * važi za sve ostale prijave.</p>
              <ul className="mt-3 flex flex-col gap-1">
                {routing.map((r, i) => editRoute === i ? (
                  <li key={i} className="grid gap-2 rounded-cm-k border border-cm-ob bg-cm-pov2 p-3">
                    <select aria-label="Polje" className={input} value={r.field} disabled={locked} onChange={(e) => updRoute(i, { field: e.target.value })}><option value="">—</option>{toFields(fields).filter((f) => f.type === 'select').map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}</select>
                    <select aria-label="Vrijednost" className={input} value={r.equals} disabled={locked} onChange={(e) => updRoute(i, { equals: e.target.value })}>
                    <option value="*">Bilo koja (*)</option>{(toFields(fields).find((f) => f.key === r.field)?.options ?? []).map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                    <select aria-label="Sektor" className={input} value={r.sector ?? ''} disabled={locked} onChange={(e) => updRoute(i, { sector: e.target.value || null })}><option value="">Sektor obrasca</option>{sectors.filter((x) => x.active).map((x) => <option key={x.id} value={x.key}>{x.name}</option>)}</select>
                    <input aria-label="Nadležnost" className={input} value={r.label} disabled={locked} onChange={(e) => updRoute(i, { label: e.target.value })} placeholder="npr. Tržišna inspekcija" />
                    <div className="flex justify-between"><button type="button" className="text-[12px] font-semibold text-cm-er hover:underline disabled:opacity-50" disabled={locked} onClick={() => { setRouting((rs) => rs.filter((_, j) => j !== i)); setEditRoute(null); }}>Ukloni pravilo</button><button type="button" className={btnSecondary} onClick={() => setEditRoute(null)}>Gotovo</button></div>
                  </li>
                ) : (
                  <li key={i}><button type="button" onClick={() => setEditRoute(i)} className="flex w-full items-start gap-3 rounded-cm-k px-2 py-2 text-left hover:bg-cm-hover">
                    <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-[6px] bg-cm-ne-bg text-cm-t1"><ArrowRight size={14} /></span>
                    <span className="min-w-0"><span className="block text-[14px] leading-5 font-semibold text-cm-t1">{r.label || 'Nadležnost nije upisana'}</span><span className="block text-[12px] leading-[18px] text-cm-t3">{toFields(fields).find((f) => f.key === r.field)?.label ?? r.field ?? '—'}: {r.equals === '*' ? 'bilo koja vrijednost' : r.equals}</span></span>
                  </button></li>
                ))}
              </ul>
              {!locked && <button type="button" className="mt-2 flex items-center gap-1 text-[12px] font-semibold text-cm-tb hover:underline" onClick={() => { setRouting((rs) => [...rs, { field: '', equals: '*', sector: null, label: '' }]); setEditRoute(routing.length); }}><Plus size={14} />Dodaj pravilo</button>}
            </div>
          </Panel>
        </div>
      </div>
      {toast.node}
    </form>
  );
}
