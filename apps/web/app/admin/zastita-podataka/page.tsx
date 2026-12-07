'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { adminFetch, useCan } from '@/lib/adminApi';
import { dateShort } from '@/lib/format';
import { Badge, Card, CardHeader, PageTitle, btnPrimary, btnSecondary, input, td, th, tr, useToast } from '@/components/admin/ui';
import { RefreshCw01, SearchLg } from '@untitledui/icons';

type Rule = { key: string; data: string; purpose: string; keep: string; action: string; last: { ranAt: string; affected: number; error: string | null } | null; lastYear: number };
type Found = { email: string; cases: { id: string; number: string; status: string; createdAt: string }[]; ecoReports: { id: string; code: string; status: string; createdAt: string }[]; subscriptions: { id: string; status: string; topics: string[] }[]; mails: number; securityReports?: { id: string; number: string; status: string; createdAt: string }[] };
const TONE: Record<string, 'brand' | 'warning' | 'gray' | 'success'> = { Brisanje: 'brand', Anonimizacija: 'warning', Ručno: 'gray', Trajno: 'success' };

/** F4-13: pravila čuvanja s rezultatom zadnjeg prolaza i pretraga podataka osobe za zahtjeve građana. */
export default function PrivacyAdmin() {
  const toast = useToast();
  const canRun = useCan('zastita', 'write');
  const [rules, setRules] = useState<Rule[] | null>(null);
  const [email, setEmail] = useState('');
  const [found, setFound] = useState<Found | null>(null);
  const [busy, setBusy] = useState(false);
  const load = () => adminFetch<{ rules: Rule[] }>('/admin/privacy').then((r) => setRules(r.rules)).catch((e) => toast.err(e.message));
  useEffect(() => { void load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  async function run() {
    setBusy(true);
    try { const r = await adminFetch<{ results: { affected: number }[] }>('/admin/privacy/run', { method: 'POST' }); toast.ok(`Pravila su izvršena: ${r.results.reduce((a, x) => a + x.affected, 0)} zapisa.`); void load(); }
    catch (e: any) { toast.err(e.message); } finally { setBusy(false); }
  }
  async function lookup(e: React.FormEvent) {
    e.preventDefault();
    try { setFound(await adminFetch<Found>(`/admin/privacy/lookup?email=${encodeURIComponent(email.trim())}`)); } catch (x: any) { toast.err(x.message); }
  }
  const none = found && !found.cases.length && !found.ecoReports.length && !found.subscriptions.length && !found.mails && !found.securityReports?.length;
  return (
    <>
      <PageTitle crumbs={['Zaštita podataka']} title="Zaštita ličnih podataka" kicker="Rokovi čuvanja se provode automatski svake noći u 03:00. Ista pravila su objavljena građanima na stranici Zaštita podataka.">
        <a href="/zastita-podataka" target="_blank" rel="noreferrer" className={btnSecondary}>Stranica na portalu</a>
        {canRun && <button type="button" className={btnPrimary} disabled={busy} onClick={run}><RefreshCw01 />{busy ? 'Izvršavam…' : 'Pokreni sada'}</button>}
      </PageTitle>

      <Card className="mb-6 overflow-hidden">
        <CardHeader title="Pravila čuvanja" description="Šta se briše ili anonimizuje, kada, i koliko zapisa je obrađeno." />
        <div className="overflow-x-auto"><table className="w-full min-w-[860px]">
          <thead><tr><th className={th}>Podaci</th><th className={th}>Rok</th><th className={th}>Radnja</th><th className={th}>Zadnji prolaz</th><th className={th}>Zadnjih 12 mjeseci</th></tr></thead>
          <tbody>{(rules ?? []).map((r) => (
            <tr key={r.key} className={tr}>
              <td className={td}><span className="block font-medium text-cm-t1">{r.data}</span><span className="block text-cm-t3">{r.purpose}</span></td>
              <td className={td}>{r.keep}</td>
              <td className={td}><Badge tone={TONE[r.action] ?? 'gray'}>{r.action}</Badge></td>
              <td className={`${td} whitespace-nowrap`}>{r.last ? (r.last.error ? <Badge tone="error" dot>Greška</Badge> : `${dateShort(r.last.ranAt)} · ${r.last.affected}`) : r.action === 'Ručno' || r.action === 'Trajno' ? '—' : 'Još nije'}</td>
              <td className={`${td} tabular-nums`}>{r.action === 'Ručno' || r.action === 'Trajno' ? '—' : r.lastYear}</td>
            </tr>
          ))}</tbody>
        </table></div>
        {!rules && <div className="m-6 h-32 animate-pulse rounded-[12px] bg-cm-hover" />}
      </Card>

      <Card>
        <CardHeader title="Zahtjev građanina: gdje su podaci osobe" description="Za zahtjev za uvid ili brisanje. Vraća samo reference (broj predmeta, šifru prijave), a svaka pretraga se bilježi u dnevnik." />
        <div className="flex flex-col gap-5 p-6">
          <form onSubmit={lookup} className="flex max-w-[520px] gap-2">
            <input className={input} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Tačna e-mail adresa podnosioca" aria-label="E-mail adresa podnosioca zahtjeva" />
            <button type="submit" className={btnSecondary}><SearchLg />Traži</button>
          </form>
          {found && (none ? <p className="text-[14px] text-cm-t2">Za {found.email} nema podataka u predmetima, prijavama, pretplatama, sigurnosnim prijavama ni poslanoj pošti.</p> : (
            <div className="grid gap-4 text-[14px] leading-5 text-cm-t2 md:grid-cols-2">
              <div><p className="font-semibold text-cm-t1">Predmeti ({found.cases.length})</p><ul className="mt-1.5 flex flex-col gap-1">{found.cases.map((c) => <li key={c.id}><Link href={`/admin/predmeti/${c.id}`} className="text-[var(--br-700)] hover:underline">{c.number}</Link> · {c.status} · {dateShort(c.createdAt)}</li>)}</ul></div>
              <div><p className="font-semibold text-cm-t1">Eko-prijave ({found.ecoReports.length})</p><ul className="mt-1.5 flex flex-col gap-1">{found.ecoReports.map((r) => <li key={r.id}>{r.code} · {r.status} · {dateShort(r.createdAt)}</li>)}</ul></div>
              {!!found.securityReports?.length && <div><p className="font-semibold text-cm-t1">Prijave sigurnosnih propusta ({found.securityReports.length})</p><ul className="mt-1.5 flex flex-col gap-1">{found.securityReports.map((r) => <li key={r.id}><Link href={`/admin/incidenti/${r.id}`} className="text-cm-tb hover:underline">{r.number}</Link> · {r.status} · {dateShort(r.createdAt)}</li>)}</ul></div>}
              <div><p className="font-semibold text-cm-t1">Pretplata</p><p className="mt-1.5">{found.subscriptions.length ? found.subscriptions.map((s) => `${s.status} (${s.topics.join(', ')})`).join('; ') : 'Nema'}{found.subscriptions.length > 0 && <> · <Link href="/admin/pretplatnici" className="text-[var(--br-700)] hover:underline">Pretplatnici</Link></>}</p></div>
              <div><p className="font-semibold text-cm-t1">Poslana pošta</p><p className="mt-1.5">{found.mails} poruka u redu ili poslano (briše se nakon 90 dana)</p></div>
            </div>
          ))}
        </div>
      </Card>
      {toast.node}
    </>
  );
}
