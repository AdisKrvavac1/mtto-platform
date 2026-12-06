'use client';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { adminFetch, useSectors } from '@/lib/adminApi';
import { type RegField, type Registry, typeLabel } from '@/lib/registry';
import FieldsEditor, { type Draft, type Flag, draft, toFields } from '@/components/admin/FieldsEditor';
import { Badge, FormField, Panel, Switch, btnPrimary, btnSecondary, input, useToast } from '@/components/admin/ui';
import { InfoCircle, Plus } from '@untitledui/icons';

const FLAGS: Flag[] = [
  { k: 'required', label: 'Obavezno', hint: 'Zapis se ne može spremiti bez ove vrijednosti' },
  { k: 'public', label: 'Javno', hint: 'Prikazuje se na portalu, u javnom CSV-u i API-ju' },
  { k: 'list', label: 'U tabeli', hint: 'Kolona u listi zapisa' },
  { k: 'search', label: 'Pretraga', hint: 'Pretraga po pojmu traži i u ovom polju' },
  { k: 'filter', label: 'Filter', hint: 'Javni filter (padajuća lista)', types: ['select', 'boolean'] },
  { k: 'unique', label: 'Jedinstveno', hint: 'Ne smije se ponoviti; po njemu uvoz ažurira postojeće zapise', types: ['text', 'integer', 'email', 'url'] },
];

