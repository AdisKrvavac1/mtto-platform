'use client';
/* Izgled portala (builder): sekcije naslovne (redoslijed, uključi/isključi, sadržaj), zaglavlje s menijem i footer. */
import { useEffect, useMemo, useState } from 'react';
import { adminFetch, getUser, useCan } from '@/lib/adminApi';
import { SECTION_LABEL, defaultsFor, merge, sectionsOf, type HomeBlock, type SectionId } from '@/lib/siteBlocks';
import { FOOTER_SCHEMA, HEADER_SCHEMA, HOME_SCHEMA } from '@/lib/siteSchema';
import { Fields } from '@/components/admin/builder/Fields';
import { Badge, Card, CardHeader, PageTitle, Tabs, btnPrimary, btnSecondary, btnTertiary, iconBtn, useToast } from '@/components/admin/ui';
import { ArrowDown, ArrowUp, ClockRewind, Eye, EyeOff, LinkExternal01, RefreshCcw01, Save01 } from '@untitledui/icons';

type Key = 'home' | 'header' | 'footer';
type Loaded = { data: any; updatedAt: string | null; updatedBy: string | null; history: { id: string; savedAt: string; savedBy: string | null }[] };
// zadano po instituciji prijavljenog korisnika: MTTO svoj sadržaj, nova institucija neutralan (ADR 0037)
const defaults = () => defaultsFor(typeof window !== 'undefined' ? getUser()?.tenant : null);
const fmt = (d: string) => new Intl.DateTimeFormat('bs-BA', { day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Sarajevo' }).format(new Date(d));

export default function SiteBuilder() {
  const toast = useToast();
  const canWrite = useCan('portal', 'write');
  const [tab, setTab] = useState<Key>('home');
  const [meta, setMeta] = useState<Partial<Record<Key, Loaded>>>({});
  const [draft, setDraft] = useState<Partial<Record<Key, any>>>({});
  const [dirty, setDirty] = useState<Partial<Record<Key, boolean>>>({});
  const [section, setSection] = useState<SectionId>('hero');
  const [busy, setBusy] = useState(false);

  async function load(k: Key) {
    try {
      const r = await adminFetch<Loaded>(`/admin/site-blocks/${k}`);
      setMeta((m) => ({ ...m, [k]: r }));
      setDraft((d) => ({ ...d, [k]: merge(structuredClone(defaults()[k]), r.data) }));
      setDirty((d) => ({ ...d, [k]: false }));
    } catch (e: any) { toast.err(e.message); }
  }
  useEffect(() => { load('home'); load('header'); load('footer'); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (Object.values(dirty).some(Boolean)) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', warn); return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const edit = (k: Key, v: any) => { setDraft((d) => ({ ...d, [k]: v })); setDirty((d) => ({ ...d, [k]: true })); };
  async function save(k: Key) {
    setBusy(true);
    try {
      const r = await adminFetch<Loaded>(`/admin/site-blocks/${k}`, { method: 'PUT', body: JSON.stringify({ data: draft[k] }) });
      setMeta((m) => ({ ...m, [k]: r })); setDirty((d) => ({ ...d, [k]: false }));
      toast.ok('Sačuvano. Promjena je odmah vidljiva na portalu.');
    } catch (e: any) { toast.err(e.message); } finally { setBusy(false); }
  }
  async function restore(k: Key, v: string) {
    if (!confirm('Vratiti ovu verziju? Trenutni sadržaj ostaje u historiji.')) return;
    setBusy(true);
    try { await adminFetch(`/admin/site-blocks/${k}/restore/${v}`, { method: 'POST' }); await load(k); toast.ok('Verzija vraćena'); } catch (e: any) { toast.err(e.message); } finally { setBusy(false); }
  }
  async function reset(k: Key) {
    if (!confirm('Vratiti zadani izgled iz dizajna? Sačuvani sadržaj ostaje u historiji verzija.')) return;
    setBusy(true);
    try { await adminFetch(`/admin/site-blocks/${k}/reset`, { method: 'POST' }); await load(k); toast.ok('Vraćen zadani izgled'); } catch (e: any) { toast.err(e.message); } finally { setBusy(false); }
  }

  const home = draft.home as HomeBlock | undefined;
  const sections = useMemo(() => (home ? sectionsOf(home) : []), [home]);
  const m = meta[tab];
  const setSections = (s: HomeBlock['sections']) => edit('home', { ...home, sections: s });
  const moveSection = (i: number, d: -1 | 1) => { const j = i + d; if (j < 0 || j >= sections.length) return; const n = [...sections]; [n[i], n[j]] = [n[j], n[i]]; setSections(n); };

  const actions = (
    <div className="flex flex-wrap items-center gap-3">
      <a href={tab === 'home' ? '/' : '/vijesti'} target="_blank" rel="noopener" className={btnSecondary}><LinkExternal01 />Pogledaj portal</a>
      {canWrite && <button type="button" className={btnPrimary} disabled={busy || !dirty[tab]} onClick={() => save(tab)}><Save01 />{dirty[tab] ? 'Sačuvaj promjene' : 'Sačuvano'}</button>}
    </div>
  );

  return (
    <div className="space-y-8">
      {toast.node}
      <PageTitle kicker="Sadržaj portala" title="Izgled portala" crumbs={['Sadržaj', 'Izgled portala']}>{actions}</PageTitle>
      <Tabs items={[{ value: 'home', label: 'Naslovna' }, { value: 'header', label: 'Zaglavlje i meni' }, { value: 'footer', label: 'Footer' }]} value={tab} onChange={(v) => setTab(v as Key)} />

      <div className="flex flex-col gap-2 rounded-[12px] bg-[#fafafa] px-4 py-3 text-[14px] text-[#525252] ring-1 ring-inset ring-[#e5e5e5] md:flex-row md:items-center md:justify-between">
        <span>{m?.updatedAt ? <>Zadnja izmjena: <b className="font-semibold text-[#404040]">{fmt(m.updatedAt)}</b>{m.updatedBy ? `, ${m.updatedBy}` : ''}</> : 'Prikazuje se zadani izgled iz dizajna. Prvo čuvanje ga preuzima kao polaznu verziju.'}{dirty[tab] && <span className="ml-2"><Badge tone="warning">Nesačuvane promjene</Badge></span>}</span>
        <span className="flex flex-wrap items-center gap-2">
          {m?.history?.length ? (
            <label className="flex items-center gap-2"><ClockRewind className="size-4 text-[#a3a3a3]" /><select className="h-9 rounded-[8px] bg-white px-2 text-[14px] ring-1 ring-inset ring-[#d4d4d4]" disabled={!canWrite || busy} value="" onChange={(e) => e.target.value && restore(tab, e.target.value)} aria-label="Vrati raniju verziju">
              <option value="">Ranije verzije ({m.history.length})</option>
              {m.history.map((h) => <option key={h.id} value={h.id}>{fmt(h.savedAt)}{h.savedBy ? ` · ${h.savedBy}` : ''}</option>)}
            </select></label>
          ) : null}
          {canWrite && m?.updatedAt && <button type="button" className={`${btnTertiary} !h-9`} disabled={busy} onClick={() => reset(tab)}><RefreshCcw01 />Zadani izgled</button>}
        </span>
      </div>

      {tab === 'home' && home && (
        <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
          <Card className="self-start">
            <CardHeader title="Sekcije naslovne" description="Redoslijed, prikaz i odabir za uređivanje." />
            <ul className="divide-y divide-[#f5f5f5] p-2">
              {sections.map((s, i) => (
                <li key={s.id} className={`flex items-center gap-1 rounded-[8px] ${section === s.id ? 'bg-[var(--br-50)]' : ''}`}>
                  <button type="button" onClick={() => setSection(s.id)} aria-current={section === s.id ? 'true' : undefined} className={`flex min-w-0 flex-1 items-center gap-2 px-3 py-2.5 text-left text-[14px] font-semibold ${s.enabled ? 'text-[#171717]' : 'text-[#a3a3a3] line-through'} ${section === s.id ? '!text-[var(--br-700)]' : ''}`}>
                    <span className="w-5 shrink-0 text-[12px] font-medium text-[#a3a3a3]">{i + 1}.</span><span className="truncate">{SECTION_LABEL[s.id]}</span>
                  </button>
                  {canWrite && <>
                    <button type="button" className={iconBtn} title={s.enabled ? 'Sakrij sekciju' : 'Prikaži sekciju'} aria-label={s.enabled ? 'Sakrij sekciju' : 'Prikaži sekciju'} onClick={() => setSections(sections.map((x) => (x.id === s.id ? { ...x, enabled: !x.enabled } : x)))}>{s.enabled ? <Eye /> : <EyeOff />}</button>
                    <button type="button" className={iconBtn} aria-label="Pomjeri gore" disabled={i === 0} onClick={() => moveSection(i, -1)}><ArrowUp /></button>
                    <button type="button" className={iconBtn} aria-label="Pomjeri dolje" disabled={i === sections.length - 1} onClick={() => moveSection(i, 1)}><ArrowDown /></button>
                  </>}
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <CardHeader title={SECTION_LABEL[section]} badge={sections.find((s) => s.id === section)?.enabled === false ? <Badge tone="gray">Sakrivena</Badge> : undefined}
              description={section === 'news' ? 'Vijesti i javni pozivi dolaze iz Objava i Javnih poziva; ovdje su naslovi i tekstovi sekcije.' : section === 'eko' ? 'Mjerenja dolaze automatski (CAMS i GloFAS); ovdje su naslovi sekcije.' : section === 'gis' ? 'Lokacije na karti uređuju se u „Lokacije na karti“.' : undefined} />
            <div className="p-5 md:p-6"><Fields fields={HOME_SCHEMA[section]} value={(home as any)[section] ?? {}} onChange={(v) => edit('home', { ...home, [section]: v })} disabled={!canWrite} /></div>
          </Card>
        </div>
      )}
      {tab === 'header' && draft.header && (
        <Card><CardHeader title="Zaglavlje i glavni meni" description="Gornja traka, stavke menija i padajući meniji. Pretraga i izbor jezika su uvijek prikazani." /><div className="p-5 md:p-6"><Fields fields={HEADER_SCHEMA} value={draft.header} onChange={(v) => edit('header', v)} disabled={!canWrite} /></div></Card>
      )}
      {tab === 'footer' && draft.footer && (
        <Card><CardHeader title="Footer" description="Traka za obavijesti, opis, kolone linkova i društvene mreže." /><div className="p-5 md:p-6"><Fields fields={FOOTER_SCHEMA} value={draft.footer} onChange={(v) => edit('footer', v)} disabled={!canWrite} /></div></Card>
      )}
      {canWrite && dirty[tab] && (
        <div className="sticky bottom-4 z-20 flex justify-end"><button type="button" className={`${btnPrimary} shadow-[0_12px_16px_-4px_rgba(10,13,18,0.16)]`} disabled={busy} onClick={() => save(tab)}><Save01 />Sačuvaj promjene</button></div>
      )}
    </div>
  );
}
