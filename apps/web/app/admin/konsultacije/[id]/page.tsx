'use client';
// F4-07: uređivanje konsultacija, odgovori na primjedbe i objava izvještaja.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { use, useEffect, useState } from 'react';
import { adminFetch, useCan, useSectors } from '@/lib/adminApi';
import { dateTime } from '@/lib/format';
import { COMMENT_STATUS, KINDS, PHASE, type Phase } from '@/lib/consultations';
import { Badge, Card, CardHeader, Field, PageTitle, btnPrimary, btnSecondary, iconBtn, input, useToast } from '@/components/admin/ui';
import { EyeOff, LinkExternal01, Mail01, Plus, Save01, Send01, Trash01 } from '@untitledui/icons';

type Comment = { id: string; name: string | null; organization: string; email: string | null; publishName: boolean; section: string; text: string; status: string; response: string; hidden: boolean; hiddenReason: string; respondedAt: string | null; createdAt: string };
type C = {
  id: string; slug: string; title: string; kind: string; summary: string; body: string; sector: string | null; permitId: string | null; documents: { label: string; url: string }[];
  opensAt: string; closesAt: string; published: boolean; reportSummary: string; reportPublishedAt: string | null; phase: Phase; comments: Comment[];
};
const local = (d: string) => { const x = new Date(d); return new Date(x.getTime() - x.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };

function CommentRow({ m, locked, onSave }: { m: Comment; locked: boolean; onSave: (p: Partial<Comment>) => Promise<boolean> }) {
  const [status, setStatus] = useState(m.status);
  const [response, setResponse] = useState(m.response);
  const [hiding, setHiding] = useState(false);
  const [reason, setReason] = useState('');
  const dirty = status !== m.status || response !== m.response;
  return (
    <li className={`p-4 md:px-6 ${m.hidden ? 'bg-[#fafafa]' : ''}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[14px] font-medium text-[#171717]">{m.name}{m.organization && <span className="text-[#525252]">, {m.organization}</span>}{m.section && <span className="font-normal text-[#737373]"> · {m.section}</span>}</p>
        <span className="flex flex-wrap items-center gap-1.5">{m.publishName ? <Badge tone="gray">Ime se objavljuje</Badge> : <Badge tone="gray">Ime skriveno</Badge>}{m.email && <Badge tone="blue"><Mail01 size={12} className="mr-0.5" />e-mail</Badge>}{m.hidden && <Badge tone="error">Skriveno: {m.hiddenReason}</Badge>}</span>
      </div>
      <p className="mt-2 whitespace-pre-line text-[14px] text-[#404040]">{m.text}</p>
      <p className="mt-1 text-[12px] text-[#737373]">{dateTime(m.createdAt)}</p>
      {!m.hidden && (
        <div className="mt-3 grid gap-3 md:grid-cols-[220px_minmax(0,1fr)]">
          <select aria-label="Status primjedbe" className={input} value={status} disabled={locked} onChange={(e) => setStatus(e.target.value)}>{Object.entries(COMMENT_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
          <textarea aria-label="Odgovor Ministarstva" className={input} rows={2} value={response} disabled={locked} onChange={(e) => setResponse(e.target.value)} placeholder="Odgovor i obrazloženje (objavljuje se u izvještaju)" />
        </div>
      )}
      {!locked && (
        <div className="mt-3 flex flex-wrap justify-end gap-2">
          {!m.hidden && !hiding && <button type="button" className={btnSecondary} onClick={() => setHiding(true)}><EyeOff />Sakrij</button>}
          {m.hidden && <button type="button" className={btnSecondary} onClick={() => onSave({ hidden: false })}>Vrati u izvještaj</button>}
          {!m.hidden && <button type="button" className={btnPrimary} disabled={!dirty} onClick={() => onSave({ status, response })}><Save01 />Sačuvaj odgovor</button>}
        </div>
      )}
      {hiding && (
        <div className="mt-3 flex flex-wrap gap-2">
          <input aria-label="Razlog skrivanja" className={`${input} flex-1`} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Razlog, npr. uvredljiv sadržaj, reklama, duplikat" />
          <button type="button" className={btnSecondary} onClick={() => setHiding(false)}>Odustani</button>
          <button type="button" className={btnPrimary} disabled={reason.trim().length < 5} onClick={async () => { if (await onSave({ hidden: true, hiddenReason: reason } as any)) setHiding(false); }}>Sakrij</button>
        </div>
      )}
    </li>
  );
}

export default function ConsultationEditor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const toast = useToast();
  const sectors = useSectors();
  const canWrite = useCan('objave', 'write');
  const canPublish = useCan('objave', 'publish');
  const canDelete = useCan('objave', 'delete');
  const [c, setC] = useState<C | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { adminFetch<C>(`/admin/consultations/${id}`).then(setC).catch((x) => toast.err(x.message)); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!c) return <div className="h-64 animate-pulse rounded-[12px] bg-[#f5f5f5]">{toast.node}</div>;
  const set = <K extends keyof C>(k: K, v: C[K]) => setC({ ...c, [k]: v });
  const ro = !canWrite;
  const locked = !!c.reportPublishedAt || ro;
  const visible = c.comments.filter((m) => !m.hidden);
  const unanswered = visible.filter((m) => m.status === 'PRIMLJENA').length;

  async function save(ev?: React.FormEvent) {
    ev?.preventDefault(); setBusy(true);
    try {
      const { title, kind, summary, body, sector, documents, opensAt, closesAt, published, reportSummary } = c!;
      setC(await adminFetch<C>(`/admin/consultations/${id}`, { method: 'PATCH', body: JSON.stringify({ title, kind, summary, body, sector, documents, published, reportSummary, ...(c!.reportPublishedAt ? {} : { opensAt, closesAt }) }) }));
      toast.ok('Spremljeno');
    } catch (x: any) { toast.err(x.message); } finally { setBusy(false); }
  }
  async function respond(mid: string, p: any) {
    try { setC(await adminFetch<C>(`/admin/consultations/${id}/comments/${mid}`, { method: 'PATCH', body: JSON.stringify(p) })); toast.ok('Sačuvano'); return true; } catch (x: any) { toast.err(x.message); return false; }
  }
  async function publishReport() {
    if (!confirm('Objaviti izvještaj? Nakon objave odgovori se više ne mijenjaju, a podnosioci s e-mailom dobijaju link.')) return;
    setBusy(true);
    try { await save(); setC(await adminFetch<C>(`/admin/consultations/${id}/report`, { method: 'POST' })); toast.ok('Izvještaj objavljen'); } catch (x: any) { toast.err(x.message); } finally { setBusy(false); }
  }
  async function remove() {
    if (!confirm(`Obrisati „${c!.title}“?`)) return;
    try { await adminFetch(`/admin/consultations/${id}`, { method: 'DELETE' }); router.push('/admin/konsultacije'); } catch (x: any) { toast.err(x.message); }
  }

  return (
    <form onSubmit={save}>
      <PageTitle kicker={KINDS[c.kind]} crumbs={['Javne konsultacije', c.title]} title={c.title} badge={<Badge tone={PHASE[c.phase].tone} dot>{c.published ? PHASE[c.phase].label : 'Skriveno'}</Badge>}>
        {c.published && <Link href={`/javne-konsultacije/${c.slug}`} target="_blank" className={btnSecondary}><LinkExternal01 />Na portalu</Link>}
        {canWrite && <button className={btnPrimary} disabled={busy}><Save01 />Spremi</button>}
      </PageTitle>
      <div className="grid items-start gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          <Card>
            <CardHeader title="Sadržaj" />
            <div className="space-y-5 p-4 md:p-6">
              <Field label="Naslov" required><input className={input} value={c.title} disabled={ro} onChange={(x) => set('title', x.target.value)} /></Field>
              <Field label="Kratki opis"><textarea className={input} rows={2} value={c.summary} disabled={ro} onChange={(x) => set('summary', x.target.value)} /></Field>
              <Field label="Tekst" hint="Šta je predmet konsultacija, šta se od javnosti traži i kako će se primjedbe koristiti."><textarea className={input} rows={8} value={c.body} disabled={ro} onChange={(x) => set('body', x.target.value)} /></Field>
              <Field label="Dokumenti" hint="Nacrt, obrazloženje, studija. Adresa počinje s / (dokument s portala) ili https://.">
                <div className="space-y-2">
                  {c.documents.map((d, i) => (
                    <div key={i} className="flex flex-wrap gap-2">
                      <input aria-label="Naziv dokumenta" className={`${input} !w-auto min-w-[160px] flex-1`} value={d.label} disabled={ro} onChange={(x) => set('documents', c.documents.map((y, k) => (k === i ? { ...y, label: x.target.value } : y)))} placeholder="Nacrt zakona (PDF)" />
                      <input aria-label="Adresa dokumenta" className={`${input} !w-auto min-w-[200px] flex-[1.4] font-mono text-[13px]`} value={d.url} disabled={ro} onChange={(x) => set('documents', c.documents.map((y, k) => (k === i ? { ...y, url: x.target.value } : y)))} placeholder="/api/documents/… ili https://" />
                      {!ro && <button type="button" className={iconBtn} aria-label="Ukloni dokument" onClick={() => set('documents', c.documents.filter((_, k) => k !== i))}><Trash01 /></button>}
                    </div>
                  ))}
                  {!ro && <button type="button" className="inline-flex items-center gap-1 text-[14px] font-semibold text-[var(--br-700)]" onClick={() => set('documents', [...c.documents, { label: '', url: '' }])}><Plus className="size-4" />Dodaj dokument</button>}
                </div>
              </Field>
            </div>
          </Card>

          <Card>
            <CardHeader title="Primjedbe" badge={<Badge tone="gray">{c.comments.length}</Badge>} description={c.phase === 'OTVORENA' ? 'Primjedbe stižu do isteka roka; odgovore možete pisati već sada.' : c.reportPublishedAt ? 'Izvještaj je objavljen; odgovori su zaključani.' : `${unanswered} vidljivih primjedbi još nema odgovor.`} />
            {c.comments.length === 0 ? <p className="px-6 pb-6 text-[14px] text-[#737373]">Još nema primjedbi.</p> : (
              <ol className="divide-y divide-[#e5e5e5]">{c.comments.map((m) => <CommentRow key={m.id + m.status + m.response + m.hidden} m={m} locked={locked} onSave={(p) => respond(m.id, p)} />)}</ol>
            )}
          </Card>

          <Card>
            <CardHeader title="Izvještaj" description="Sažetak: šta se u dokumentu mijenja nakon konsultacija. Objavljuje se uz sve odgovore." />
            <div className="space-y-4 p-4 md:p-6">
              <textarea aria-label="Sažetak izvještaja" className={input} rows={5} value={c.reportSummary} disabled={locked} onChange={(x) => set('reportSummary', x.target.value)} />
              {c.reportPublishedAt ? <p className="text-[14px] text-[#067647]">Objavljen {dateTime(c.reportPublishedAt)}.</p> : canPublish && (
                <div className="flex flex-wrap items-center justify-end gap-3">
                  {c.phase !== 'ZATVORENA' && <span className="text-[14px] text-[#737373]">Objava je moguća nakon isteka roka.</span>}
                  {c.phase === 'ZATVORENA' && unanswered > 0 && <span className="text-[14px] text-[#b54708]">Još {unanswered} primjedbi bez odgovora.</span>}
                  <button type="button" className={btnPrimary} disabled={busy || c.phase !== 'ZATVORENA' || unanswered > 0} onClick={publishReport}><Send01 />Objavi izvještaj</button>
                </div>
              )}
            </div>
          </Card>
        </div>

        <div className="space-y-6 xl:col-span-4">
          <Card>
            <CardHeader title="Osnovno" />
            <div className="space-y-5 p-4 md:p-6">
              <Field label="Vrsta"><select className={input} value={c.kind} disabled={ro} onChange={(x) => set('kind', x.target.value)}>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
              <Field label="Sektor"><select className={input} value={c.sector ?? ''} disabled={ro} onChange={(x) => set('sector', x.target.value || null)}><option value="">Više sektora</option>{sectors.map((s) => <option key={s.key} value={s.key}>{s.name}</option>)}</select></Field>
              <Field label="Početak"><input type="datetime-local" className={input} value={local(c.opensAt)} disabled={locked} onChange={(x) => set('opensAt', new Date(x.target.value).toISOString())} /></Field>
              <Field label="Rok za primjedbe" hint="Zakonski rok za vrstu dokumenta: provjeriti s Ministarstvom."><input type="datetime-local" className={input} value={local(c.closesAt)} disabled={locked} onChange={(x) => set('closesAt', new Date(x.target.value).toISOString())} /></Field>
            </div>
          </Card>
          <Card>
            <CardHeader title="Objava" />
            <div className="p-4 text-[14px] md:p-6">
              <label className="flex items-start gap-3"><input type="checkbox" className="mt-0.5 size-4 accent-[var(--br-600)]" checked={c.published} disabled={ro} onChange={(x) => set('published', x.target.checked)} /><span><span className="font-medium text-[#171717]">Prikaži na portalu</span><span className="block text-[#525252]">Na stranici Javne konsultacije. Primjedbe se primaju samo u periodu od početka do roka.</span></span></label>
            </div>
          </Card>
          {canDelete && c.comments.length === 0 && <button type="button" className={`${btnSecondary} w-full !text-[#b42318]`} onClick={remove}><Trash01 />Obriši</button>}
        </div>
      </div>
      {toast.node}
    </form>
  );
}
