'use client';
// Postavke → Zaposleni: evidencija (ručno ili uvozom iz CSV/Excela), po sektorima; otvaranje naloga u CMS-u;
// administrator dodjeljuje rukovodioce sektora.
import { useEffect, useMemo, useRef, useState } from 'react';
import { adminFetch, getUser } from '@/lib/adminApi';
import { Avatar, Badge, Card, EmptyState, Field, btnPrimary, btnSecondary, iconBtn, input, td, th, tr } from '@/components/admin/ui';
import { CheckCircle, Download01, Edit01, Plus, SearchLg, Trash01, UploadCloud02, UserPlus01, Users01 } from '@untitledui/icons';
import { Drawer, SectionHead } from './Row';

export type Emp = { id: string; firstName: string; lastName: string; email: string; phone: string; jobTitle: string; sector: string | null; office: string; active: boolean; source: string; userId: string | null };
type Sector = { key: string; name: string };
type Toast = { ok: (m: string) => void; err: (m: string) => void };
type Report = { total: number; ok: number; created: number; updated: number; committed: boolean; errors: { row: number; error: string }[]; preview: (Emp & { row: number; action: string })[] };
const EMPTY = { firstName: '', lastName: '', email: '', phone: '', jobTitle: '', sector: '', office: '', active: true };

function Import({ onClose, onDone, toast }: { onClose: () => void; onDone: () => void; toast: Toast }) {
  const [file, setFile] = useState<File | null>(null);
  const [rep, setRep] = useState<Report | null>(null);
  const [busy, setBusy] = useState(false);
  const inp = useRef<HTMLInputElement>(null);
  async function run(commit: boolean, f = file) {
    if (!f) return; setBusy(true);
    const fd = new FormData(); fd.append('file', f); if (commit) fd.append('commit', '1');
    try { const r = await adminFetch<Report>('/admin/staff/import', { method: 'POST', body: fd }); setRep(r); if (commit) { toast.ok(`Uvezeno: ${r.created} novih, ${r.updated} izmijenjenih`); onDone(); onClose(); } }
    catch (x: any) { toast.err(x.message); setRep(null); } finally { setBusy(false); }
  }
  return (
    <Drawer title="Uvoz zaposlenih" sub="CSV ili Excel (.xlsx, prvi list). Postojeći zaposleni s istim e-mailom se ažuriraju." onClose={onClose}
      footer={<><button type="button" className={btnSecondary} onClick={onClose}>Odustani</button><button type="button" className={btnPrimary} disabled={busy || !rep?.ok} onClick={() => run(true)}>{busy ? 'Uvoz…' : `Uvezi ${rep?.ok ?? ''}`}</button></>}>
      <a href="/api/admin/staff/template.csv" className={`${btnSecondary} w-fit`}><Download01 />Predložak (CSV)</a>
      <p className="text-[14px] leading-5 text-[#525252]">Kolone: Ime, Prezime (ili „Ime i prezime“), E-mail, Telefon, Funkcija, Sektor (naziv ili ključ), Kancelarija. Redoslijed nije bitan.</p>
      <button type="button" onClick={() => inp.current?.click()} className="flex w-full flex-col items-center gap-3 rounded-[12px] px-6 py-5 text-center ring-1 ring-inset ring-[#e5e5e5] hover:bg-[#fafafa]">
        <span className="flex size-10 items-center justify-center rounded-[8px] text-[#525252] ring-1 ring-inset ring-[#d4d4d4]"><UploadCloud02 size={20} /></span>
        <span className="text-[14px] text-[#525252]">{file ? <b className="font-semibold text-[#171717]">{file.name}</b> : <><b className="font-semibold text-[var(--br-700)]">Odaberite datoteku</b> (CSV ili XLSX, do 5 MB)</>}</span>
      </button>
      <input ref={inp} type="file" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="hidden" onChange={(e) => { const f = e.target.files?.[0] ?? null; e.target.value = ''; setFile(f); setRep(null); if (f) run(false, f); }} />
      {rep && (
        <div className="space-y-3">
          <p className="flex flex-wrap gap-2"><Badge tone="success"><CheckCircle size={12} className="mr-1" />{rep.ok} ispravnih</Badge><Badge tone="brand">{rep.created} novih</Badge><Badge tone="gray">{rep.updated} izmjena</Badge>{rep.errors.length > 0 && <Badge tone="error">{rep.errors.length} s greškom</Badge>}</p>
          {rep.errors.length > 0 && <ul className="max-h-40 overflow-y-auto rounded-[8px] bg-[#fef3f2] p-3 text-[14px] text-[#b42318]">{rep.errors.slice(0, 50).map((e) => <li key={e.row}>Red {e.row}: {e.error}</li>)}</ul>}
          {rep.preview.length > 0 && <ul className="divide-y divide-[#e5e5e5] rounded-[8px] ring-1 ring-inset ring-[#e5e5e5]">{rep.preview.map((p) => <li key={p.row} className="flex items-center gap-3 px-3 py-2 text-[14px]"><span className="min-w-0 flex-1 truncate"><b className="font-medium text-[#171717]">{p.firstName} {p.lastName}</b> <span className="text-[#737373]">{p.email}</span></span><span className="text-[12px] text-[#737373]">{p.sector ?? '—'}</span><Badge tone={p.action === 'novi' ? 'brand' : 'gray'}>{p.action}</Badge></li>)}</ul>}
        </div>
      )}
    </Drawer>
  );
}

