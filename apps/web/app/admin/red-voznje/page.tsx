'use client';
// Red vožnje (ADR 0038, pilot za Ministarstvo prometa i veza): linije, stanice s minutama od polaska i polasci po danima.
// Stanice i polasci se unose po redu, jedan po liniji, pa se tabela može zalijepiti iz Excela.
import { useEffect, useState } from 'react';
import { adminFetch, useCan } from '@/lib/adminApi';
import { Badge, Card, EmptyState, Field, PageTitle, btnPrimary, btnSecondary, input, td, th, tr, useToast } from '@/components/admin/ui';
import { Drawer } from '@/components/admin/settings/Row';
import { Bus, Edit05, LinkExternal01, Plus, Trash01 } from '@untitledui/icons';

type Stop = { name: string; min: number };
type Dep = { time: string; days: string };
type Line = { id: string; code: string; name: string; carrier: string; kind: string; stops: Stop[]; departures: Dep[]; validFrom: string | null; validTo: string | null; note: string; published: boolean; demo: boolean; updatedAt?: string };
type Form = { id?: string; code: string; name: string; carrier: string; kind: string; stops: string; departures: string; validFrom: string; validTo: string; note: string; published: boolean; demo: boolean };

const KIND: Record<string, string> = { gradski: 'Gradski', prigradski: 'Prigradski', medjugradski: 'Međugradski' };
const empty: Form = { code: '', name: '', carrier: '', kind: 'medjugradski', stops: '', departures: '', validFrom: '', validTo: '', note: '', published: false, demo: false };

/** „Mostar AS; 0“ ili „Mostar AS	0“ (iz Excela) po redu. */
function parseStops(t: string): Stop[] {
  return t.split('\n').map((r) => r.trim()).filter(Boolean).map((r) => {
    const m = r.match(/^(.*?)[;\t,]\s*(\d+)\s*(min)?$/i);
    return m ? { name: m[1].trim(), min: Number(m[2]) } : { name: r, min: NaN };
  });
}
/** „06:30 RSN“ po redu; više vremena u redu: „06:30, 07:15 R“. */
function parseDeps(t: string): Dep[] {
  return t.split('\n').map((r) => r.trim()).filter(Boolean).flatMap((r) => {
    const days = (r.match(/[RSN]+\s*$/i)?.[0] ?? '').toUpperCase().trim();
    return (r.match(/\b\d{1,2}:\d{2}\b/g) ?? []).map((x) => ({ time: x.padStart(5, '0'), days }));
  });
}

