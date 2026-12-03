'use client';
// F4-01: tok kategorizacije na spisu predmeta – komisijski pregled, rješenje i upis u registar smještajnih objekata.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Building07, CalendarPlus01, CheckCircle, Star01, XClose } from '@untitledui/icons';
import { adminFetch } from '@/lib/adminApi';
import { dateTime, dateShort } from '@/lib/format';
import { Badge, Card, CardHeader, Field, btnPrimary, btnSecondary, input } from '@/components/admin/ui';

type Inspection = { id: string; scheduledAt: string; location: string; members: string[]; status: 'PLANIRAN' | 'OBAVLJEN' | 'OTKAZAN'; recommended: string | null; findings: string };
type Entry = { id: string; status: string; data: Record<string, any> };
type State = { inspections: Inspection[]; entry: Entry | null; candidates: Entry[]; registry: { id: string; name: string } | null; done: boolean };

const INS: Record<Inspection['status'], { label: string; tone: 'blue' | 'success' | 'gray' }> = {
  PLANIRAN: { label: 'Zakazan', tone: 'blue' }, OBAVLJEN: { label: 'Obavljen', tone: 'success' }, OTKAZAN: { label: 'Otkazan', tone: 'gray' },
};
const REC: Record<string, string> = { '1': '1 zvjezdica', '2': '2 zvjezdice', '3': '3 zvjezdice', '4': '4 zvjezdice', '5': '5 zvjezdica', NE_ISPUNJAVA: 'Ne ispunjava uslove' };
const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Sarajevo' });

