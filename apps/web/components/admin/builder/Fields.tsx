'use client';
/* Polja buildera: crtaju formu iz opisa (lib/siteSchema). Tekst, adresa, fotografija (učitavanje ili biblioteka), ikona, da/ne, liste s redoslijedom. */
import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, Copy01, Image01, Plus, Trash01, UploadCloud02, XClose } from '@untitledui/icons';
import { adminFetch } from '@/lib/adminApi';
import { SITE_ICONS, iconOf } from '@/lib/siteIcons';
import type { Field } from '@/lib/siteSchema';
import { btnSecondary, iconBtn, input } from '@/components/admin/ui';

type Obj = Record<string, any>;
const label = 'text-[14px] leading-5 font-medium text-[#404040]';
const hintCls = 'text-[12px] leading-[18px] text-[#737373]';

function ImageField({ value, onChange, disabled }: { value: string; onChange: (v: string) => void; disabled?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [lib, setLib] = useState<{ id: string; url: string; fileName: string }[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  async function upload(f: File) {
    if (!f.type.startsWith('image/')) { setErr('Odaberite sliku (JPG, PNG ili WebP).'); return; }
    if (f.size > 8 * 1024 * 1024) { setErr('Slika je veća od 8 MB. Smanjite je prije učitavanja.'); return; }
    setBusy(true); setErr(null);
    try { const fd = new FormData(); fd.append('file', f); onChange((await adminFetch<{ url: string }>('/admin/media', { method: 'POST', body: fd })).url); }
    catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }
  async function openLib() {
    setLib([]);
    try { setLib(await adminFetch('/admin/site-blocks/media?limit=60')); } catch (e: any) { setErr(e.message); setLib(null); }
  }
  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-3">
        <div className="flex h-[84px] w-[128px] shrink-0 items-center justify-center overflow-hidden rounded-[8px] bg-[#f5f5f5] ring-1 ring-inset ring-[#e5e5e5]">
          {value ? <img src={value} alt="" className="size-full object-cover" /> : <Image01 className="size-6 text-[#a3a3a3]" />}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <input className={`${input} font-mono text-[13px]`} value={value ?? ''} disabled={disabled} placeholder="/hero/slika.jpg ili učitajte" onChange={(e) => onChange(e.target.value)} aria-label="Adresa fotografije" />
          {!disabled && (
            <div className="flex flex-wrap gap-2">
              <button type="button" className={`${btnSecondary} !h-9 !px-3 !text-[14px]`} onClick={() => file.current?.click()} disabled={busy}><UploadCloud02 className="size-4" />{busy ? 'Učitavam…' : 'Učitaj'}</button>
              <button type="button" className={`${btnSecondary} !h-9 !px-3 !text-[14px]`} onClick={openLib}><Image01 className="size-4" />Iz biblioteke</button>
              {value && <button type="button" className={`${btnSecondary} !h-9 !px-3 !text-[14px]`} onClick={() => onChange('')}><XClose className="size-4" />Ukloni</button>}
            </div>
          )}
          <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ''; }} />
        </div>
      </div>
      {err && <p className="text-[12px] text-[#b42318]">{err}</p>}
      {lib && (
        <div className="rounded-[8px] bg-[#fafafa] p-3 ring-1 ring-inset ring-[#e5e5e5]">
          <div className="mb-2 flex items-center justify-between"><span className={label}>Biblioteka fotografija</span><button type="button" className={iconBtn} onClick={() => setLib(null)} aria-label="Zatvori biblioteku"><XClose /></button></div>
          {lib.length === 0 ? <p className={hintCls}>Učitavam ili još nema učitanih fotografija.</p> : (
            <div className="grid max-h-[260px] grid-cols-4 gap-2 overflow-y-auto sm:grid-cols-6">
              {lib.map((m) => <button key={m.id} type="button" title={m.fileName} onClick={() => { onChange(m.url); setLib(null); }} className="aspect-[4/3] overflow-hidden rounded-[6px] ring-1 ring-inset ring-[#e5e5e5] hover:ring-2 hover:ring-[var(--br-600)]"><img src={m.url} alt={m.fileName} loading="lazy" className="size-full object-cover" /></button>)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function IconField({ value, onChange, disabled }: { value: string; onChange: (v: string) => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const out = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', out); return () => document.removeEventListener('mousedown', out);
  }, [open]);
  const I = iconOf(value);
  return (
    <div ref={box} className="relative">
      <button type="button" disabled={disabled} onClick={() => setOpen((o) => !o)} aria-expanded={open} className={`${input} flex items-center gap-2 text-left`}>
        <span className="flex size-6 items-center justify-center rounded-[6px] bg-[var(--br-600)] text-white"><I className="size-4" /></span>
        <span className="flex-1 truncate">{SITE_ICONS[value]?.label ?? 'Odaberite ikonu'}</span><ChevronDown className="size-4 text-[#a3a3a3]" />
      </button>
      {open && (
        <div className="absolute left-0 top-full z-30 mt-1 grid w-[320px] grid-cols-6 gap-1 rounded-[8px] bg-white p-2 shadow-[0_12px_16px_-4px_rgba(10,13,18,0.08)] ring-1 ring-[#e5e5e5]" role="listbox" aria-label="Ikone">
          {Object.entries(SITE_ICONS).map(([k, { label: l, I: X }]) => (
            <button key={k} type="button" role="option" aria-selected={k === value} title={l} onClick={() => { onChange(k); setOpen(false); }}
              className={`flex aspect-square items-center justify-center rounded-[6px] ${k === value ? 'bg-[var(--br-100)] text-[var(--br-700)] ring-1 ring-[var(--br-300)]' : 'text-[#525252] hover:bg-[#fafafa]'}`}><X className="size-5" /></button>
          ))}
        </div>
      )}
    </div>
  );
}

function ListField({ f, value, onChange, disabled }: { f: Extract<Field, { t: 'list' }>; value: Obj[]; onChange: (v: Obj[]) => void; disabled?: boolean }) {
  const [open, setOpen] = useState<number | null>(value.length === 1 ? 0 : null);
  const list = Array.isArray(value) ? value : [];
  const move = (i: number, d: -1 | 1) => { const j = i + d; if (j < 0 || j >= list.length) return; const n = [...list]; [n[i], n[j]] = [n[j], n[i]]; onChange(n); setOpen(open === i ? j : open === j ? i : open); };
  const full = f.max != null && list.length >= f.max;
  return (
    <div className="flex flex-col gap-2">
      {list.map((o, i) => {
        const title = String(o?.[f.itemTitle] ?? '').trim() || `Stavka ${i + 1}`;
        const isOpen = open === i;
        return (
          <div key={i} className="rounded-[8px] bg-white ring-1 ring-inset ring-[#e5e5e5]">
            <div className="flex items-center gap-1 py-1 pl-3 pr-1">
              <button type="button" className="flex min-w-0 flex-1 items-center gap-2 py-1.5 text-left text-[14px] font-semibold text-[#171717]" onClick={() => setOpen(isOpen ? null : i)} aria-expanded={isOpen}>
                <ChevronDown className={`size-4 shrink-0 text-[#a3a3a3] transition-transform ${isOpen ? '' : '-rotate-90'}`} />
                {o?.hidden && <span className="rounded-full bg-[#f5f5f5] px-2 text-[12px] font-medium text-[#737373]">sakriveno</span>}
                <span className="truncate">{title}</span>
              </button>
              {!disabled && <>
                <button type="button" className={iconBtn} onClick={() => move(i, -1)} disabled={i === 0} aria-label="Pomjeri gore"><ArrowUp /></button>
                <button type="button" className={iconBtn} onClick={() => move(i, 1)} disabled={i === list.length - 1} aria-label="Pomjeri dolje"><ArrowDown /></button>
                {!full && <button type="button" className={iconBtn} onClick={() => { const n = [...list]; n.splice(i + 1, 0, structuredClone(o)); onChange(n); }} aria-label="Dupliraj"><Copy01 /></button>}
                <button type="button" className={iconBtn} onClick={() => { if (confirm(`Ukloniti „${title}“?`)) { onChange(list.filter((_, k) => k !== i)); setOpen(null); } }} aria-label="Ukloni"><Trash01 /></button>
              </>}
            </div>
            {isOpen && <div className="border-t border-[#f5f5f5] p-3"><Fields fields={f.item} value={o ?? {}} onChange={(v) => onChange(list.map((x, k) => (k === i ? v : x)))} disabled={disabled} /></div>}
          </div>
        );
      })}
      {!disabled && !full && <button type="button" className="inline-flex items-center gap-1 self-start text-[14px] font-semibold text-[var(--br-700)] hover:text-[var(--br-800)]" onClick={() => { onChange([...list, structuredClone(f.empty ?? {})]); setOpen(list.length); }}><Plus className="size-4" />{f.add}</button>}
      {full && <p className={hintCls}>Najviše {f.max} stavki.</p>}
    </div>
  );
}

export function Fields({ fields, value, onChange, disabled }: { fields: Field[]; value: Obj; onChange: (v: Obj) => void; disabled?: boolean }) {
  const set = (k: string, v: unknown) => onChange({ ...value, [k]: v });
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map((f) => {
        const v = value?.[f.k];
        const wide = f.t === 'list' || f.t === 'group' || f.t === 'image' || ('wide' in f && f.wide) || f.t === 'textarea';
        const id = `f-${f.k}-${Math.random().toString(36).slice(2, 7)}`;
        if (f.t === 'bool') return (
          <label key={f.k} className="flex items-center gap-3 sm:col-span-2">
            <input type="checkbox" className="size-4 accent-[var(--br-600)]" checked={!!v} disabled={disabled} onChange={(e) => set(f.k, e.target.checked)} />
            <span className={label}>{f.label}</span>
          </label>
        );
        return (
          <div key={f.k} className={`flex flex-col gap-1.5 ${wide ? 'sm:col-span-2' : ''}`}>
            {f.t === 'group' || f.t === 'list' ? <span className={`${label} font-semibold text-[#171717]`}>{f.label}</span> : <label htmlFor={id} className={label}>{f.label}</label>}
            {'hint' in f && f.hint && <span className={hintCls}>{f.hint}</span>}
            {f.t === 'text' && <input id={id} className={input} value={v ?? ''} disabled={disabled} onChange={(e) => set(f.k, e.target.value)} />}
            {f.t === 'url' && <input id={id} className={`${input} font-mono text-[13px]`} value={v ?? ''} disabled={disabled} placeholder="/stranica ili https://…" onChange={(e) => set(f.k, e.target.value)} />}
            {f.t === 'number' && <input id={id} type="number" min={1} max={60} className={`${input} max-w-[160px]`} value={v ?? ''} disabled={disabled} onChange={(e) => set(f.k, e.target.value === '' ? '' : Number(e.target.value))} />}
            {f.t === 'color' && (
              <div className="flex items-center gap-2">
                <input id={id} type="color" className="h-10 w-12 cursor-pointer rounded-[8px] border border-[#d4d4d4] bg-white p-1" value={/^#[0-9a-f]{6}$/i.test(v ?? '') ? v : '#171717'} disabled={disabled} onChange={(e) => set(f.k, e.target.value)} />
                <input aria-label={`${f.label} (HEX)`} className={`${input} max-w-[120px] font-mono text-[13px] uppercase`} value={v ?? ''} maxLength={7} placeholder="#171717" disabled={disabled} onChange={(e) => set(f.k, e.target.value.startsWith('#') ? e.target.value : `#${e.target.value}`)} />
              </div>
            )}
            {f.t === 'range' && (
              <div className="flex items-center gap-3">
                <input id={id} type="range" min={f.min} max={f.max} step={f.step ?? 1} className="w-full max-w-[320px] accent-[var(--br-600)]" value={Number(v ?? f.min)} disabled={disabled} onChange={(e) => set(f.k, Number(e.target.value))} />
                <span className="w-14 text-right text-[14px] font-semibold tabular-nums text-[#171717]">{Number(v ?? f.min)}{f.unit ?? ''}</span>
              </div>
            )}
            {f.t === 'textarea' && <textarea id={id} rows={3} className={`${input} h-auto min-h-[84px] py-2`} value={v ?? ''} disabled={disabled} onChange={(e) => set(f.k, e.target.value)} />}
            {f.t === 'select' && <select id={id} className={input} value={v ?? f.options[0][0]} disabled={disabled} onChange={(e) => set(f.k, e.target.value)}>{f.options.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>}
            {f.t === 'image' && <ImageField value={v ?? ''} onChange={(x) => set(f.k, x)} disabled={disabled} />}
            {f.t === 'icon' && <IconField value={v ?? ''} onChange={(x) => set(f.k, x)} disabled={disabled} />}
            {f.t === 'list' && <ListField f={f} value={v ?? []} onChange={(x) => set(f.k, x)} disabled={disabled} />}
            {f.t === 'group' && <div className="rounded-[8px] bg-[#fafafa] p-3 ring-1 ring-inset ring-[#e5e5e5]"><Fields fields={f.fields} value={v ?? {}} onChange={(x) => set(f.k, x)} disabled={disabled} /></div>}
          </div>
        );
      })}
    </div>
  );
}