export default function TimetableAdmin() {
  const toast = useToast();
  const canWrite = useCan('registri', 'write');
  const canDelete = useCan('registri', 'delete');
  const [rows, setRows] = useState<Line[] | null>(null);
  const [f, setF] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false);
  const load = () => adminFetch<Line[]>('/admin/transport').then(setRows).catch((e) => toast.err(e.message));
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const open = (l?: Line) => setF(l ? {
    id: l.id, code: l.code, name: l.name, carrier: l.carrier, kind: l.kind, note: l.note, published: l.published, demo: l.demo,
    validFrom: l.validFrom ?? '', validTo: l.validTo ?? '',
    stops: l.stops.map((s) => `${s.name}; ${s.min}`).join('\n'),
    departures: l.departures.map((d) => `${d.time} ${d.days}`).join('\n'),
  } : { ...empty });
  const set = (k: keyof Form, v: any) => setF((x) => (x ? { ...x, [k]: v } : x));

  async function save() {
    if (!f) return;
    const stops = parseStops(f.stops);
    const bad = stops.find((s) => Number.isNaN(s.min));
    if (bad) return toast.err(`Stanica „${bad.name}“: dodajte minute od polaska, npr. „${bad.name}; 15“.`);
    const body = { ...f, stops, departures: parseDeps(f.departures), validFrom: f.validFrom || null, validTo: f.validTo || null };
    setBusy(true);
    try {
      await adminFetch(f.id ? `/admin/transport/${f.id}` : '/admin/transport', { method: f.id ? 'PATCH' : 'POST', body: JSON.stringify(body) });
      toast.ok(f.id ? 'Linija je spremljena' : 'Linija je kreirana');
      setF(null); load();
    } catch (e: any) { toast.err(e.message); } finally { setBusy(false); }
  }
  async function remove(l: Line) {
    if (!confirm(`Obrisati liniju ${l.code} ${l.name}? Ovo se ne može vratiti.`)) return;
    try { await adminFetch(`/admin/transport/${l.id}`, { method: 'DELETE' }); toast.ok('Linija je obrisana'); load(); } catch (e: any) { toast.err(e.message); }
  }

  const deps = f ? parseDeps(f.departures) : [];
  return (
    <div>
      <PageTitle kicker="Promet" title="Red vožnje">
        <a href="/red-voznje" target="_blank" rel="noopener" className={btnSecondary}><LinkExternal01 />Na portalu</a>
        {canWrite && <button type="button" className={btnPrimary} onClick={() => open()}><Plus />Nova linija</button>}
      </PageTitle>
      <p className="mb-6 max-w-[720px] text-[14px] leading-5 text-[#525252]">Linija ima stanice s minutama od polaska i polaske s prve stanice. Građani na portalu traže polaske od stanice do stanice za izabrani dan. Praznici se zasad računaju kao radni dan.</p>
      <Card>
        {!rows ? <div className="h-48 animate-pulse" /> : rows.length === 0 ? (
          <EmptyState icon={Bus} title="Još nema linija" action={canWrite ? <button type="button" className={btnPrimary} onClick={() => open()}><Plus />Nova linija</button> : undefined}>Dodajte prvu liniju sa stanicama i polascima.</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead><tr><th className={th}>Linija</th><th className={th}>Prijevoznik</th><th className={th}>Stanica</th><th className={th}>Polazaka</th><th className={th}>Važi</th><th className={th}>Stanje</th><th className={th}><span className="sr-only">Radnje</span></th></tr></thead>
              <tbody>
                {rows.map((l) => (
                  <tr key={l.id} className={tr}>
                    <td className={td}><span className="font-semibold text-[#171717]">{l.code}</span> {l.name}<span className="block text-[12px] text-[#737373]">{KIND[l.kind] ?? l.kind}</span></td>
                    <td className={td}>{l.carrier || '—'}</td>
                    <td className={td}>{l.stops.length}</td>
                    <td className={td}>{l.departures.length}</td>
                    <td className={td}>{l.validFrom || l.validTo ? `${l.validFrom ?? '…'} – ${l.validTo ?? '…'}` : 'stalno'}</td>
                    <td className={td}><span className="flex flex-wrap gap-1.5">{l.published ? <Badge tone="success" dot>Objavljena</Badge> : <Badge tone="gray">Nacrt</Badge>}{l.demo && <Badge tone="warning">DEMO</Badge>}</span></td>
                    <td className={`${td} text-right`}>
                      <span className="inline-flex gap-1">
                        {canWrite && <button type="button" className={btnSecondary} onClick={() => open(l)} aria-label={`Uredi ${l.code}`}><Edit05 /></button>}
                        {canDelete && <button type="button" className={btnSecondary} onClick={() => remove(l)} aria-label={`Obriši ${l.code}`}><Trash01 /></button>}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {f && (
        <Drawer title={f.id ? `Linija ${f.code}` : 'Nova linija'} sub="Stanice i polasci: jedan po redu." onClose={() => setF(null)}
          footer={<><button type="button" className={btnSecondary} onClick={() => setF(null)}>Odustani</button><button type="button" className={btnPrimary} disabled={busy} onClick={save}>{busy ? 'Spremanje…' : 'Spremi'}</button></>}>
          <div className="grid grid-cols-[120px_1fr] gap-4">
            <Field label="Broj" required><input className={input} value={f.code} onChange={(e) => set('code', e.target.value)} placeholder="12" /></Field>
            <Field label="Naziv" required><input className={input} value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="Mostar – Čapljina" /></Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Prijevoznik"><input className={input} value={f.carrier} onChange={(e) => set('carrier', e.target.value)} /></Field>
            <Field label="Vrsta"><select className={input} value={f.kind} onChange={(e) => set('kind', e.target.value)}>{Object.entries(KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          </div>
          <Field label="Stanice" hint="Naziv i minute od polaska, npr. „Buna; 15“. Prva stanica ima 0." required>
            <textarea className={`${input} font-mono`} rows={7} value={f.stops} onChange={(e) => set('stops', e.target.value)} placeholder={'Mostar AS; 0\nBuna; 15\nČapljina; 40'} />
          </Field>
          <Field label="Polasci s prve stanice" hint={`Vrijeme i dani: R radni dan, S subota, N nedjelja i praznik (npr. „06:30 RS“). ${deps.length} polazaka.`}>
            <textarea className={`${input} font-mono`} rows={6} value={f.departures} onChange={(e) => set('departures', e.target.value)} placeholder={'06:00 R\n07:30 RS\n10:15 RSN'} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Važi od"><input type="date" className={input} value={f.validFrom} onChange={(e) => set('validFrom', e.target.value)} /></Field>
            <Field label="Važi do"><input type="date" className={input} value={f.validTo} onChange={(e) => set('validTo', e.target.value)} /></Field>
          </div>
          <Field label="Napomena"><textarea className={input} rows={2} value={f.note} onChange={(e) => set('note', e.target.value)} /></Field>
          <label className="flex items-start gap-3 text-[14px] leading-5 text-[#404040]"><input type="checkbox" className="mt-0.5 size-4 accent-[var(--br-600)]" checked={f.published} onChange={(e) => set('published', e.target.checked)} /><span><span className="font-semibold">Objavljena na portalu</span></span></label>
          <label className="flex items-start gap-3 text-[14px] leading-5 text-[#404040]"><input type="checkbox" className="mt-0.5 size-4 accent-[var(--br-600)]" checked={f.demo} onChange={(e) => set('demo', e.target.checked)} /><span><span className="font-semibold">Demo podaci</span><br /><span className="text-[#525252]">Na portalu se označava kao DEMO.</span></span></label>
        </Drawer>
      )}
    </div>
  );
}
