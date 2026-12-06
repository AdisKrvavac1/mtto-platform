'use client';
import { FIELD_TYPES, type RegField } from '@/lib/registry';
import { Field, RowMenu, iconBtn, input } from '@/components/admin/ui';
import { ArrowDown, ArrowUp, ChevronDown, Plus, Trash01 } from '@untitledui/icons';

/** Editor polja: zajednički za registry builder (F2-04) i obrasce (F2-05). */
export type Draft = RegField & { _id: string; _saved: boolean; _open?: boolean; _opts?: string };
export type Flag = { k: keyof RegField; label: string; hint: string; types?: string[] };

export const keyFromLabel = (label: string) => {
  const map: Record<string, string> = { č: 'c', ć: 'c', đ: 'dj', š: 's', ž: 'z' };
  const w = label.toLowerCase().replace(/[čćđšž]/g, (c) => map[c]).replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
  const k = w.map((x, i) => (i ? x[0].toUpperCase() + x.slice(1) : x)).join('').slice(0, 40);
  return /^[a-z]/.test(k) ? k : k ? `polje${k}` : '';
};
let seq = 0;
export const draft = (f: RegField, saved: boolean): Draft => ({ ...f, _id: `f${++seq}`, _saved: saved, _opts: (f.options ?? []).join('\n') });
export const toFields = (ds: Draft[]): RegField[] => ds.map(({ _id, _saved, _open, _opts, ...f }) => ({ ...f, options: f.type === 'select' ? (_opts ?? '').split('\n').map((o) => o.trim()).filter(Boolean) : undefined }));

