'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { use, useEffect, useState } from 'react';
import { adminFetch, useCan, useSectors } from '@/lib/adminApi';
import type { CmsLifeEvent, LELink, LEStep } from '@/lib/lifeEvents';
import { Badge, FormField, PageTitle, Panel, RowMenu, Switch, btnPrimary, btnSecondary, btnSm, iconBtn, input, useToast } from '@/components/admin/ui';
import { ArrowDown, ArrowRight, ArrowUp, ArrowUpRight, Eye, Link01, Save01, Trash01 } from '@untitledui/icons';
import { MsIcon } from '@/lib/msIcon';

const ICONS = ['help', 'restaurant', 'bed', 'storefront', 'payments', 'tour', 'factory', 'report', 'gavel', 'warning', 'eco', 'water_drop', 'forest', 'description', 'badge', 'local_shipping'];

/** Linkovi kao čipovi (Figma): naziv + adresa; klik otvara uređivanje, „+ Dodaj link“ dodaje novi. */
function Links({ value, onChange, disabled, big }: { value: LELink[]; onChange: (v: LELink[]) => void; disabled?: boolean; big?: boolean }) {
  const [edit, setEdit] = useState<number | null>(null);
  return (
    <div className="flex flex-col items-start gap-2">
      {value.map((l, i) => edit === i || (!l.label && !l.url) ? (
        <div key={i} className="flex w-full flex-wrap gap-2">
          <input aria-label="Naziv linka" autoFocus className={`${input} !w-auto min-w-[160px] flex-1`} placeholder="Naziv, npr. Zahtjev za kategorizaciju" value={l.label} disabled={disabled} onChange={(e) => onChange(value.map((x, k) => k === i ? { ...x, label: e.target.value } : x))} />
          <input aria-label="Adresa" className={`${input} !w-auto min-w-[200px] flex-[1.4] text-[13px]`} placeholder="/e-usluge/obrasci/… ili https://" value={l.url} disabled={disabled} onChange={(e) => onChange(value.map((x, k) => k === i ? { ...x, url: e.target.value } : x))} />
          <button type="button" className={btnSecondary} onClick={() => setEdit(null)}>Gotovo</button>
          <button type="button" className={iconBtn} aria-label="Ukloni link" disabled={disabled} onClick={() => { onChange(value.filter((_, k) => k !== i)); setEdit(null); }}><Trash01 /></button>
        </div>
      ) : big ? (
        <div key={i} className="flex w-full gap-3">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-cm-brb text-cm-tb"><ArrowUpRight size={14} /></span>
          <div className="min-w-0 flex-1 space-y-1.5">
            <p className="text-[16px] leading-6 font-semibold text-cm-t1">{l.label}</p>
            <button type="button" disabled={disabled} onClick={() => setEdit(i)} className="inline-flex max-w-full items-center gap-1.5 rounded-[6px] border border-cm-ob bg-cm-pov2 px-2.5 py-1 text-[12px] leading-[18px] font-semibold text-cm-tb hover:border-cm-obj"><Link01 size={14} /><span className="truncate">{l.url}</span></button>
          </div>
        </div>
      ) : (
        <button key={i} type="button" disabled={disabled} onClick={() => setEdit(i)} title="Uredi link" className="inline-flex max-w-full items-center gap-1.5 rounded-[6px] border border-cm-ob bg-cm-pov2 px-2.5 py-1 text-[12px] leading-[18px] hover:border-cm-obj">
          <Link01 size={14} className="shrink-0 text-cm-tb" /><b className="truncate font-semibold text-cm-tb">{l.label}</b><span className="truncate text-cm-t3">{l.url}</span>
        </button>
      ))}
      {!disabled && !big && <button type="button" className="text-[12px] leading-[18px] font-semibold text-cm-tb hover:underline" onClick={() => { onChange([...value, { label: '', url: '' }]); setEdit(value.length); }}>+ Dodaj link</button>}
    </div>
  );
}