function Heads({ sectors, toast }: { sectors: Sector[]; toast: Toast }) {
  const [users, setUsers] = useState<{ id: string; name: string; email: string; headOf: string[] }[] | null>(null);
  useEffect(() => { adminFetch<any[]>('/admin/staff/heads').then(setUsers).catch(() => setUsers([])); }, []);
  async function set(uid: string, keys: string[]) {
    try { const r = await adminFetch<any>(`/admin/staff/heads/${uid}`, { method: 'PUT', body: JSON.stringify({ sectors: keys }) }); setUsers((u) => u?.map((x) => (x.id === uid ? { ...x, headOf: r.headOf } : x)) ?? null); toast.ok('Spremljeno'); } catch (x: any) { toast.err(x.message); }
  }
  if (!users) return null;
  return (
    <Card className="mt-8 overflow-hidden">
      <div className="border-b border-[#e5e5e5] px-4 py-5 md:px-6"><h3 className="text-[18px] font-semibold text-[#171717]">Rukovodioci sektora</h3><p className="text-[14px] text-[#525252]">Rukovodilac vodi evidenciju zaposlenih svog sektora, kreira radne grupe i šalje obavijesti. Uloga u CMS-u mu ostaje ista.</p></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[720px]"><thead><tr><th className={th}>Korisnik</th>{sectors.map((s) => <th key={s.key} className={`${th} text-center`}>{s.name}</th>)}</tr></thead>
        <tbody>{users.map((u) => (
          <tr key={u.id} className={tr}><td className={td}><span className="flex items-center gap-3"><Avatar name={u.name} size={32} /><span><span className="block font-medium text-[#171717]">{u.name}</span><span className="text-[12px]">{u.email}</span></span></span></td>
            {sectors.map((s) => <td key={s.key} className={`${td} text-center`}><input type="checkbox" aria-label={`${u.name}: rukovodilac sektora ${s.name}`} className="size-4 accent-[var(--br-600)]" checked={u.headOf.includes(s.key)} onChange={(e) => set(u.id, e.target.checked ? [...u.headOf, s.key] : u.headOf.filter((k) => k !== s.key))} /></td>)}
          </tr>))}</tbody></table></div>
    </Card>
  );
}

