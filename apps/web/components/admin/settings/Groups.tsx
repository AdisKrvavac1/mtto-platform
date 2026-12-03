'use client';
// Postavke → Radne grupe: kreiraju ih administrator i rukovodioci sektora; koordinator uređuje svoju grupu.
import { useEffect, useMemo, useState } from 'react';
import { adminFetch, getUser } from '@/lib/adminApi';
import { Avatar, Badge, Card, EmptyState, Field, btnPrimary, btnSecondary, btnTertiary, iconBtn, input } from '@/components/admin/ui';
import { Archive, Edit01, Plus, Trash01, Users01, XClose } from '@untitledui/icons';
import { Drawer, SectionHead } from './Row';
import type { Emp } from './Staff';

type G = { id: string; name: string; description: string; sector: string | null; ownerId: string; ownerName: string; archived: boolean; memberCount: number };
type Full = G & { members: { employeeId: string; coordinator: boolean; firstName: string; lastName: string; email: string; jobTitle: string; sector: string | null }[]; my: { manage: boolean; member: boolean } };
type Toast = { ok: (m: string) => void; err: (m: string) => void };

export default function Groups({ toast }: { toast: Toast }) {
  const me = getUser();
  const manager = me?.role === 'ADMIN' || (me?.headOf?.length ?? 0) > 0;
  const [list, setList] = useState<G[] | null>(null);
  const [emps, setEmps] = useState<Emp[]>([]);
  const [sectors, setSectors] = useState<{ key: string; name: string }[]>([]);
  const [edit, setEdit] = useState<{ id?: string; name: string; description: string; sector: string; members: { employeeId: string; coordinator: boolean }[]; manage: boolean; ownerId?: string } | null>(null);
  const [who, setWho] = useState('');
  const [busy, setBusy] = useState(false);
  const load = () => adminFetch<G[]>('/admin/groups').then(setList).catch((e) => toast.err(e.message));
  useEffect(() => { load(); if (manager) adminFetch<{ employees: Emp[]; sectors: any[] }>('/admin/staff').then((r) => { setEmps(r.employees); setSectors(r.sectors); }).catch(() => {}); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const emp = (id: string) => emps.find((e) => e.id === id);
  const cands = useMemo(() => (edit ? emps.filter((e) => !edit.members.some((m) => m.employeeId === e.id) && (!who || `${e.firstName} ${e.lastName} ${e.email} ${e.jobTitle}`.toLowerCase().includes(who.toLowerCase()))).slice(0, 8) : []), [emps, edit, who]);
  async function open(g: G) {
    try {
      const f = await adminFetch<Full>(`/admin/groups/${g.id}`);
      if (!emps.length && f.my.manage) adminFetch<{ employees: Emp[]; sectors: any[] }>('/admin/staff').then((r) => { setEmps(r.employees); setSectors(r.sectors); }).catch(() => {});
      setEmps((x) => (x.length ? x : f.members.map((m) => ({ id: m.employeeId, firstName: m.firstName, lastName: m.lastName, email: m.email, jobTitle: m.jobTitle, sector: m.sector } as Emp))));
      setEdit({ id: f.id, name: f.name, description: f.description, sector: f.sector ?? '', members: f.members.map((m) => ({ employeeId: m.employeeId, coordinator: m.coordinator })), manage: f.my.manage, ownerId: f.ownerId });
    } catch (x: any) { toast.err(x.message); }
  }
  async function save() {
    if (!edit) return; setBusy(true);
    try {
      const body = JSON.stringify({ name: edit.name, description: edit.description, sector: edit.sector || null, members: edit.members });
      await adminFetch(edit.id ? `/admin/groups/${edit.id}` : '/admin/groups', { method: edit.id ? 'PATCH' : 'POST', body });
      toast.ok('Spremljeno'); setEdit(null); load();
    } catch (x: any) { toast.err(x.message); } finally { setBusy(false); }
  }
  const ro = !!edit && !edit.manage;
  return (
    <div>
      <SectionHead title="Radne grupe" sub="Grupe za projekte i komisije, i unutar sektora i između sektora. Grupi se šalju obavijesti, sastanci i dokumenti.">
        {manager && <button type="button" className={btnPrimary} onClick={() => setEdit({ name: '', description: '', sector: me?.role === 'ADMIN' ? '' : me?.headOf?.[0] ?? '', members: [], manage: true })}><Plus />Nova radna grupa</button>}
      </SectionHead>
      {!list ? <div className="mt-6 h-40 animate-pulse rounded-[12px] bg-[#f5f5f5]" /> : list.length === 0 ? (
        <Card className="mt-6"><EmptyState icon={Users01} title="Nema radnih grupa">{manager ? 'Napravite grupu i dodajte članove iz evidencije zaposlenih.' : 'Kad vas dodaju u grupu, pojavit će se ovdje.'}</EmptyState></Card>
      ) : (
        <ul className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {list.map((g) => (
            <li key={g.id}><button type="button" onClick={() => open(g)} className={`block h-full w-full rounded-[12px] bg-white p-5 text-left ring-1 ring-inset ring-[#e5e5e5] hover:ring-[var(--br-300)] ${g.archived ? 'opacity-60' : ''}`}>
              <span className="flex items-start justify-between gap-3"><span className="text-[16px] font-semibold text-[#171717]">{g.name}</span>{g.archived ? <Badge tone="gray">Arhivirana</Badge> : <Badge tone="brand">{g.memberCount} članova</Badge>}</span>
              {g.description && <span className="mt-2 line-clamp-2 block text-[14px] text-[#525252]">{g.description}</span>}
              <span className="mt-4 block text-[12px] text-[#737373]">{g.sector ?? 'Više sektora'} · kreirao/la {g.ownerName}</span>
            </button></li>
          ))}
        </ul>
      )}
      {edit && (
        <Drawer title={edit.id ? (ro ? edit.name : 'Uredi radnu grupu') : 'Nova radna grupa'} sub={ro ? 'Grupu uređuju kreator, rukovodilac sektora i koordinatori.' : 'Koordinator može uređivati grupu i slati joj obavijesti.'} onClose={() => setEdit(null)}
          footer={<>
            {edit.id && !ro && <button type="button" className={`${btnTertiary} mr-auto`} onClick={async () => { try { await adminFetch(`/admin/groups/${edit.id}`, { method: 'PATCH', body: JSON.stringify({ archived: !list?.find((x) => x.id === edit.id)?.archived }) }); toast.ok('Spremljeno'); setEdit(null); load(); } catch (x: any) { toast.err(x.message); } }}><Archive />{list?.find((x) => x.id === edit.id)?.archived ? 'Vrati' : 'Arhiviraj'}</button>}
            {edit.id && (me?.role === 'ADMIN' || edit.ownerId === me?.id) && <button type="button" className={`${btnTertiary} !text-[#b42318]`} onClick={async () => { if (!confirm('Obrisati radnu grupu? Poslane obavijesti ostaju.')) return; try { await adminFetch(`/admin/groups/${edit.id}`, { method: 'DELETE' }); toast.ok('Obrisano'); setEdit(null); load(); } catch (x: any) { toast.err(x.message); } }}><Trash01 />Obriši</button>}
            <button type="button" className={btnSecondary} onClick={() => setEdit(null)}>{ro ? 'Zatvori' : 'Odustani'}</button>
            {!ro && <button type="button" className={btnPrimary} disabled={busy} onClick={save}>{busy ? 'Spremanje…' : 'Spremi'}</button>}
          </>}>
          <Field label="Naziv" required><input className={input} disabled={ro} value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="npr. Radna grupa za Ćiro biciklističku stazu" /></Field>
          <Field label="Opis"><textarea rows={3} className={input} disabled={ro} value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></Field>
          {!ro && <Field label="Sektor"><select className={input} value={edit.sector} onChange={(e) => setEdit({ ...edit, sector: e.target.value })}>{me?.role === 'ADMIN' && <option value="">Više sektora</option>}{sectors.filter((s) => me?.role === 'ADMIN' || me?.headOf?.includes(s.key)).map((s) => <option key={s.key} value={s.key}>{s.name}</option>)}</select></Field>}
          <div>
            <p className="text-[14px] font-medium text-[#404040]">Članovi ({edit.members.length})</p>
            <ul className="mt-2 space-y-2">
              {edit.members.map((m) => { const e = emp(m.employeeId); return (
                <li key={m.employeeId} className="flex items-center gap-3 rounded-[8px] p-2 ring-1 ring-inset ring-[#e5e5e5]">
                  <Avatar name={e ? `${e.firstName} ${e.lastName}` : '?'} size={32} />
                  <span className="min-w-0 flex-1 text-[14px]"><span className="block truncate font-medium text-[#171717]">{e ? `${e.firstName} ${e.lastName}` : 'Zaposleni'}</span><span className="block truncate text-[#525252]">{e?.jobTitle || e?.email}</span></span>
                  {ro ? (m.coordinator && <Badge tone="brand">Koordinator</Badge>) : <>
                    <label className="flex items-center gap-1.5 text-[12px] text-[#404040]"><input type="checkbox" className="size-4 accent-[var(--br-600)]" checked={m.coordinator} onChange={(x) => setEdit({ ...edit, members: edit.members.map((y) => (y.employeeId === m.employeeId ? { ...y, coordinator: x.target.checked } : y)) })} />Koordinator</label>
                    <button type="button" className={iconBtn} aria-label="Ukloni iz grupe" onClick={() => setEdit({ ...edit, members: edit.members.filter((y) => y.employeeId !== m.employeeId) })}><XClose /></button>
                  </>}
                </li>); })}
            </ul>
            {!ro && <>
              <input className={`${input} mt-2`} value={who} onChange={(e) => setWho(e.target.value)} placeholder="Dodaj člana: ime, e-mail ili funkcija" aria-label="Pretraga zaposlenih" />
              {(who || !edit.members.length) && cands.length > 0 && <ul className="mt-1 rounded-[8px] ring-1 ring-inset ring-[#e5e5e5]">{cands.map((e) => <li key={e.id}><button type="button" onClick={() => { setEdit({ ...edit, members: [...edit.members, { employeeId: e.id, coordinator: false }] }); setWho(''); }} className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-[#fafafa]"><Avatar name={`${e.firstName} ${e.lastName}`} size={24} /><span className="min-w-0 flex-1 truncate text-[14px] text-[#171717]">{e.firstName} {e.lastName}</span><span className="truncate text-[12px] text-[#737373]">{e.sector ?? ''}</span></button></li>)}</ul>}
              {emps.length === 0 && <p className="mt-2 text-[14px] text-[#737373]">Evidencija zaposlenih je prazna. Dodajte ih u kartici Zaposleni.</p>}
            </>}
          </div>
        </Drawer>
      )}
    </div>
  );
}
