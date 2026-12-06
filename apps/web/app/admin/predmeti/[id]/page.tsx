'use client';
// F2-05: spis predmeta – podaci iz obrasca, prilozi, historija, status, dodjela referentu.
import { useParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { adminFetch, getUser, inMySectors, useCan } from '@/lib/adminApi';
import { ACTION_LABEL, CASE_STATUS, NEXT, OPEN, daysLeft, type CaseStatus } from '@/lib/cases';
import { type RegField, show } from '@/lib/registry';
import { dateShort, dateTime, fileSize } from '@/lib/format';
import { Due } from '@/components/admin/CaseBits';
import CategorizationPanel from '@/components/admin/CategorizationPanel';
import { Badge, Field, FormField, Modal, PageTitle, Panel, btnPrimary, btnSecondary, iconBtn, input, useToast } from '@/components/admin/ui';
import CaseList from '@/components/admin/CaseList';
import { ArrowRight, Attachment01, Download01, Mail01, Phone01, Plus, Users01 } from '@untitledui/icons';

type Ev = { id: string; kind: string; fromStatus: CaseStatus | null; toStatus: CaseStatus | null; note: string; public: boolean; actorName: string; createdAt: string };
type CaseFull = {
  id: string; number: string; status: CaseStatus; sector: string | null; data: Record<string, any>; applicantName: string | null; applicantEmail: string | null; applicantPhone: string | null;
  anonymous: boolean; routedTo: string | null; identityMasked: boolean; hasEmail?: boolean; hasPhone?: boolean;
  assigneeId: string | null; receivedAt: string; dueAt: string; closedAt: string | null; isDemo: boolean;
  form: { slug: string; title: string; fields: RegField[]; slaDays: number; legalBasis: string } | null; events: Ev[];
  files: { id: string; fileName: string; mimeType: string; size: number; scanStatus: string; source: string; createdAt: string }[];
  assignee: { id: string; name: string } | null;
};
type Person = { id: string; name: string; role: string; sectors: string[] };

const KIND: Record<string, string> = { PRIJEM: 'Prijem', STATUS: 'Status', DODJELA: 'Dodjela', BILJESKA: 'Interna bilješka', PRILOG: 'Prilog službenika', DOPUNA_PODNOSIOCA: 'Dopuna podnosioca', IDENTITET: 'Otkriven identitet', PREGLED: 'Komisijski pregled', RJESENJE: 'Rješenje o kategoriji' };
const PLACEHOLDER: Partial<Record<CaseStatus, string>> = {
  DOPUNA: 'Šta podnosilac treba dostaviti i do kada (vidi se pri praćenju statusa).',
  RIJESEN: 'Ishod i naredni korak za podnosioca, npr. broj rješenja i gdje ga preuzeti.',
  ODBIJEN: 'Razlog odbijanja i pravna pouka.',
  PROSLIJEDJEN: 'Kome je prijava proslijeđena (naziv organa) i kako ga podnosilac može kontaktirati.',
  U_OBRADI: 'Neobavezno: poruka podnosiocu.',
};

export default function CasePage() {
  const { id } = useParams<{ id: string }>();
  const toast = useToast();
  const canWrite = useCan('predmeti', 'write');
  const [k, setK] = useState<CaseFull | null>(null);
  const [people, setPeople] = useState<Person[]>([]);
  const [action, setAction] = useState<CaseStatus | null>(null);
  const [message, setMessage] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [pick, setPick] = useState('');
  const [revealing, setRevealing] = useState(false);
  const [reason, setReason] = useState('');
  const [who, setWho] = useState<{ applicantName: string | null; applicantEmail: string | null; applicantPhone: string | null } | null>(null);
  async function reveal(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try { setWho(await adminFetch(`/admin/cases/${id}/reveal`, { method: 'POST', body: JSON.stringify({ reason }) })); setRevealing(false); toast.ok('Identitet otkriven; upisano u dnevnik'); adminFetch<CaseFull>(`/admin/cases/${id}`).then(setK); }
    catch (x: any) { toast.err(x.message); } finally { setBusy(false); }
  }
  const fileIn = useRef<HTMLInputElement>(null);

  useEffect(() => {
    adminFetch<CaseFull>(`/admin/cases/${id}`).then(setK).catch((e) => toast.err(e.message));
    adminFetch<Person[]>('/admin/cases-assignees').then(setPeople).catch(() => {});
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function call(path: string, body: any, ok: string) {
    setBusy(true);
    try { const r = await adminFetch<CaseFull>(`/admin/cases/${id}/${path}`, { method: 'POST', body: body instanceof FormData ? body : JSON.stringify(body) }); setK(r); toast.ok(ok); return true; } catch (e: any) { toast.err(e.message); return false; } finally { setBusy(false); }
  }

  if (!k) return <div className="h-64 animate-pulse rounded-[12px] bg-cm-hover" />;
  const editable = canWrite && inMySectors(getUser(), k.sector);
  const st = CASE_STATUS[k.status];
  const fields = k.form?.fields ?? [];
  const extra = Object.keys(k.data).filter((key) => !fields.some((f) => f.key === key));
  const eligible = people.filter((p) => p.role === 'ADMIN' || !p.sectors?.length || (k.sector && p.sectors.includes(k.sector)));

  const top: CaseStatus[] = NEXT[k.status].filter((x) => x === 'DOPUNA' || x === 'U_OBRADI').sort((a) => (a === 'DOPUNA' ? -1 : 1));
  const rest = NEXT[k.status].filter((x) => !top.includes(x));
  const label = (x: CaseStatus) => !OPEN.includes(k.status) ? 'Ponovo otvori' : x === 'DOPUNA' ? 'Traži dopunu' : x === 'U_OBRADI' && k.status === 'ZAPRIMLJEN' ? 'Počni obradu' : ACTION_LABEL[x];
  const d = daysLeft(k.dueAt);
  const due = k.closedAt ? `Zatvoren ${dateShort(k.closedAt)}` : k.status === 'DOPUNA' ? 'Rok miruje' : d < 0 ? `Rok: kasni ${-d} d.` : `Rok: još ${d} d. · ${dateShort(k.dueAt).slice(0, 7)}`;

  return (
    <div className="lg:grid lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-7">
      <CaseList current={k.id} />
      <div className="min-w-0">
      <PageTitle kicker={`${k.number} · zaprimljeno ${dateTime(k.receivedAt)} putem portala${k.routedTo ? ` · upućeno: ${k.routedTo}` : ''}`} title={k.form?.title ?? k.number} />

      <div className="mb-[var(--cm-razmak-sekcija)] flex flex-wrap items-center gap-3 rounded-cm-c border border-cm-ob bg-cm-pov px-4 py-3">
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-[14px] leading-5 text-cm-t2">
          <Badge tone={st.tone} dot>{st.label}</Badge>
          <Badge tone={k.closedAt ? 'gray' : d < 0 ? 'error' : 'warning'}>{due}</Badge>
          {k.anonymous && <Badge tone="gray">Anonimna</Badge>}{k.identityMasked && <Badge tone="blue">Zaštićen identitet</Badge>}{k.isDemo && <Badge tone="warning">Demo</Badge>}
          <span>Referent: {k.assignee?.name ?? 'nije dodijeljen'} · Prilozi: {k.files.length}</span>
        </span>
        {editable && <div className="btn-row flex gap-2.5">{top.map((x) => <button key={x} type="button" className={x === 'U_OBRADI' ? btnPrimary : btnSecondary} onClick={() => { if (x === 'U_OBRADI' && !k.assigneeId && OPEN.includes(k.status)) { setPick(''); setAssignOpen(true); return; } setAction(action === x ? null : x); setMessage(''); }}><Plus />{label(x)}</button>)}</div>}
      </div>

      <div className="grid items-start gap-[var(--cm-razmak-sekcija)] xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-[var(--cm-razmak-sekcija)]">
          <Panel title="Podaci iz zahtjeva">
            <dl className="overflow-hidden rounded-cm-k border border-cm-ob">
              {fields.map((f) => (
                <div key={f.key} className="grid gap-1 border-b border-cm-ob px-4 py-2.5 last:border-b-0 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-4">
                  <dt className="text-[14px] leading-5 text-cm-t2">{f.label}</dt>
                  <dd className="whitespace-pre-wrap break-words text-[14px] leading-5 font-semibold text-cm-t1">{show(f, k.data[f.key]) || '—'}</dd>
                </div>
              ))}
              {extra.map((key) => <div key={key} className="grid gap-1 border-b border-cm-ob px-4 py-2.5 last:border-b-0 sm:grid-cols-[2fr_3fr]"><dt className="text-[14px] text-cm-t3">{key} (uklonjeno polje)</dt><dd className="text-[14px]">{String(k.data[key])}</dd></div>)}
            </dl>
          </Panel>

          {k.form?.slug === 'zahtjev-za-kategorizaciju' && (
            <CategorizationPanel caseId={k.id} data={k.data} open={OPEN.includes(k.status)} editable={editable} toast={toast}
              onChange={() => adminFetch<CaseFull>(`/admin/cases/${id}`).then(setK).catch(() => {})} />
          )}

          <Panel title="Prilozi" actions={editable ? <button type="button" className="flex items-center gap-1 text-[14px] font-semibold text-cm-tb hover:underline" disabled={busy} onClick={() => fileIn.current?.click()}>Dodaj prilog<ArrowRight size={16} /></button> : undefined}>
            <input ref={fileIn} type="file" multiple accept=".pdf,image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => {
              const fl = [...(e.target.files ?? [])]; e.target.value = ''; if (!fl.length) return;
              const fd = new FormData(); fl.forEach((x) => fd.append('files', x)); call('files', fd, 'Prilog dodan u spis');
            }} />
            {k.files.length === 0 ? <p className="text-[14px] text-cm-t3">Nema priloga.</p> : k.files.map((f) => (
              <div key={f.id} className="flex items-center gap-3 rounded-cm-k border border-cm-ob p-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-[8px] bg-cm-er-bg text-[11px] font-bold text-cm-er">{(f.fileName.split('.').pop() ?? '').toUpperCase().slice(0, 4)}</span>
                <span className="min-w-0 flex-1"><a className="block truncate text-[14px] leading-5 font-semibold text-cm-t1 hover:underline" href={`/api/admin/cases/${k.id}/files/${f.id}`} target="_blank" rel="noopener">{f.fileName}</a>
                  <span className="text-[12px] leading-[18px] text-cm-t3">{f.source === 'PODNOSILAC' ? 'Podnosilac' : 'Službenik'} · {fileSize(f.size)} · {dateTime(f.createdAt)}</span></span>
                {f.scanStatus === 'NIJE_SKENIRANO' && <Badge tone="warning" dot>Nije skenirano</Badge>}
                <a className={iconBtn} href={`/api/admin/cases/${k.id}/files/${f.id}`} aria-label={`Preuzmi ${f.fileName}`}><Download01 /></a>
              </div>
            ))}
          </Panel>
        </div>

        <div className="flex flex-col gap-[var(--cm-razmak-sekcija)]">
          <Panel title={OPEN.includes(k.status) ? 'Sljedeći korak' : 'Predmet je zatvoren'}>
            <FormField label="Referent">
              <select className={input} value={k.assigneeId ?? ''} disabled={!editable || busy} onChange={(e) => call('assign', { assigneeId: e.target.value || null }, e.target.value ? 'Predmet dodijeljen' : 'Dodjela uklonjena')}>
                <option value="">Nije dodijeljen</option>
                {eligible.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </FormField>
            {editable && rest.length > 0 && (
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                {rest.map((x) => <button key={x} type="button" className={`flex items-center gap-1 text-[12px] leading-[18px] font-semibold ${action === x ? 'text-cm-t1 underline' : 'text-cm-tb hover:underline'}`} onClick={() => { setAction(action === x ? null : x); setMessage(''); }}><Plus size={14} />{label(x)}</button>)}
              </div>
            )}
            {action && (
              <form className="space-y-3 border-t border-cm-ob pt-3" onSubmit={async (ev) => { ev.preventDefault(); if (await call('status', { status: action, message }, `Status: ${CASE_STATUS[action].label}`)) setAction(null); }}>
                <FormField label={`${label(action)}: ${action === 'U_OBRADI' && OPEN.includes(k.status) ? 'poruka podnosiocu' : !OPEN.includes(k.status) ? 'razlog ponovnog otvaranja' : 'obavještenje podnosiocu'}`} required={action !== 'U_OBRADI' || !OPEN.includes(k.status)} hint={action === 'DOPUNA' ? 'Dok se čeka dopuna, rok miruje.' : undefined}>
                  <textarea className={input} rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={PLACEHOLDER[action]} />
                </FormField>
                <div className="flex justify-end gap-2"><button type="button" className={btnSecondary} onClick={() => setAction(null)}>Odustani</button><button className={btnPrimary} disabled={busy}>Potvrdi</button></div>
              </form>
            )}
            {!editable && canWrite && <p className="text-[14px] text-cm-t2">Predmet pripada sektoru „{k.sector}“. Obrađuju ga referenti tog sektora.</p>}
          </Panel>

          <Panel title="Historija" sub="Koraci „Javno“ vidi podnosilac pri praćenju statusa.">
            <ol className="flex max-h-[420px] flex-col gap-3.5 overflow-y-auto">
              {[...k.events].reverse().map((e) => (
                <li key={e.id} className="relative pl-5">
                  <span className={`absolute left-0 top-1.5 size-2.5 rounded-full ${e.public ? 'bg-cm-ok' : 'bg-cm-i2'}`} />
                  <p className="flex flex-wrap items-center gap-2 text-[14px] leading-5 font-semibold text-cm-t1">
                    {e.toStatus ? `${e.fromStatus ? `${CASE_STATUS[e.fromStatus].label} → ` : ''}${CASE_STATUS[e.toStatus].label}` : KIND[e.kind] ?? e.kind}
                    {e.public ? <Badge tone="success">Javno</Badge> : <Badge tone="gray">Interno</Badge>}
                  </p>
                  {e.note && <p className="mt-0.5 whitespace-pre-wrap text-[14px] leading-5 text-cm-t2">{e.note}</p>}
                  <p className="mt-0.5 text-[12px] leading-[18px] text-cm-t3">{e.actorName} · {dateTime(e.createdAt)}</p>
                </li>
              ))}
            </ol>
            {editable && (
              <form onSubmit={async (ev) => { ev.preventDefault(); if (await call('note', { note }, 'Bilješka dodana')) setNote(''); }}>
                <FormField label="Interna bilješka" hint="Vidljivo samo zaposlenima. Enter sprema.">
                  <input id="note" className={input} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Upišite bilješku…" />
                </FormField>
              </form>
            )}
          </Panel>

          <Panel title="Podnosilac">
            <div className="space-y-2 text-[14px] text-cm-t2">
              {k.anonymous ? (
                <p>Anonimna prijava: ime i kontakt nisu sačuvani. Podnosilac prati predmet brojem i kodom i tamo vidi javne poruke.</p>
              ) : k.identityMasked && !who ? (
                <>
                  <p>Identitet podnosioca je zaštićen. Otkriva se samo kad je nužno za postupak; razlog se upisuje u historiju predmeta i dnevnik.</p>
                  <p className="text-cm-t3">Kontakt: {[k.hasEmail && 'e-mail', k.hasPhone && 'telefon'].filter(Boolean).join(' i ') || 'nema'} · obavještenja o statusu idu automatski</p>
                  {editable && !revealing && <button type="button" className={btnSecondary} onClick={() => setRevealing(true)}>Prikaži identitet</button>}
                  {revealing && (
                    <form onSubmit={reveal} className="space-y-3 pt-1">
                      <Field label="Razlog otkrivanja" required><textarea className={input} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="npr. potrebna izjava podnosioca kao svjedoka u prekršajnom postupku" /></Field>
                      <div className="flex justify-end gap-2"><button type="button" className={btnSecondary} onClick={() => setRevealing(false)}>Odustani</button><button className={btnPrimary} disabled={busy || reason.trim().length < 10}>Otkrij i upiši</button></div>
                    </form>
                  )}
                </>
              ) : (
                <>
                  {(() => { const p = who ?? k; return (<>
                    <p className="font-medium text-cm-t1">{p.applicantName}</p>
                    {p.applicantEmail && <p className="flex items-center gap-2"><Mail01 size={16} className="text-cm-i2" /><a className="hover:underline" href={`mailto:${p.applicantEmail}?subject=${encodeURIComponent(`Predmet ${k.number}`)}`}>{p.applicantEmail}</a></p>}
                    {p.applicantPhone && <p className="flex items-center gap-2"><Phone01 size={16} className="text-cm-i2" /><a className="hover:underline" href={`tel:${p.applicantPhone.replace(/\s/g, '')}`}>{p.applicantPhone}</a></p>}
                  </>); })()}
                  {who && <p className="text-[12px] text-cm-up">Otkriveno uz razlog; ne dijelite podatke izvan postupka.</p>}
                </>
              )}
              <p className="flex items-center gap-2 text-cm-t3"><Attachment01 size={16} className="text-cm-i2" />{k.files.filter((f) => f.source === 'PODNOSILAC').length} priloga podnosioca</p>
            </div>
          </Panel>
          {k.form?.legalBasis && <p className="px-1 text-[12px] leading-[18px] text-cm-t3">Pravni osnov: {k.form.legalBasis}</p>}
        </div>
      </div>
      </div>
      <Modal open={assignOpen} onClose={() => setAssignOpen(false)} icon={Users01} title="Dodijeli referenta" sub={`${k.number} · ${k.form?.title ?? 'predmet'}`}
        actions={<><button type="button" className={btnSecondary} onClick={() => setAssignOpen(false)}>Odustani</button><button type="button" className={btnPrimary} disabled={!pick || busy} onClick={async () => { if (await call('assign', { assigneeId: pick }, 'Predmet dodijeljen')) { setAssignOpen(false); setAction('U_OBRADI'); setMessage(''); } }}><Plus />Dodijeli</button></>}>
        <FormField label="Referent"><select className={input} value={pick} onChange={(e) => setPick(e.target.value)}><option value="">Odaberite referenta</option>{eligible.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></FormField>
      </Modal>
      {toast.node}
    </div>
  );
}