export default function Staff({ toast }: { toast: Toast }) {
  const [d, setD] = useState<{ employees: Emp[]; sectors: Sector[]; manage: string[] | null } | null>(null);
  const [q, setQ] = useState('');
  const [sector, setSector] = useState('');
  const [all, setAll] = useState(false);
  const [edit, setEdit] = useState<(typeof EMPTY & { id?: string }) | null>(null);
  const [imp, setImp] = useState(false);
  const [busy, setBusy] = useState(false);
  const isAdmin = getUser()?.role === 'ADMIN';
  const load = () => adminFetch<NonNullable<typeof d>>(`/admin/staff${all ? '?active=all' : ''}`).then(setD).catch((e) => toast.err(e.message));
  useEffect(() => { load(); }, [all]); // eslint-disable-line react-hooks/exhaustive-deps
  const sName = (k: string | null) => d?.sectors.find((s) => s.key === k)?.name ?? k ?? 'Bez sektora';
  const can = (k: string | null) => d?.manage === null || (!!k && !!d?.manage?.includes(k));
  const rows = useMemo(() => (d?.employees ?? []).filter((e) => (!sector || (sector === '-' ? !e.sector : e.sector === sector)) && (!q || `${e.firstName} ${e.lastName} ${e.email} ${e.jobTitle}`.toLowerCase().includes(q.toLowerCase()))), [d, q, sector]);
  async function save() {
    if (!edit) return; setBusy(true);
    try {
      const body = JSON.stringify({ ...edit, sector: edit.sector || null });
      await adminFetch(edit.id ? `/admin/staff/${edit.id}` : '/admin/staff', { method: edit.id ? 'PATCH' : 'POST', body });
      toast.ok('Spremljeno'); setEdit(null); load();
    } catch (x: any) { toast.err(x.message); } finally { setBusy(false); }
  }
  async function account(e: Emp) {
    if (!confirm(`Otvoriti nalog u CMS-u za ${e.firstName} ${e.lastName} (${e.email}) s ulogom „Samo pregled“? Link za aktivaciju ide na e-mail; ulogu mijenjate u Korisnici i dnevnik.`)) return;
    try { await adminFetch('/admin/users', { method: 'POST', body: JSON.stringify({ name: `${e.firstName} ${e.lastName}`.trim(), email: e.email, role: 'PREGLED' }) }); toast.ok('Nalog je otvoren, link za aktivaciju je poslan'); load(); } catch (x: any) { toast.err(x.message); }
  }
  if (!d) return <div className="h-96 animate-pulse rounded-[12px] bg-[#f5f5f5]" />;
  const counts = d.sectors.map((s) => ({ ...s, n: d.employees.filter((e) => e.sector === s.key).length }));
  return (
    <div>
      <SectionHead title="Zaposleni" sub={d.manage === null ? 'Evidencija zaposlenih Ministarstva po sektorima. Nalog u CMS-u nije potreban.' : `Uređujete zaposlene sektora: ${d.manage.map(sName).join(', ')}.`}>
        <button type="button" className={btnSecondary} onClick={() => setImp(true)}><UploadCloud02 />Uvoz CSV / Excel</button>
        <button type="button" className={btnPrimary} onClick={() => setEdit({ ...EMPTY, sector: d.manage?.[0] ?? '' })}><Plus />Dodaj zaposlenog</button>
      </SectionHead>
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" onClick={() => setSector('')} className={`rounded-full px-3 py-1.5 text-[14px] font-medium ring-1 ring-inset ${!sector ? 'bg-[var(--br-50)] text-[var(--br-700)] ring-[var(--br-300)]' : 'text-[#404040] ring-[#d4d4d4]'}`}>Svi ({d.employees.length})</button>
        {counts.map((s) => <button key={s.key} type="button" onClick={() => setSector(s.key)} className={`rounded-full px-3 py-1.5 text-[14px] font-medium ring-1 ring-inset ${sector === s.key ? 'bg-[var(--br-50)] text-[var(--br-700)] ring-[var(--br-300)]' : 'text-[#404040] ring-[#d4d4d4]'}`}>{s.name} ({s.n})</button>)}
      </div>
      <Card className="mt-5 overflow-hidden">
        <div className="flex flex-wrap items-center gap-4 border-b border-[#e5e5e5] px-4 py-4 md:px-6">
          <label className="relative w-full md:w-[320px]"><span className="sr-only">Pretraga zaposlenih</span><SearchLg size={20} className="pointer-events-none absolute left-3 top-2.5 text-[#a3a3a3]" /><input className={`${input} pl-10`} placeholder="Ime, e-mail ili funkcija" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          <label className="ml-auto flex items-center gap-2 text-[14px] text-[#404040]"><input type="checkbox" className="size-4 accent-[var(--br-600)]" checked={all} onChange={(e) => setAll(e.target.checked)} />Prikaži i neaktivne</label>
        </div>
        {rows.length === 0 ? <EmptyState icon={Users01} title="Nema zaposlenih">Dodajte zaposlene ručno ili uvezite tabelu iz Excela.</EmptyState> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[900px]">
            <thead><tr><th className={th}>Ime i prezime</th><th className={th}>Funkcija</th><th className={th}>Sektor</th><th className={th}>Telefon</th><th className={th}>Nalog u CMS-u</th><th className={th}><span className="sr-only">Radnje</span></th></tr></thead>
            <tbody>{rows.map((e) => (
              <tr key={e.id} className={tr}>
                <td className={td}><span className="flex items-center gap-3"><Avatar name={`${e.firstName} ${e.lastName}`} size={40} /><span className="min-w-0"><span className="block font-medium text-[#171717]">{e.firstName} {e.lastName}{!e.active && <Badge tone="gray" className="ml-2">Neaktivan</Badge>}</span><span className="block truncate">{e.email || '—'}</span></span></span></td>
                <td className={td}>{e.jobTitle || '—'}</td>
                <td className={td}>{sName(e.sector)}</td>
                <td className={`${td} whitespace-nowrap`}>{e.phone || '—'}</td>
                <td className={td}>{e.userId ? <Badge tone="success" dot>Ima nalog</Badge> : isAdmin && e.email ? <button type="button" className="text-[14px] font-semibold text-[var(--br-700)] hover:underline" onClick={() => account(e)}><UserPlus01 size={16} className="mr-1 inline" />Otvori nalog</button> : <span className="text-[#737373]">Nema</span>}</td>
                <td className={`${td} whitespace-nowrap text-right`}>{can(e.sector) && <>
                  <button type="button" className={iconBtn} aria-label={`Uredi: ${e.firstName} ${e.lastName}`} onClick={() => setEdit({ id: e.id, firstName: e.firstName, lastName: e.lastName, email: e.email, phone: e.phone, jobTitle: e.jobTitle, sector: e.sector ?? '', office: e.office, active: e.active })}><Edit01 /></button>
                  <button type="button" className={`${iconBtn} hover:!text-[#d92d20]`} aria-label={`Obriši: ${e.firstName} ${e.lastName}`} onClick={async () => { if (!confirm(`Obrisati ${e.firstName} ${e.lastName} iz evidencije? Uklanja se i iz radnih grupa. Nalog u CMS-u (ako postoji) ostaje.`)) return; try { await adminFetch(`/admin/staff/${e.id}`, { method: 'DELETE' }); toast.ok('Obrisano'); load(); } catch (x: any) { toast.err(x.message); } }}><Trash01 /></button>
                </>}</td>
              </tr>))}</tbody>
          </table></div>
        )}
      </Card>
      {isAdmin && <Heads sectors={d.sectors} toast={toast} />}
      {edit && (
        <Drawer title={edit.id ? 'Uredi zaposlenog' : 'Novi zaposleni'} sub="Podaci služe za interne obavijesti i radne grupe; ne objavljuju se na portalu." onClose={() => setEdit(null)}
          footer={<><button type="button" className={btnSecondary} onClick={() => setEdit(null)}>Odustani</button><button type="button" className={btnPrimary} disabled={busy} onClick={save}>{busy ? 'Spremanje…' : 'Spremi'}</button></>}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Ime" required><input className={input} value={edit.firstName} onChange={(e) => setEdit({ ...edit, firstName: e.target.value })} /></Field>
            <Field label="Prezime"><input className={input} value={edit.lastName} onChange={(e) => setEdit({ ...edit, lastName: e.target.value })} /></Field>
          </div>
          <Field label="Službeni e-mail" hint="Veza s nalogom u CMS-u."><input type="email" className={input} value={edit.email} onChange={(e) => setEdit({ ...edit, email: e.target.value })} /></Field>
          <Field label="Funkcija"><input className={input} value={edit.jobTitle} onChange={(e) => setEdit({ ...edit, jobTitle: e.target.value })} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Sektor"><select className={input} value={edit.sector} onChange={(e) => setEdit({ ...edit, sector: e.target.value })}>{d.manage === null && <option value="">Bez sektora</option>}{d.sectors.filter((s) => can(s.key)).map((s) => <option key={s.key} value={s.key}>{s.name}</option>)}</select></Field>
            <Field label="Telefon"><input className={input} value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} /></Field>
          </div>
          <Field label="Kancelarija"><input className={input} value={edit.office} onChange={(e) => setEdit({ ...edit, office: e.target.value })} /></Field>
          <label className="flex items-center gap-3 text-[14px] text-[#404040]"><input type="checkbox" className="size-4 accent-[var(--br-600)]" checked={edit.active} onChange={(e) => setEdit({ ...edit, active: e.target.checked })} />Aktivan (prima obavijesti)</label>
        </Drawer>
      )}
      {imp && <Import toast={toast} onClose={() => setImp(false)} onDone={load} />}
    </div>
  );
}
