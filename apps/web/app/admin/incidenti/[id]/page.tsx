'use client';
// F3-05: obrada incidenta — procjena, povreda ličnih podataka (čl. 35/36 ZZLP BiH), vremenska linija i nacrt obavještenja Agenciji.
import { use, useEffect, useState } from 'react';
import { adminFetch, useCan } from '@/lib/adminApi';
import { dateTime } from '@/lib/format';
import { STATUS_TONE, SEVERITY_TONE, deadlineText, short, type Deadline, type Labels } from '@/lib/incidents';
import { Badge, Card, CardHeader, Field, PageTitle, btnPrimary, btnSecondary, checkbox, input, useToast } from '@/components/admin/ui';
import { Copy01, Save01, Send01 } from '@untitledui/icons';

type Ev = { at: string; by: string; text: string };
type I = {
  id: string; number: string; source: 'PRIJAVA' | 'INTERNO'; title: string; description: string; category: string; severity: string | null; status: string; affectedUrl: string;
  reporterName: string | null; reporterEmail: string | null; assigneeId: string | null; detectedAt: string; personalData: boolean; affectedSubjects: number | null; affectedRecords: number | null;
  consequences: string; measures: string; agencyNotifiedAt: string | null; agencyNotRequired: string | null; subjectsNotifiedAt: string | null; lessons: string; timeline: Ev[];
  createdAt: string; closedAt: string | null; deadline: Deadline; notice: string | null; admins: { id: string; name: string }[]; labels: Labels;
};
const EDIT = ['title', 'description', 'category', 'severity', 'status', 'affectedUrl', 'assigneeId', 'detectedAt', 'personalData', 'affectedSubjects', 'affectedRecords', 'consequences', 'measures', 'agencyNotifiedAt', 'agencyNotRequired', 'subjectsNotifiedAt', 'lessons'] as const;
const local = (d: string | null) => { if (!d) return ''; const x = new Date(d); return new Date(x.getTime() - x.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
const iso = (v: string) => (v ? new Date(v).toISOString() : null);

export default function IncidentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const toast = useToast();
  const canWrite = useCan('zastita', 'write');
  const [x, setX] = useState<I | null>(null);
  const [saved, setSaved] = useState<I | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const load = (r: I) => { setX(r); setSaved(r); };
  useEffect(() => { adminFetch<I>(`/admin/incidents/${id}`).then(load).catch((e) => toast.err(e.message)); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!x || !saved) return <div className="h-64 animate-pulse rounded-cm-c bg-cm-hover">{toast.node}</div>;
  const set = <K extends keyof I>(k: K, v: I[K]) => setX({ ...x, [k]: v });
  const ro = !canWrite;
  const changed = Object.fromEntries(EDIT.filter((k) => JSON.stringify(x[k]) !== JSON.stringify(saved[k])).map((k) => [k, x[k]]));

  async function save(e?: React.FormEvent) {
    e?.preventDefault();
    if (!Object.keys(changed).length) return;
    setBusy(true);
    try { load(await adminFetch<I>(`/admin/incidents/${id}`, { method: 'PATCH', body: JSON.stringify(changed) })); toast.ok('Spremljeno'); }
    catch (err: any) { toast.err(err.message); } finally { setBusy(false); }
  }
  async function addNote() {
    try { const r = await adminFetch<{ timeline: Ev[] }>(`/admin/incidents/${id}/notes`, { method: 'POST', body: JSON.stringify({ text: note }) }); setX({ ...x!, timeline: r.timeline }); setSaved({ ...saved!, timeline: r.timeline }); setNote(''); }
    catch (err: any) { toast.err(err.message); }
  }
  const L = x.labels;
  return (
    <form onSubmit={save}>
      <PageTitle kicker={`${x.source === 'PRIJAVA' ? 'Prijava s portala' : 'Interni incident'} · upisano ${dateTime(x.createdAt)}`} crumbs={['Sigurnosni incidenti', x.number]} title={`${x.number} · ${x.title}`}
        badge={<Badge tone={STATUS_TONE[x.status]} dot>{L.status[x.status]}</Badge>}>
        {canWrite && <button className={btnPrimary} disabled={busy || !Object.keys(changed).length}><Save01 />Spremi</button>}
      </PageTitle>

      {saved.deadline && (
        <div role="alert" className={`mb-6 rounded-cm-c border p-4 text-[14px] leading-5 ${saved.deadline.overdue ? 'border-cm-er-ob bg-cm-er-bg text-cm-er' : 'border-cm-up-ob bg-cm-up-bg text-cm-up'}`}>
          <p className="font-semibold">{deadlineText(saved.deadline)} (rok {dateTime(saved.deadline.due)})</p>
          <p className="mt-1">Povreda ličnih podataka prijavljuje se Agenciji za zaštitu ličnih podataka u BiH najkasnije 72 sata od saznanja (čl. 35 Zakona o zaštiti ličnih podataka). Ako povreda vjerovatno ne ugrožava prava osoba, upišite razlog u „Agencija se ne obavještava“.</p>
        </div>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          <Card>
            <CardHeader title="Opis i procjena" />
            <div className="space-y-5 p-4 md:p-6">
              <Field label="Naslov" required><input className={input} value={x.title} disabled={ro} onChange={(e) => set('title', e.target.value)} /></Field>
              <Field label="Opis" hint="Šta se dogodilo, koji dio sistema, kako je otkriveno."><textarea className={input} rows={6} value={x.description} disabled={ro} onChange={(e) => set('description', e.target.value)} /></Field>
              <div className="grid gap-5 md:grid-cols-3">
                <Field label="Kategorija"><select className={input} value={x.category} disabled={ro} onChange={(e) => set('category', e.target.value)}>{Object.entries(L.categories).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
                <Field label="Težina"><select className={input} value={x.severity ?? ''} disabled={ro} onChange={(e) => set('severity', e.target.value || null)}><option value="">Nije procijenjena</option>{Object.entries(L.severity).map(([k, v]) => <option key={k} value={k}>{short(v)}</option>)}</select></Field>
                <Field label="Status"><select className={input} value={x.status} disabled={ro} onChange={(e) => set('status', e.target.value)}>{Object.entries(L.status).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
              </div>
              {x.severity && <p className="-mt-2 text-[12px] leading-[18px] text-cm-t3">{L.severity[x.severity]}</p>}
              <div className="grid gap-5 md:grid-cols-2">
                <Field label="Adresa (stranica ili API ruta)"><input className={input} value={x.affectedUrl} disabled={ro} onChange={(e) => set('affectedUrl', e.target.value)} /></Field>
                <Field label="Zadužen"><select className={input} value={x.assigneeId ?? ''} disabled={ro} onChange={(e) => set('assigneeId', e.target.value || null)}><option value="">Niko</option>{x.admins.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></Field>
              </div>
              <Field label="Vrijeme saznanja" hint="Od ovog trenutka teče rok od 72 sata kod povrede ličnih podataka."><input type="datetime-local" className={input} value={local(x.detectedAt)} disabled={ro} onChange={(e) => set('detectedAt', iso(e.target.value) ?? x.detectedAt)} /></Field>
            </div>
          </Card>

          <Card>
            <CardHeader title="Povreda ličnih podataka" description="Čl. 35 i 36 Zakona o zaštiti ličnih podataka BiH („Službeni glasnik BiH“ 12/25). Svaka povreda se evidentira, i kad se Agencija ne obavještava." />
            <div className="space-y-5 p-4 md:p-6">
              <label className="flex items-start gap-2.5 text-[14px] leading-5 text-cm-t1"><input type="checkbox" className={`${checkbox} mt-0.5`} checked={x.personalData} disabled={ro} onChange={(e) => set('personalData', e.target.checked)} />Incident je doveo ili je mogao dovesti do uništenja, gubitka, izmjene ili otkrivanja ličnih podataka</label>
              {x.personalData && (<>
                <div className="grid gap-5 md:grid-cols-2">
                  <Field label="Približan broj pogođenih osoba"><input type="number" min={0} className={input} value={x.affectedSubjects ?? ''} disabled={ro} onChange={(e) => set('affectedSubjects', e.target.value === '' ? null : Number(e.target.value))} /></Field>
                  <Field label="Približan broj zapisa"><input type="number" min={0} className={input} value={x.affectedRecords ?? ''} disabled={ro} onChange={(e) => set('affectedRecords', e.target.value === '' ? null : Number(e.target.value))} /></Field>
                </div>
                <Field label="Vjerovatne posljedice za osobe"><textarea className={input} rows={3} value={x.consequences} disabled={ro} onChange={(e) => set('consequences', e.target.value)} /></Field>
                <Field label="Poduzete i predložene mjere"><textarea className={input} rows={3} value={x.measures} disabled={ro} onChange={(e) => set('measures', e.target.value)} /></Field>
                <div className="grid gap-5 md:grid-cols-2">
                  <Field label="Agencija obaviještena"><input type="datetime-local" className={input} value={local(x.agencyNotifiedAt)} disabled={ro} onChange={(e) => set('agencyNotifiedAt', iso(e.target.value))} /></Field>
                  <Field label="Osobe obaviještene (čl. 36)" hint="Kad je vjerovatan visok rizik za njihova prava."><input type="datetime-local" className={input} value={local(x.subjectsNotifiedAt)} disabled={ro} onChange={(e) => set('subjectsNotifiedAt', iso(e.target.value))} /></Field>
                </div>
                <Field label="Agencija se ne obavještava" hint="Samo ako povreda vjerovatno ne ugrožava prava i slobode osoba; upišite zašto (npr. podaci šifrirani, ključ nije izložen)."><textarea className={input} rows={2} value={x.agencyNotRequired ?? ''} disabled={ro} onChange={(e) => set('agencyNotRequired', e.target.value || null)} /></Field>
              </>)}
            </div>
          </Card>

          {saved.notice && (
            <Card>
              <CardHeader title="Nacrt obavještenja Agenciji" description="Popunjava se iz sačuvane evidencije; ono što nedostaje stoji u [zagradama]. Šalje se službenim putem Ministarstva." actions={<button type="button" className={btnSecondary} onClick={() => navigator.clipboard.writeText(saved.notice!).then(() => toast.ok('Kopirano'))}><Copy01 />Kopiraj</button>} />
              <pre className="m-4 whitespace-pre-wrap rounded-cm-k border border-cm-ob bg-cm-pov2 p-4 font-sans text-[14px] leading-6 text-cm-t1 md:m-6">{saved.notice}</pre>
            </Card>
          )}

          <Card>
            <CardHeader title="Zaključak" />
            <div className="p-4 md:p-6"><Field label="Uzrok i naučene lekcije" hint="Popunjava se pri zatvaranju: uzrok, šta je promijenjeno da se ne ponovi."><textarea className={input} rows={4} value={x.lessons} disabled={ro} onChange={(e) => set('lessons', e.target.value)} /></Field></div>
          </Card>
        </div>

        <div className="space-y-6 xl:col-span-4">
          {x.source === 'PRIJAVA' && (
            <Card>
              <CardHeader title="Prijavilac" />
              <div className="space-y-1 p-4 text-[14px] leading-5 text-cm-t2 md:p-6">
                <p>{x.reporterName || 'Ime nije navedeno'}</p>
                {x.reporterEmail ? <a href={`mailto:${x.reporterEmail}?subject=${encodeURIComponent(`Prijava ${x.number}`)}`} className="text-cm-tb hover:underline">{x.reporterEmail}</a> : <p>Bez e-maila</p>}
                <p className="pt-2 text-[12px] text-cm-t3">Kontakt se briše 12 mjeseci nakon zatvaranja prijave.</p>
              </div>
            </Card>
          )}
          <Card>
            <CardHeader title="Vremenska linija" description="Promjene statusa i bilješke; ne brišu se." />
            {canWrite && (
              <div className="flex flex-col gap-2 border-b border-cm-ob p-4 md:px-6">
                <textarea aria-label="Nova bilješka" className={input} rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Šta je urađeno, ko je obaviješten, šta je utvrđeno" />
                <div><button type="button" className={btnSecondary} disabled={note.trim().length < 3} onClick={addNote}><Send01 />Dodaj bilješku</button></div>
              </div>
            )}
            <ol className="flex flex-col gap-4 p-4 md:p-6">
              {[...x.timeline].reverse().map((e, i) => (
                <li key={i} className="border-l-2 border-cm-ob pl-3">
                  <p className="whitespace-pre-line text-[14px] leading-5 text-cm-t1">{e.text}</p>
                  <p className="mt-0.5 text-[12px] leading-[18px] text-cm-t3">{dateTime(e.at)} · {e.by}</p>
                </li>
              ))}
            </ol>
          </Card>
          {saved.severity && <p className="px-1 text-[12px] text-cm-t3">Težina: <Badge tone={SEVERITY_TONE[saved.severity]}>{short(L.severity[saved.severity])}</Badge></p>}
        </div>
      </div>
      {toast.node}
    </form>
  );
}