export default function LifeEventEditor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const toast = useToast();
  const sectors = useSectors();
  const canWrite = useCan('objave', 'write');
  const canVerify = useCan('objave', 'publish');
  const canDelete = useCan('objave', 'delete');
  const [e, setE] = useState<CmsLifeEvent | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { adminFetch<CmsLifeEvent>(`/admin/life-events/${id}`).then(setE).catch((x) => toast.err(x.message)); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!e) return <div className="h-64 animate-pulse rounded-[12px] bg-cm-hover">{toast.node}</div>;
  const set = <K extends keyof CmsLifeEvent>(k: K, v: CmsLifeEvent[K]) => setE({ ...e, [k]: v });
  const setStep = (i: number, p: Partial<LEStep>) => set('steps', e.steps.map((s, k) => (k === i ? { ...s, ...p } : s)));
  const move = (i: number, d: number) => { const s = [...e.steps]; [s[i], s[i + d]] = [s[i + d], s[i]]; set('steps', s); };

  async function save(ev?: React.FormEvent) {
    ev?.preventDefault();
    setBusy(true);
    try {
      const { title, audience, icon, sector, summary, keywords, contact, steps, links, published, verified, position } = e!;
      setE(await adminFetch<CmsLifeEvent>(`/admin/life-events/${id}`, { method: 'PATCH', body: JSON.stringify({ title, audience, icon, sector, summary, keywords, contact, steps, links, published, verified, position }) }));
      toast.ok('Spremljeno');
    } catch (x: any) { toast.err(x.message); } finally { setBusy(false); }
  }
  async function remove() {
    if (!confirm(`Obrisati „${e!.title}“?`)) return;
    try { await adminFetch(`/admin/life-events/${id}`, { method: 'DELETE' }); router.push('/admin/zivotne-situacije'); } catch (x: any) { toast.err(x.message); }
  }
  const ro = !canWrite;

  const inline = 'w-full rounded-[6px] border border-transparent bg-transparent px-1.5 -mx-1.5 hover:border-cm-ob focus:border-cm-fok focus:outline-none';
  return (
    <form onSubmit={save}>
      <PageTitle kicker={`Životne situacije › ${e.summary || 'vodič korak po korak'}`} title={e.title} />
      <div className="mb-[var(--cm-razmak-sekcija)] flex flex-wrap items-center gap-3">
        <span className="flex flex-1 items-center gap-2">{e.published ? <Badge tone="success" dot>Na portalu</Badge> : <Badge tone="gray" dot>Skriveno</Badge>}{e.verified ? <Badge tone="brand" dot>Provjereno</Badge> : <Badge tone="warning" dot>U pripremi</Badge>}</span>
        <div className="btn-row flex gap-2.5">
          {e.published && <Link href={`/zivotne-situacije/${e.slug}`} target="_blank" className={btnSecondary}><Eye />Pregled</Link>}
          {canWrite && <button className={btnPrimary} disabled={busy}><Save01 />Spremi</button>}
        </div>
      </div>
      <div className="grid items-start gap-[var(--cm-razmak-sekcija)] lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-[var(--cm-razmak-sekcija)]">
          <Panel title="Koraci" sub="Redoslijed kojim građanin ili firma rješava situaciju. Uz korak dodajte linkove na obrasce." actions={!ro ? <button type="button" className="flex shrink-0 items-center gap-1 text-[14px] font-semibold text-cm-tb hover:underline" onClick={() => set('steps', [...e.steps, { title: '', text: '', links: [] }])}>Dodaj korak<ArrowRight size={16} /></button> : undefined}>
            <ol className="flex flex-col gap-3">
              {e.steps.map((s, i) => (
                <li key={i} className="flex gap-3 rounded-cm-k border border-cm-ob p-3.5">
                  <span aria-hidden className="flex size-7 shrink-0 items-center justify-center rounded-full bg-cm-brb text-[14px] font-semibold text-cm-tb">{i + 1}</span>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <input aria-label={`Naslov koraka ${i + 1}`} className={`${inline} text-[16px] leading-6 font-semibold text-cm-t1`} value={s.title} disabled={ro} onChange={(x) => setStep(i, { title: x.target.value })} placeholder="Naslov koraka" />
                    <textarea aria-label={`Opis koraka ${i + 1}`} className={`${inline} resize-none text-[14px] leading-5 text-cm-t2 [field-sizing:content]`} rows={2} value={s.text} disabled={ro} onChange={(x) => setStep(i, { text: x.target.value })} placeholder="Šta se radi, gdje i u kojem roku" />
                    <Links value={s.links ?? []} disabled={ro} onChange={(v) => setStep(i, { links: v })} />
                  </div>
                  {!ro && <RowMenu label={`Korak ${i + 1}`} items={[
                    { label: 'Pomjeri gore', icon: ArrowUp, onClick: () => move(i, -1), hidden: i === 0 },
                    { label: 'Pomjeri dolje', icon: ArrowDown, onClick: () => move(i, 1), hidden: i === e.steps.length - 1 },
                    { label: 'Ukloni korak', icon: Trash01, danger: true, onClick: () => set('steps', e.steps.filter((_, k) => k !== i)) },
                  ]} />}
                </li>
              ))}
            </ol>
          </Panel>
          <Panel title="Povezano" sub="Dodatni linkovi uz situaciju (propisi, registri, druge stranice)." actions={!ro ? <button type="button" className="flex shrink-0 items-center gap-1 text-[14px] font-semibold text-cm-tb hover:underline" onClick={() => set('links', [...e.links, { label: '', url: '' }])}>Dodaj link<ArrowRight size={16} /></button> : undefined}>
            <Links big value={e.links} disabled={ro} onChange={(v) => set('links', v)} />
          </Panel>
        </div>
        <div className="flex flex-col gap-[var(--cm-razmak-sekcija)]">
          <Panel title="Osnovno">
            <FormField label="Naslov" required><input className={input} value={e.title} disabled={ro} onChange={(x) => set('title', x.target.value)} required /></FormField>
            <FormField label="Kratki opis"><input className={input} value={e.summary} disabled={ro} onChange={(x) => set('summary', x.target.value)} /></FormField>
            <FormField label="Za koga"><select className={input} value={e.audience} disabled={ro} onChange={(x) => set('audience', x.target.value as CmsLifeEvent['audience'])}><option value="GRADJANI">Građane</option><option value="PRIVREDA">Privredu</option></select></FormField>
            <FormField label="Sektor"><select className={input} value={e.sector ?? ''} disabled={ro} onChange={(x) => set('sector', x.target.value || null)}><option value="">Više sektora</option>{sectors.map((s) => <option key={s.key} value={s.key}>{s.name}</option>)}</select></FormField>
            <FormField label="Nadležni (kontakt)"><input className={input} value={e.contact} disabled={ro} onChange={(x) => set('contact', x.target.value)} /></FormField>
            <FormField label="Ikona" hint="Ikona na kartici situacije na portalu.">
              <div className="relative"><MsIcon name={e.icon} size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-cm-tb" />
                <select className={`${input} pl-9`} value={e.icon} disabled={ro} onChange={(x) => set('icon', x.target.value)}>{(ICONS.includes(e.icon) ? ICONS : [e.icon, ...ICONS]).map((ic) => <option key={ic} value={ic}>{ic}</option>)}</select></div>
            </FormField>
            <FormField label="Riječi za pretragu" hint="Kako ljudi to kažu: npr. „restoran, apartman, zvjezdice“."><input className={input} value={e.keywords} disabled={ro} onChange={(x) => set('keywords', x.target.value)} /></FormField>
          </Panel>
          <Panel title="Objava">
            <Switch label="Prikaži na portalu" hint="Vidljivo u listi, na stranici i u pretrazi." checked={e.published} disabled={ro} onChange={(v) => set('published', v)} />
            <div className="border-t border-cm-ob pt-3"><Switch label="Sadržaj provjeren" hint="Uklanja oznaku „u pripremi“. Potvrđuje urednik nakon provjere s nadležnim sektorom." checked={e.verified} disabled={!canVerify} onChange={(v) => set('verified', v)} /></div>
            <div className="border-t border-cm-ob pt-3"><FormField label="Redoslijed u listi"><input type="number" min={0} className={input} value={e.position} disabled={ro} onChange={(x) => set('position', Number(x.target.value))} /></FormField></div>
          </Panel>
          {canDelete && <div><button type="button" className={`${btnSm} bg-cm-er text-white hover:opacity-90`} onClick={remove}><Trash01 />Obriši situaciju</button></div>}
        </div>
      </div>
      {toast.node}
    </form>
  );
}
