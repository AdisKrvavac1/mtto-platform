'use client';
// Postavke → Obavijesti: primljene interne obavijesti (s oznakom pročitano) i slanje sektoru ili radnoj grupi,
// uz neobaveznu stavku u kalendaru i interni dokument vidljiv samo primaocima.
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { adminFetch } from '@/lib/adminApi';
import { dateTime } from '@/lib/format';
import { Badge, Card, EmptyState, Field, Tabs, btnPrimary, btnSecondary, input } from '@/components/admin/ui';
import { Calendar, File06, Inbox01, Send01 } from '@untitledui/icons';
import { Drawer, SectionHead } from './Row';

type N = { id: string; title: string; body: string; authorName?: string; sectors: string[]; groups: string[]; documentId: string | null; documentTitle?: string | null; eventId: string | null; createdAt: string; readAt?: string | null; recipients?: number; read?: number };
type Aud = { sectors: { key: string; name: string }[]; groups: { id: string; name: string; memberCount: number }[] };
type Toast = { ok: (m: string) => void; err: (m: string) => void };

function Compose({ aud, onClose, onSent, toast }: { aud: Aud; onClose: () => void; onSent: () => void; toast: Toast }) {
  const [f, setF] = useState({ title: '', body: '', sectors: [] as string[], groups: [] as string[], withEvent: false, date: '', start: '10:00', end: '11:00', location: '' });
  const [doc, setDoc] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const toggle = (k: 'sectors' | 'groups', v: string) => setF((x) => ({ ...x, [k]: x[k].includes(v) ? x[k].filter((y) => y !== v) : [...x[k], v] }));
  async function send() {
    if (f.title.trim().length < 3) { toast.err('Upišite naslov.'); return; }
    if (!f.sectors.length && !f.groups.length) { toast.err('Odaberite sektor ili radnu grupu.'); return; }
    setBusy(true);
    try {
      let documentId: string | undefined;
      if (doc) {
        const fd = new FormData(); fd.append('file', doc); fd.append('title', f.title); fd.append('docType', 'OSTALO'); fd.append('accessLevel', 'INTERNO'); fd.append('status', 'VAZECI');
        documentId = (await adminFetch<{ id: string }>('/admin/documents', { method: 'POST', body: fd })).id;
      }
      let event: any;
      if (f.withEvent && f.date) {
        const [y, m, d] = f.date.split('-').map(Number); const [h1, m1] = f.start.split(':').map(Number); const [h2, m2] = f.end.split(':').map(Number);
        event = { startsAt: new Date(y, m - 1, d, h1, m1).toISOString(), endsAt: new Date(y, m - 1, d, h2, m2).toISOString(), location: f.location, kind: 'SASTANAK' };
      }
      const r = await adminFetch<{ recipients: number; emailed: number }>('/admin/notices', { method: 'POST', body: JSON.stringify({ title: f.title, body: f.body, sectors: f.sectors, groups: f.groups, documentId, event }) });
      toast.ok(`Poslano: ${r.recipients} primalaca, ${r.emailed} e-mailom`); onSent(); onClose();
    } catch (x: any) { toast.err(x.message); } finally { setBusy(false); }
  }
  const chip = (on: boolean) => `rounded-full px-3 py-1.5 text-[14px] font-medium ring-1 ring-inset ${on ? 'bg-[var(--br-50)] text-[var(--br-700)] ring-[var(--br-300)]' : 'text-[#404040] ring-[#d4d4d4] hover:bg-[#fafafa]'}`;
  return (
    <Drawer title="Nova obavijest" sub="Ide e-mailom zaposlenima s adresom i u CMS zaposlenima s nalogom." onClose={onClose}
      footer={<><button type="button" className={btnSecondary} onClick={onClose}>Odustani</button><button type="button" className={btnPrimary} disabled={busy} onClick={send}><Send01 />{busy ? 'Slanje…' : 'Pošalji'}</button></>}>
      <Field label="Naslov" required><input className={input} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
      <Field label="Tekst"><textarea rows={6} className={input} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></Field>
      {aud.sectors.length > 0 && <Field label="Sektori"><div className="flex flex-wrap gap-2">{aud.sectors.map((s) => <button key={s.key} type="button" aria-pressed={f.sectors.includes(s.key)} className={chip(f.sectors.includes(s.key))} onClick={() => toggle('sectors', s.key)}>{s.name}</button>)}</div></Field>}
      {aud.groups.length > 0 && <Field label="Radne grupe"><div className="flex flex-wrap gap-2">{aud.groups.map((g) => <button key={g.id} type="button" aria-pressed={f.groups.includes(g.id)} className={chip(f.groups.includes(g.id))} onClick={() => toggle('groups', g.id)}>{g.name} ({g.memberCount})</button>)}</div></Field>}
      <div className="rounded-[12px] p-4 ring-1 ring-inset ring-[#e5e5e5]">
        <label className="flex items-center gap-3 text-[14px] font-medium text-[#404040]"><input type="checkbox" className="size-4 accent-[var(--br-600)]" checked={f.withEvent} onChange={(e) => setF({ ...f, withEvent: e.target.checked })} /><Calendar size={16} className="text-[#737373]" />Dodaj sastanak ili rok u kalendar primalaca</label>
        {f.withEvent && <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="col-span-2"><Field label="Datum"><input type="date" className={input} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field></div>
          <Field label="Od"><input type="time" className={input} value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} /></Field>
          <Field label="Do"><input type="time" className={input} value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} /></Field>
          <div className="col-span-2 sm:col-span-4"><Field label="Mjesto"><input className={input} value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} /></Field></div>
        </div>}
      </div>
      <div className="rounded-[12px] p-4 ring-1 ring-inset ring-[#e5e5e5]">
        <p className="flex items-center gap-2 text-[14px] font-medium text-[#404040]"><File06 size={16} className="text-[#737373]" />Dokument samo za primaoce</p>
        <p className="mt-1 text-[12px] text-[#737373]">Ide u Dokumente i propise kao interni; vide ga samo primaoci, vi i administrator. PDF, DOC, DOCX, XLS, XLSX do 10 MB.</p>
        <input type="file" accept=".pdf,.doc,.docx,.xls,.xlsx" className="mt-3 block w-full text-[14px]" onChange={(e) => setDoc(e.target.files?.[0] ?? null)} />
      </div>
    </Drawer>
  );
}

