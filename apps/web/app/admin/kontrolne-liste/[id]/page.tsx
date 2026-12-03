'use client';
// F4-03: uređivanje kontrolne liste – cjeline, pitanja, propis uz pitanje, objava i potvrda sadržaja.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { use, useEffect, useState } from 'react';
import { adminFetch, useCan, useSectors } from '@/lib/adminApi';
import type { ChecklistItem, ChecklistSection } from '@/lib/trade';
import { Card, CardHeader, Field, PageTitle, btnPrimary, btnSecondary, iconBtn, input, useToast } from '@/components/admin/ui';
import { ArrowDown, ArrowUp, LinkExternal01, Plus, Save01, Trash01 } from '@untitledui/icons';

type CL = { id: string; slug: string; title: string; description: string; sector: string | null; audience: string; sections: ChecklistSection[]; legalNote: string; published: boolean; verified: boolean; usage: string[]; inspection: string | null };

export default function ChecklistEditor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const toast = useToast();
  const sectors = useSectors();
  const canWrite = useCan('registri', 'write');
  const canVerify = useCan('registri', 'publish');
  const canDelete = useCan('registri', 'delete');
  const [c, setC] = useState<CL | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { adminFetch<CL>(`/admin/checklists/${id}`).then(setC).catch((x) => toast.err(x.message)); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!c) return <div className="h-64 animate-pulse rounded-[12px] bg-[#f5f5f5]">{toast.node}</div>;
  const set = <K extends keyof CL>(k: K, v: CL[K]) => setC({ ...c, [k]: v });
  const setSec = (si: number, p: Partial<ChecklistSection>) => set('sections', c.sections.map((s, k) => (k === si ? { ...s, ...p } : s)));
  const setItem = (si: number, ii: number, p: Partial<ChecklistItem>) => setSec(si, { items: c.sections[si].items.map((it, k) => (k === ii ? { ...it, ...p } : it)) });
  const moveItem = (si: number, ii: number, d: number) => { const it = [...c.sections[si].items]; [it[ii], it[ii + d]] = [it[ii + d], it[ii]]; setSec(si, { items: it }); };
  const ro = !canWrite;

  async function save(ev?: React.FormEvent) {
    ev?.preventDefault(); setBusy(true);
    try {
      const { title, description, sector, audience, sections, legalNote, published, verified, usage, inspection } = c!;
      setC(await adminFetch<CL>(`/admin/checklists/${id}`, { method: 'PATCH', body: JSON.stringify({ title, description, sector, audience, sections, legalNote, published, verified, usage, inspection }) }));
      toast.ok('Spremljeno');
    } catch (x: any) { toast.err(x.message); } finally { setBusy(false); }
  }
  async function remove() {
    if (!confirm(`Obrisati „${c!.title}“?`)) return;
    try { await adminFetch(`/admin/checklists/${id}`, { method: 'DELETE' }); router.push('/admin/kontrolne-liste'); } catch (x: any) { toast.err(x.message); }
  }

  return (
    <form onSubmit={save}>
      <PageTitle kicker={c.description || 'Kontrolna lista'} crumbs={['Kontrolne liste', c.title]} title={c.title}>
        {c.published && <Link href={`/trgovina/samoprocjena/${c.slug}`} target="_blank" className={btnSecondary}><LinkExternal01 />Na portalu</Link>}
        {canWrite && <button className={btnPrimary} disabled={busy}><Save01 />Spremi</button>}
      </PageTitle>
      <div className="grid items-start gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          {c.sections.map((s, si) => (
            <Card key={si}>
              <div className="flex items-center gap-3 border-b border-[#e5e5e5] p-4 md:px-6">
                <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--br-100)] text-[14px] font-semibold text-[var(--br-700)]">{si + 1}</span>
                <input aria-label={`Naziv cjeline ${si + 1}`} className={`${input} font-semibold`} value={s.title} disabled={ro} onChange={(x) => setSec(si, { title: x.target.value })} placeholder="Naziv cjeline, npr. Cijene" />
                {!ro && <button type="button" className={`${iconBtn} hover:!text-[#d92d20]`} aria-label="Ukloni cjelinu" disabled={c.sections.length === 1} onClick={() => set('sections', c.sections.filter((_, k) => k !== si))}><Trash01 /></button>}
              </div>
              <ol className="divide-y divide-[#e5e5e5]">
                {s.items.map((it, ii) => (
                  <li key={ii} className="flex gap-3 p-4 md:px-6">
                    <div className="min-w-0 flex-1 space-y-2">
                      <textarea aria-label={`Pitanje ${ii + 1}`} className={input} rows={2} value={it.text} disabled={ro} onChange={(x) => setItem(si, ii, { text: x.target.value })} placeholder="Tvrdnja na koju „Da“ znači usklađeno" />
                      <div className="grid gap-2 md:grid-cols-2">
                        <input aria-label="Propis" className={input} value={it.legal ?? ''} disabled={ro} onChange={(x) => setItem(si, ii, { legal: x.target.value })} placeholder="Propis i član" />
                        <input aria-label="Link" className={`${input} font-mono text-[13px]`} value={it.link ?? ''} disabled={ro} onChange={(x) => setItem(si, ii, { link: x.target.value })} placeholder="/trgovina/neradni-dani (neobavezno)" />
                      </div>
                      <input aria-label="Pojašnjenje" className={input} value={it.hint ?? ''} disabled={ro} onChange={(x) => setItem(si, ii, { hint: x.target.value })} placeholder="Pojašnjenje za trgovca (neobavezno)" />
                    </div>
                    {!ro && <div className="flex shrink-0 flex-col gap-1">
                      <button type="button" className={iconBtn} aria-label="Pomjeri gore" disabled={ii === 0} onClick={() => moveItem(si, ii, -1)}><ArrowUp /></button>
                      <button type="button" className={iconBtn} aria-label="Pomjeri dolje" disabled={ii === s.items.length - 1} onClick={() => moveItem(si, ii, 1)}><ArrowDown /></button>
                      <button type="button" className={`${iconBtn} hover:!text-[#d92d20]`} aria-label="Ukloni pitanje" disabled={s.items.length === 1} onClick={() => setSec(si, { items: s.items.filter((_, k) => k !== ii) })}><Trash01 /></button>
                    </div>}
                  </li>
                ))}
              </ol>
              {!ro && <div className="border-t border-[#e5e5e5] p-4 md:px-6"><button type="button" className={btnSecondary} onClick={() => setSec(si, { items: [...s.items, { id: '', text: '' }] })}><Plus />Dodaj pitanje</button></div>}
            </Card>
          ))}
          {!ro && <button type="button" className={btnSecondary} onClick={() => set('sections', [...c.sections, { title: '', items: [{ id: '', text: '' }] }])}><Plus />Dodaj cjelinu</button>}
        </div>
        <div className="space-y-6 xl:col-span-4">
          <Card>
            <CardHeader title="Osnovno" />
            <div className="space-y-5 p-4 md:p-6">
              <Field label="Naslov" required><input className={input} value={c.title} disabled={ro} onChange={(x) => set('title', x.target.value)} required /></Field>
              <Field label="Kratki opis"><textarea className={input} rows={3} value={c.description} disabled={ro} onChange={(x) => set('description', x.target.value)} /></Field>
              <Field label="Za koga"><input className={input} value={c.audience} disabled={ro} onChange={(x) => set('audience', x.target.value)} placeholder="Trgovci" /></Field>
              <Field label="Sektor"><select className={input} value={c.sector ?? ''} disabled={ro} onChange={(x) => set('sector', x.target.value || null)}><option value="">Više sektora</option>{sectors.map((s) => <option key={s.key} value={s.key}>{s.name}</option>)}</select></Field>
              <Field label="Gdje se koristi">
                <div className="space-y-2 text-[14px]">
                  {([['SAMOPROCJENA', 'Samoprocjena na portalu'], ['INSPEKCIJA', 'Javna lista inspekcije']] as const).map(([k, l]) => (
                    <label key={k} className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-[var(--br-600)]" disabled={ro} checked={c.usage.includes(k)} onChange={(x) => set('usage', x.target.checked ? [...c.usage, k] : c.usage.filter((u) => u !== k))} />{l}</label>
                  ))}
                </div>
              </Field>
              {c.usage.includes('INSPEKCIJA') && <Field label="Inspekcija"><select className={input} value={c.inspection ?? ''} disabled={ro} onChange={(x) => set('inspection', x.target.value || null)}><option value="">Nije navedeno</option>{['Tržišna', 'Turistička / ugostiteljska', 'Okolišna'].map((i) => <option key={i}>{i}</option>)}</select></Field>}
              <Field label="Napomena o propisima" hint="Prikazuje se dok lista nije potvrđena."><textarea className={input} rows={2} value={c.legalNote} disabled={ro} onChange={(x) => set('legalNote', x.target.value)} /></Field>
            </div>
          </Card>
          <Card>
            <CardHeader title="Objava" />
            <div className="space-y-4 p-4 text-[14px] md:p-6">
              <label className="flex items-start gap-3"><input type="checkbox" className="mt-0.5 size-4 accent-[var(--br-600)]" checked={c.published} disabled={ro} onChange={(x) => set('published', x.target.checked)} /><span><span className="font-medium text-[#171717]">Prikaži na portalu</span><span className="block text-[#525252]">Lista je dostupna na stranici Samoprocjena.</span></span></label>
              <label className="flex items-start gap-3"><input type="checkbox" className="mt-0.5 size-4 accent-[var(--br-600)]" checked={c.verified} disabled={!canVerify} onChange={(x) => set('verified', x.target.checked)} /><span><span className="font-medium text-[#171717]">Sadržaj provjeren</span><span className="block text-[#525252]">Uklanja oznaku „u pripremi“. Potvrđuje administrator nakon provjere sa sektorom i inspekcijom.</span></span></label>
            </div>
          </Card>
          {canDelete && <button type="button" className={`${btnSecondary} w-full !text-[#b42318]`} onClick={remove}><Trash01 />Obriši listu</button>}
        </div>
      </div>
      {toast.node}
    </form>
  );
}