export default function CategorizationPanel({ caseId, data, open, editable, onChange, toast }: {
  caseId: string; data: Record<string, any>; open: boolean; editable: boolean; onChange: () => void;
  toast: { ok: (m: string) => void; err: (m: string) => void };
}) {
  const base = `/admin/cases/${caseId}/categorization`;
  const [s, setS] = useState<State | null>(null);
  const [busy, setBusy] = useState(false);
  const [plan, setPlan] = useState(false);
  const [form, setForm] = useState({ scheduledAt: '', location: [data.adresa, data.opcina].filter(Boolean).join(', '), members: '' });
  const [rec, setRec] = useState<{ id: string; status: 'OBAVLJEN' | 'OTKAZAN'; recommended: string; findings: string } | null>(null);
  const [dec, setDec] = useState({ kategorija: '', rjesenje: '', datumRjesenja: today(), vrijediDo: '', entryId: '' });

  useEffect(() => { adminFetch<State>(base).then(setS).catch((e) => toast.err(e.message)); }, [base]); // eslint-disable-line react-hooks/exhaustive-deps

  async function post(path: string, body: any, ok: string) {
    setBusy(true);
    try { setS(await adminFetch<State>(`${base}${path}`, { method: 'POST', body: JSON.stringify(body) })); toast.ok(ok); onChange(); return true; }
    catch (e: any) { toast.err(e.message); return false; } finally { setBusy(false); }
  }

  if (!s) return <div className="h-40 animate-pulse rounded-[12px] bg-[#f5f5f5]" />;
  const planned = s.inspections.find((i) => i.status === 'PLANIRAN');
  const lastRec = [...s.inspections].reverse().find((i) => i.status === 'OBAVLJEN')?.recommended;
  const can = editable && open;
  const suggested = lastRec && lastRec !== 'NE_ISPUNJAVA' ? lastRec : '';

  return (
    <Card>
      <CardHeader title="Kategorizacija" description="Komisijski pregled, rješenje i upis u javni registar smještajnih objekata." />
      <div className="space-y-6 px-6 pb-6">
        <section>
          <h3 className="text-[14px] font-semibold text-[#171717]">Komisijski pregled</h3>
          {s.inspections.length === 0 && <p className="mt-1 text-[14px] text-[#737373]">Pregled još nije zakazan.</p>}
          <ul className="mt-3 space-y-3">
            {s.inspections.map((i) => (
              <li key={i.id} className="rounded-[8px] p-4 ring-1 ring-inset ring-[#e5e5e5]">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[14px] font-medium text-[#171717]">{dateTime(i.scheduledAt)}</p>
                  <Badge tone={INS[i.status].tone} dot>{INS[i.status].label}</Badge>
                  {i.recommended && <Badge tone={i.recommended === 'NE_ISPUNJAVA' ? 'error' : 'brand'}>Preporuka: {REC[i.recommended]}</Badge>}
                </div>
                <p className="mt-1 text-[14px] text-[#404040]">{i.location}</p>
                <p className="mt-1 text-[12px] text-[#737373]">Komisija: {i.members.join(', ')}</p>
                {i.findings && <p className="mt-2 whitespace-pre-wrap text-[14px] text-[#404040]">{i.findings}</p>}
                {can && i.status === 'PLANIRAN' && !rec && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" className={btnSecondary} onClick={() => setRec({ id: i.id, status: 'OBAVLJEN', recommended: '', findings: '' })}><CheckCircle />Upiši nalaz</button>
                    <button type="button" className={btnSecondary} onClick={() => setRec({ id: i.id, status: 'OTKAZAN', recommended: '', findings: '' })}><XClose />Otkaži termin</button>
                  </div>
                )}
                {rec?.id === i.id && (
                  <form className="mt-3 space-y-3" onSubmit={async (e) => { e.preventDefault(); if (await post(`/inspections/${i.id}`, rec, rec.status === 'OBAVLJEN' ? 'Nalaz upisan' : 'Termin otkazan')) setRec(null); }}>
                    {rec.status === 'OBAVLJEN' && (
                      <Field label="Preporuka komisije" required>
                        <select className={input} value={rec.recommended} onChange={(e) => setRec({ ...rec, recommended: e.target.value })}>
                          <option value="">Odaberite</option>
                          {Object.entries(REC).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                        </select>
                      </Field>
                    )}
                    <Field label={rec.status === 'OBAVLJEN' ? 'Nalaz komisije' : 'Razlog otkazivanja'} required hint={rec.status === 'OBAVLJEN' ? 'Interno. Zapisnik priložite u spis kao prilog službenika.' : 'Interno. Podnosilac vidi samo da je termin otkazan.'}>
                      <textarea className={input} rows={4} value={rec.findings} onChange={(e) => setRec({ ...rec, findings: e.target.value })} />
                    </Field>
                    <div className="flex justify-end gap-2"><button type="button" className={btnSecondary} onClick={() => setRec(null)}>Odustani</button><button className={btnPrimary} disabled={busy}>Sačuvaj</button></div>
                  </form>
                )}
              </li>
            ))}
          </ul>
          {can && !planned && !s.entry && (plan ? (
            <form className="mt-3 space-y-3" onSubmit={async (e) => { e.preventDefault(); if (await post('/inspections', { ...form, scheduledAt: form.scheduledAt ? new Date(form.scheduledAt).toISOString() : '' }, 'Pregled zakazan; podnosilac je obaviješten')) setPlan(false); }}>
              <Field label="Datum i vrijeme" required><input type="datetime-local" className={input} value={form.scheduledAt} onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })} /></Field>
              <Field label="Mjesto" required><input className={input} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></Field>
              <Field label="Članovi komisije" required hint="Jedno ime po redu. Podnosilac ne vidi imena.">
                <textarea className={input} rows={3} value={form.members} onChange={(e) => setForm({ ...form, members: e.target.value })} />
              </Field>
              <p className="text-[12px] text-[#737373]">Podnosilac dobija termin e-mailom i vidi ga pri praćenju statusa.</p>
              <div className="flex justify-end gap-2"><button type="button" className={btnSecondary} onClick={() => setPlan(false)}>Odustani</button><button className={btnPrimary} disabled={busy}>Zakaži</button></div>
            </form>
          ) : <button type="button" className={`${btnSecondary} mt-3`} onClick={() => setPlan(true)}><CalendarPlus01 />{s.inspections.length ? 'Zakaži novi termin' : 'Zakaži pregled'}</button>)}
        </section>

        <section className="border-t border-[#e5e5e5] pt-5">
          <h3 className="text-[14px] font-semibold text-[#171717]">Rješenje i registar</h3>
          {s.entry ? (
            <div className="mt-3 rounded-[8px] bg-[#fafafa] p-4 ring-1 ring-inset ring-[#e5e5e5]">
              <p className="flex items-center gap-2 text-[14px] font-medium text-[#171717]"><Star01 size={16} className="text-[var(--br-600)]" />{REC[s.entry.data.kategorija] ?? s.entry.data.kategorija} · {s.entry.data.status}</p>
              <p className="mt-1 text-[14px] text-[#404040]">Rješenje {s.entry.data.rjesenje} od {dateShort(s.entry.data.datumRjesenja)}, vrijedi do {dateShort(s.entry.data.vrijediDo)}</p>
              {s.registry && <Link className="mt-2 inline-flex items-center gap-1.5 text-[14px] font-semibold text-[var(--br-700)] hover:underline" href={`/admin/registri/${s.registry.id}`}><Building07 size={16} />{s.registry.name}</Link>}
              {open && <p className="mt-3 text-[12px] text-[#737373]">Sljedeći korak: označite predmet kao riješen i pošaljite podnosiocu obavještenje o rješenju.</p>}
            </div>
          ) : !s.done ? (
            <p className="mt-1 text-[14px] text-[#737373]">Rješenje se donosi nakon obavljenog pregleda.</p>
          ) : can ? (
            <form className="mt-3 space-y-3" onSubmit={(e) => { e.preventDefault(); post('/decision', { ...dec, kategorija: dec.kategorija || suggested }, 'Kategorija upisana u registar'); }}>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Kategorija" required>
                  <select className={input} value={dec.kategorija || suggested} onChange={(e) => setDec({ ...dec, kategorija: e.target.value })}>
                    <option value="">Odaberite</option>
                    {['1', '2', '3', '4', '5'].map((k) => <option key={k} value={k}>{REC[k]}</option>)}
                  </select>
                </Field>
                <Field label="Broj rješenja" required><input className={input} value={dec.rjesenje} onChange={(e) => setDec({ ...dec, rjesenje: e.target.value })} /></Field>
                <Field label="Datum rješenja" required><input type="date" className={input} value={dec.datumRjesenja} onChange={(e) => setDec({ ...dec, datumRjesenja: e.target.value })} /></Field>
                <Field label="Vrijedi do" required hint="Prema propisu o kategorizaciji (provjeriti s Ministarstvom)."><input type="date" className={input} value={dec.vrijediDo} onChange={(e) => setDec({ ...dec, vrijediDo: e.target.value })} /></Field>
              </div>
              {s.candidates.length > 0 && (
                <Field label="Objekt u registru" hint="Isti naziv već postoji u registru. Za rekategorizaciju odaberite postojeći zapis.">
                  <select className={input} value={dec.entryId} onChange={(e) => setDec({ ...dec, entryId: e.target.value })}>
                    <option value="">Novi zapis</option>
                    {s.candidates.map((c) => <option key={c.id} value={c.id}>{c.data.naziv}, {c.data.adresa ?? c.data.opcina} ({REC[c.data.kategorija] ?? 'bez kategorije'}, {c.data.status})</option>)}
                  </select>
                </Field>
              )}
              {lastRec === 'NE_ISPUNJAVA' && <p className="text-[12px] text-[#b54708]">Komisija je preporučila da objekt ne ispunjava uslove. Ako se zahtjev odbija, umjesto rješenja odaberite „Odbij“ u obradi predmeta.</p>}
              <div className="flex justify-end"><button className={btnPrimary} disabled={busy}>Upiši u registar</button></div>
            </form>
          ) : <p className="mt-1 text-[14px] text-[#737373]">Pregled je obavljen; rješenje još nije upisano.</p>}
        </section>
      </div>
    </Card>
  );
}