export default function RegistrySettings({ registry, canPublish, onSaved }: { registry?: Registry; canPublish: boolean; onSaved?: (r: Registry) => void }) {
  const router = useRouter();
  const toast = useToast();
  const sectors = useSectors();
  const [s, setS] = useState({
    name: registry?.name ?? '', slug: registry?.slug ?? '', description: registry?.description ?? '', legalBasis: registry?.legalBasis ?? '',
    sector: registry?.sector ?? '', geo: registry?.geo ?? false, public: registry?.public ?? false, titleField: registry?.titleField ?? '',
  });
  const [fields, setFields] = useState<Draft[]>(() => registry?.fields.map((f) => draft(f, true)) ?? [draft({ key: 'naziv', label: 'Naziv', type: 'text', required: true, public: true, search: true, list: true }, false)]);
  const [busy, setBusy] = useState(false);
  const locked = !canPublish;
  const set = (k: keyof typeof s, v: any) => setS((x) => ({ ...x, [k]: v }));
  const textFields = useMemo(() => fields.filter((f) => f.key && ['text', 'select', 'integer'].includes(f.type)), [fields]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const body = {
      ...s, sector: s.sector || null,
      fields: toFields(fields),
    };
    try {
      const r = registry
        ? await adminFetch<Registry>(`/admin/registries/${registry.id}`, { method: 'PATCH', body: JSON.stringify(body) })
        : await adminFetch<Registry>('/admin/registries', { method: 'POST', body: JSON.stringify(body) });
      toast.ok(registry ? 'Postavke registra spremljene' : 'Registar je kreiran. Dodajte zapise ili uvezite CSV.');
      if (registry) { setFields(r.fields.map((f) => draft(f, true))); onSaved?.(r); } else router.push(`/admin/registri/${r.id}`);
    } catch (err: any) { toast.err(err.message); } finally { setBusy(false); }
  }

  const removed = registry?.fields.filter((f) => !fields.some((d) => d.key === f.key)) ?? [];

  return (
    <form onSubmit={save}>
      {!registry && (
        <div className="mb-[var(--cm-razmak-sekcija)] flex flex-wrap items-center gap-3">
          <span className="flex-1"><Badge tone="gray" dot>Nacrt</Badge></span>
          {!locked && <div className="btn-row flex gap-2.5"><button type="button" className={btnSecondary} onClick={() => router.push('/admin/registri')}>Odustani</button><button className={btnPrimary} disabled={busy}><Plus />Kreiraj registar</button></div>}
        </div>
      )}
      <div className="grid items-start gap-[var(--cm-razmak-sekcija)] lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-[var(--cm-razmak-sekcija)]">
          <Panel title="Osnovno" sub="Naziv i opis prikazuju se na vrhu javne stranice registra.">
            <FormField label="Naziv registra" required><input className={input} value={s.name} required minLength={3} disabled={locked} onChange={(e) => set('name', e.target.value)} placeholder="npr. Registar turističkih vodiča" /></FormField>
            <FormField label="Sektor" hint="Zapise mijenjaju samo korisnici tog sektora"><select className={input} value={s.sector} disabled={locked} onChange={(e) => set('sector', e.target.value)}><option value="">Svi sektori</option>{sectors.filter((x) => x.active || x.key === s.sector).map((x) => <option key={x.key} value={x.key}>{x.name}</option>)}</select></FormField>
            <FormField label="Opis"><input className={input} value={s.description} disabled={locked} onChange={(e) => set('description', e.target.value)} placeholder="Šta registar sadrži i kome je namijenjen" /></FormField>
            <FormField label="Pravni osnov"><input className={input} value={s.legalBasis} disabled={locked} onChange={(e) => set('legalBasis', e.target.value)} placeholder="Zakon ili pravilnik po kojem se registar vodi" /></FormField>
            <FormField label="Adresa na portalu" hint={registry ? 'Ne mijenja se nakon kreiranja' : 'Prazno = iz naziva'}>
              <div className={`${input} flex items-center !px-0`}><span className="pl-3 text-cm-t3">/registri/</span>
                <input className="h-full min-w-0 flex-1 border-0 bg-transparent py-0 pl-0.5 pr-3 shadow-none outline-none focus:!border-0 focus:!shadow-none" value={s.slug} disabled={!!registry || locked} onChange={(e) => set('slug', e.target.value)} /></div>
            </FormField>
            <Switch checked={s.public} disabled={locked} onChange={(v) => set('public', v)} label="Objavljen na portalu" hint="Javna polja vidljiva su na portalu, u CSV-u i u javnom API-ju." />
            <div className="border-t border-cm-ob pt-3"><Switch checked={s.geo} disabled={locked} onChange={(v) => set('geo', v)} label="Zapisi imaju lokaciju" hint="Unos koordinata i prikaz zapisa na karti." /></div>
          </Panel>
          <Panel title={`Polja · ${fields.length}`} sub="Redoslijed polja je redoslijed u formi, tabeli i CSV-u. Ključ polja se ne mijenja nakon kreiranja.">
            <div className="-mx-[var(--cm-padding-kartica)] -mb-[var(--cm-padding-kartica)]"><FieldsEditor fields={fields} setFields={setFields} locked={locked} flags={FLAGS} /></div>
          </Panel>
        </div>
        <Panel title="Prikaz" sub="Naslov zapisa u tabeli, dosjeu i na karti." className="lg:sticky lg:top-0">
          <FormField label="Naslovno polje"><select className={input} value={s.titleField} disabled={locked} onChange={(e) => set('titleField', e.target.value)}><option value="">Prvo tekstualno polje</option>{textFields.map((f) => <option key={f._id} value={f.key}>{f.label}</option>)}</select></FormField>
          <div className="flex gap-2.5 rounded-cm-k border border-cm-in-ob bg-cm-in-bg p-3.5">
            <InfoCircle size={18} className="mt-px shrink-0 text-cm-in" />
            <div><p className="text-[14px] leading-5 font-semibold text-cm-t1">{fields.filter((f) => f.public).length} javnih i {fields.filter((f) => !f.public).length} internih polja</p><p className="mt-1 text-[12px] leading-[18px] text-cm-t2">Interna polja (napomene, kontakt podnosioca) vidi samo CMS; ne pojavljuju se na portalu, u CSV-u ni u API-ju.</p></div>
          </div>
          {removed.length > 0 && <p className="text-[12px] leading-[18px] text-cm-up">Uklanjate: {removed.map((f) => `${f.label} (${typeLabel(f.type)})`).join(', ')}. Postojeće vrijednosti ostaju u bazi i internom izvozu, ali se više ne prikazuju.</p>}
          {registry && !locked && <button className={`${btnPrimary} w-full`} disabled={busy}>Spremi postavke</button>}
        </Panel>
      </div>
      {toast.node}
    </form>
  );
}

function Toggle({ checked, onChange, title, text, disabled }: { checked: boolean; onChange: (v: boolean) => void; title: string; text: string; disabled?: boolean }) {
  return (
    <label className={`flex cursor-pointer items-start gap-3 rounded-[12px] p-4 ring-1 ring-inset ${checked ? 'bg-[var(--br-50)] ring-[var(--br-300)]' : 'ring-cm-ob'} ${disabled ? 'cursor-default opacity-70' : ''}`}>
      <input type="checkbox" role="switch" className="peer sr-only" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span aria-hidden className={`mt-0.5 flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--br-500)] ${checked ? 'bg-[var(--br-600)]' : 'bg-cm-ob'}`}><span className={`size-4 rounded-full bg-cm-pov shadow transition-transform ${checked ? 'translate-x-4' : ''}`} /></span>
      <span><span className="block text-[14px] font-medium text-cm-t2">{title}</span><span className="block text-[14px] text-cm-t2">{text}</span></span>
    </label>
  );
}
