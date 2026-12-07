'use client';
// F3-05: evidencija sigurnosnih incidenata i prijava propusta (samo administrator, modul „zastita“).
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { adminFetch, useCan } from '@/lib/adminApi';
import { dateTime } from '@/lib/format';
import { STATUS_TONE, SEVERITY_TONE, deadlineText, short, type IncidentRow, type Labels } from '@/lib/incidents';
import { Badge, Card, EmptyState, MetricCard, Modal, PageTitle, Tabs, btnPrimary, btnSecondary, Field, input, td, th, tr, useToast } from '@/components/admin/ui';
import { AlertOctagon, BookOpen01, Plus, ShieldTick } from '@untitledui/icons';

type Data = { items: IncidentRow[]; stats: { open: number; fresh: number; critical: number; agencyDue: number }; labels: Labels };

export default function IncidentsAdmin() {
  const toast = useToast();
  const router = useRouter();
  const canWrite = useCan('zastita', 'write');
  const [data, setData] = useState<Data | null>(null);
  const [tab, setTab] = useState<'otvoreni' | 'svi'>('otvoreni');
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ title: '', category: 'OSTALO', severity: '', description: '', personalData: false });
  useEffect(() => { adminFetch<Data>('/admin/incidents').then(setData).catch((e) => toast.err(e.message)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  async function create() {
    try {
      const r = await adminFetch<{ id: string }>('/admin/incidents', { method: 'POST', body: JSON.stringify({ ...form, severity: form.severity || null }) });
      router.push(`/admin/incidenti/${r.id}`);
    } catch (e: any) { toast.err(e.message); }
  }
  const closed = (s: string) => s === 'ZATVORENO' || s === 'ODBACENO';
  const rows = data?.items.filter((r) => tab === 'svi' || !closed(r.status)) ?? [];
  return (
    <>
      <PageTitle kicker="Prijave sigurnosnih propusta s portala i interni incidenti, s rokom od 72 sata za povrede ličnih podataka." crumbs={['Administracija', 'Sigurnosni incidenti']} title="Sigurnosni incidenti">
        <a href="https://github.com/AdisKrvavac1/mtto-platform/blob/main/docs/runbook/incidenti.md" target="_blank" rel="noreferrer" className={btnSecondary}><BookOpen01 />Plan odgovora</a>
        {canWrite && <button type="button" className={btnPrimary} onClick={() => setAdding(true)}><Plus />Upiši incident</button>}
      </PageTitle>

      {data && (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard title="Otvoreno" value={data.stats.open} />
          <MetricCard title="Novo, nije pregledano" value={data.stats.fresh} />
          <MetricCard title="Kritično ili visoko" value={data.stats.critical} />
          <MetricCard title="Čeka obavještenje Agenciji" value={data.stats.agencyDue} />
        </div>
      )}

      <Card className="overflow-hidden">
        <div className="border-b border-cm-ob px-4 pt-3 md:px-6">
          <Tabs items={[{ value: 'otvoreni', label: 'Otvoreni', count: data?.stats.open }, { value: 'svi', label: 'Svi', count: data?.items.length }]} value={tab} onChange={setTab} />
        </div>
        {!data ? <div className="m-6 h-40 animate-pulse rounded-cm-c bg-cm-hover" /> : rows.length === 0 ? (
          <EmptyState icon={ShieldTick} title={tab === 'otvoreni' ? 'Nema otvorenih incidenata' : 'Evidencija je prazna'}>Prijave s portala (/sigurnost) i incidenti koje upišete pojavit će se ovdje.</EmptyState>
        ) : (
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Tabela incidenata"><table className="w-full min-w-[860px]">
            <thead><tr><th className={th}>Incident</th><th className={th}>Izvor</th><th className={th}>Težina</th><th className={th}>Status</th><th className={th}>Saznanje</th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.id} className={tr}>
                <td className={td}>
                  <Link href={`/admin/incidenti/${r.id}`} className="font-medium text-cm-t1 hover:underline">{r.number} · {r.title}</Link>
                  <span className="block text-[12px] text-cm-t3">{short(data.labels.categories[r.category])}</span>
                  {(r.personalData || r.deadline) && <span className="mt-1 flex flex-wrap gap-1.5">{r.personalData && <Badge tone="error">Lični podaci</Badge>}{r.deadline && <Badge tone={r.deadline.overdue ? 'error' : 'warning'} dot>{deadlineText(r.deadline)}</Badge>}</span>}
                </td>
                <td className={td}>{r.source === 'PRIJAVA' ? 'Prijava s portala' : 'Interno'}</td>
                <td className={td}>{r.severity ? <Badge tone={SEVERITY_TONE[r.severity]}>{short(data.labels.severity[r.severity])}</Badge> : <span className="text-cm-t3">Nije procijenjeno</span>}</td>
                <td className={td}><Badge tone={STATUS_TONE[r.status]} dot>{data.labels.status[r.status]}</Badge></td>
                <td className={`${td} whitespace-nowrap`}>{dateTime(r.detectedAt)}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </Card>

      <Modal open={adding} onClose={() => setAdding(false)} icon={AlertOctagon} title="Upiši incident" sub="Npr. greška iz Sentryja, pad servisa, sumnjiva prijava u dnevniku ili dojava zaposlenog."
        actions={<><button type="button" className={btnSecondary} onClick={() => setAdding(false)}>Odustani</button><button type="button" className={btnPrimary} disabled={form.title.trim().length < 5} onClick={create}>Upiši</button></>}>
        <div className="flex flex-col gap-4">
          <Field label="Naslov" required><input className={input} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Šta se dogodilo, u jednoj rečenici" /></Field>
          <Field label="Kategorija"><select className={input} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{Object.entries(data?.labels.categories ?? {}).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="Težina"><select className={input} value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })}><option value="">Još nije procijenjena</option>{Object.entries(data?.labels.severity ?? {}).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="Opis"><textarea className={input} rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <label className="flex items-start gap-2.5 text-[14px] leading-5 text-cm-t2"><input type="checkbox" className="mt-0.5" checked={form.personalData} onChange={(e) => setForm({ ...form, personalData: e.target.checked })} />Moguća povreda ličnih podataka (počinje rok od 72 sata za Agenciju)</label>
        </div>
      </Modal>
      {toast.node}
    </>
  );
}