export default function Notices({ toast }: { toast: Toast }) {
  const [d, setD] = useState<{ inbox: N[]; sent: N[]; unread: number; hasEmployee: boolean } | null>(null);
  const [aud, setAud] = useState<Aud | null>(null);
  const [tab, setTab] = useState<'primljene' | 'poslane'>('primljene');
  const [open, setOpen] = useState<string | null>(null);
  const [compose, setCompose] = useState(false);
  const load = () => adminFetch<typeof d>('/admin/notices').then(setD).catch((e) => toast.err(e.message));
  useEffect(() => { load(); adminFetch<Aud>('/admin/notices/audience').then(setAud).catch(() => setAud({ sectors: [], groups: [] })); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const canSend = !!aud && (aud.sectors.length > 0 || aud.groups.length > 0);
  const list = tab === 'primljene' ? d?.inbox ?? [] : d?.sent ?? [];
  async function expand(n: N) {
    setOpen(open === n.id ? null : n.id);
    if (tab === 'primljene' && !n.readAt) { await adminFetch(`/admin/notices/${n.id}/read`, { method: 'POST' }).catch(() => {}); setD((x) => x && ({ ...x, unread: Math.max(0, x.unread - 1), inbox: x.inbox.map((y) => (y.id === n.id ? { ...y, readAt: new Date().toISOString() } : y)) })); }
  }
  return (
    <div>
      <SectionHead title="Interne obavijesti" sub="Obavijesti sektoru, radnoj grupi i zaposlenima. Ne objavljuju se na portalu.">
        {canSend && <button type="button" className={btnPrimary} onClick={() => setCompose(true)}><Send01 />Nova obavijest</button>}
      </SectionHead>
      <div className="mt-5"><Tabs items={[{ value: 'primljene', label: 'Primljene', count: d?.unread || undefined }, { value: 'poslane', label: 'Poslane', count: d?.sent.length || undefined }]} value={tab} onChange={setTab} /></div>
      <Card className="mt-5 overflow-hidden">
        {!d ? <div className="m-6 h-40 animate-pulse rounded-[8px] bg-[#f5f5f5]" /> : list.length === 0 ? (
          <EmptyState icon={Inbox01} title={tab === 'primljene' ? 'Nema obavijesti' : 'Niste slali obavijesti'}>{tab === 'primljene' && !d.hasEmployee ? 'Vaš e-mail nije u evidenciji zaposlenih, pa obavijesti sektora ne stižu u CMS. Javite administratoru.' : tab === 'poslane' && !canSend ? 'Obavijesti šalju administrator, rukovodioci sektora i koordinatori radnih grupa.' : 'Ovdje će se pojaviti obavijesti.'}</EmptyState>
        ) : (
          <ul className="divide-y divide-[#e5e5e5]">
            {list.map((n) => (
              <li key={n.id}>
                <button type="button" onClick={() => expand(n)} aria-expanded={open === n.id} className="flex w-full items-start gap-3 px-4 py-4 text-left hover:bg-[#fafafa] md:px-6">
                  <span className={`mt-1.5 size-2 shrink-0 rounded-full ${tab === 'primljene' && !n.readAt ? 'bg-[var(--br-600)]' : 'bg-transparent'}`} />
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate text-[14px] ${tab === 'primljene' && !n.readAt ? 'font-semibold text-[#171717]' : 'font-medium text-[#404040]'}`}>{n.title}</span>
                    <span className="block truncate text-[12px] text-[#737373]">{tab === 'primljene' ? n.authorName : `${n.recipients} primalaca · pročitalo ${n.read}`}</span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1"><span className="text-[12px] text-[#737373]">{dateTime(n.createdAt)}</span><span className="flex gap-1">{n.eventId && <Badge tone="gray"><Calendar size={12} /></Badge>}{n.documentId && <Badge tone="gray"><File06 size={12} /></Badge>}</span></span>
                </button>
                {open === n.id && (
                  <div className="space-y-3 px-4 pb-5 pl-9 md:px-6 md:pl-11">
                    {n.body && <p className="whitespace-pre-wrap text-[14px] leading-5 text-[#404040]">{n.body}</p>}
                    <div className="flex flex-wrap gap-2">
                      {n.eventId && <Link href="/admin/kalendar" className={btnSecondary}><Calendar />U kalendaru</Link>}
                      {n.documentId && <a href={`/api/admin/documents/${n.documentId}/file`} className={btnSecondary}><File06 />{n.documentTitle ?? 'Dokument'}</a>}
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
      {compose && aud && <Compose aud={aud} toast={toast} onClose={() => setCompose(false)} onSent={() => { load(); setTab('poslane'); }} />}
    </div>
  );
}