export default function FieldsEditor({ fields, setFields, locked, flags }: { fields: Draft[]; setFields: React.Dispatch<React.SetStateAction<Draft[]>>; locked: boolean; flags: Flag[] }) {
  const upd = (id: string, patch: Partial<Draft>) => setFields((fs) => fs.map((f) => {
    if (f._id !== id) return f;
    const n = { ...f, ...patch };
    if (!f._saved && patch.label !== undefined && (!f.key || f.key === keyFromLabel(f.label))) n.key = keyFromLabel(patch.label);
    return n;
  }));
  const move = (i: number, d: number) => setFields((fs) => { const a = [...fs]; const [x] = a.splice(i, 1); a.splice(i + d, 0, x); return a; });
  const FLAGS = flags;
  const inline = ['required', 'public', 'list'] as (keyof RegField)[];
  const box = 'size-[18px] cursor-pointer rounded-[4px] border-cm-obj bg-cm-pov text-[var(--cm-brend-primarna)] focus:ring-[var(--br-ring)]';
  const add = () => setFields((fs) => [...fs, { ...draft({ key: '', label: '', type: 'text', list: false }, false), _open: true }]);
  return (
    <div className="flex flex-col gap-2">
      <ol className="flex flex-col gap-2">
        {fields.map((f, i) => {
          const opts = (f._opts ?? '').split('\n').filter((o) => o.trim()).length;
          return (
          <li key={f._id} className="rounded-cm-k border border-cm-ob bg-cm-pov">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-[6px] bg-cm-ne-bg text-[12px] font-semibold tabular-nums text-cm-t1">{i + 1}</span>
              <div className="min-w-[160px] flex-1">
                <input aria-label={`Naziv polja ${i + 1}`} className="-mx-1.5 w-full rounded-[6px] border border-transparent bg-transparent px-1.5 py-0.5 text-[14px] leading-5 font-semibold text-cm-t1 hover:border-cm-ob focus:border-cm-fok" value={f.label} disabled={locked} required onChange={(e) => upd(f._id, { label: e.target.value })} placeholder="Naziv polja" />
                <code className="block text-[12px] leading-[18px] text-cm-t3">{f.key || 'ključ iz naziva'}{!f.public && flags.some((x) => x.k === 'public') ? ' · interno' : ''}</code>
              </div>
              <span className="relative shrink-0">
                <select aria-label={`Vrsta polja ${i + 1}`} className="h-8 appearance-none rounded-[6px] border border-cm-obj bg-cm-pov py-0 pl-2.5 pr-7 text-[12px] font-medium text-cm-t1" value={f.type} disabled={locked} onChange={(e) => upd(f._id, { type: e.target.value as any, _open: e.target.value === 'select' ? true : f._open })}>
                  {FIELD_TYPES.map((t) => <option key={t.value} value={t.value}>{t.value === 'select' && f.type === 'select' ? `Izbor · ${opts} opcija` : t.label}</option>)}
                </select>
                <ChevronDown size={14} className="pointer-events-none absolute right-2 top-[9px] text-cm-i2" />
              </span>
              {FLAGS.filter((x) => inline.includes(x.k)).map((x) => (
                <label key={x.k} className="flex shrink-0 items-center gap-1.5 text-[12px] leading-[18px] text-cm-t1" title={x.hint}>
                  <input type="checkbox" className={box} checked={!!f[x.k]} disabled={locked} onChange={(e) => upd(f._id, { [x.k]: e.target.checked } as any)} />{x.label}
                </label>
              ))}
              <span className="flex shrink-0 items-center">
                <button type="button" className={`${iconBtn} !size-8`} aria-expanded={!!f._open} aria-label="Više postavki polja" title="Više postavki" onClick={() => upd(f._id, { _open: !f._open })}><ChevronDown className={f._open ? 'rotate-180 transition-transform' : 'transition-transform'} /></button>
                {!locked && <RowMenu label={`Polje ${i + 1}`} items={[
                  { label: 'Pomjeri gore', icon: ArrowUp, onClick: () => move(i, -1), hidden: i === 0 },
                  { label: 'Pomjeri dolje', icon: ArrowDown, onClick: () => move(i, 1), hidden: i === fields.length - 1 },
                  { label: 'Ukloni polje', icon: Trash01, danger: true, onClick: () => setFields((fs) => fs.filter((x) => x._id !== f._id)), hidden: fields.length === 1 },
                ]} />}
              </span>
            </div>
            {f._open && (
              <div className="grid gap-4 border-t border-cm-ob bg-cm-pov2 p-4 md:grid-cols-2">
                <fieldset className="space-y-2">
                  <legend className="mb-1 text-[14px] font-medium text-cm-t1">Ponašanje</legend>
                  {FLAGS.filter((x) => !inline.includes(x.k) && (!x.types || x.types.includes(f.type))).map((x) => (
                    <label key={x.k} className="flex items-start gap-2 text-[14px] text-cm-t2">
                      <input type="checkbox" className={`${box} mt-0.5`} checked={!!f[x.k]} disabled={locked} onChange={(e) => upd(f._id, { [x.k]: e.target.checked } as any)} />
                      <span><span className="font-medium text-cm-t1">{x.label}</span><span className="block text-[12px] text-cm-t3">{x.hint}</span></span>
                    </label>
                  ))}
                  <p className="pt-1 text-[12px] text-cm-t3">{FIELD_TYPES.find((t) => t.value === f.type)?.hint}</p>
                </fieldset>
                <div className="space-y-4">
                  {f.type === 'select' && <Field label="Opcije" hint="Jedna opcija po redu"><textarea className={input} rows={5} value={f._opts} disabled={locked} onChange={(e) => upd(f._id, { _opts: e.target.value })} /></Field>}
                  <Field label="Pomoć pri unosu"><input className={input} value={f.help ?? ''} disabled={locked} onChange={(e) => upd(f._id, { help: e.target.value })} placeholder="npr. Broj iz rješenja Ministarstva" /></Field>
                  {!f._saved && <Field label="Ključ polja" hint="Koristi se u CSV-u i API-ju"><input className={`${input} font-mono`} value={f.key} disabled={locked} onChange={(e) => upd(f._id, { key: e.target.value })} /></Field>}
                </div>
              </div>
            )}
          </li>
          );
        })}
      </ol>
      {!locked && <button type="button" className="flex items-center gap-1 self-start text-[14px] font-semibold text-cm-tb hover:underline" onClick={add}><Plus size={16} />Dodaj polje</button>}
    </div>
  );
}
