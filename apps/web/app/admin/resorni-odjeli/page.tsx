'use client';
// Resorni odjeli: profil sektora (opis, djelokrug, rukovodilac, kontakt) koji se prikazuje na stranici O nama.
// Sektori kao prava pristupa (koji urednik uređuje koji sadržaj) ostaju u Korisnici i dnevnik.
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { adminFetch, getUser, useCan } from '@/lib/adminApi';
import { Badge, Card, CardHeader, Field, PageTitle, btnPrimary, btnSecondary, input, useToast } from '@/components/admin/ui';
import { Building07, LinkExternal01, Save01, Users01 } from '@untitledui/icons';

type S = { id: string; key: string; name: string; active: boolean; sort: number; publicTitle: string; description: string; competences: string[]; headName: string; headTitle: string; phone: string; email: string; office: string; showOnPortal: boolean; verified: boolean };

function SectorCard({ s, ro, isAdmin, onSaved, toast }: { s: S; ro: boolean; isAdmin: boolean; onSaved: (x: S) => void; toast: { ok: (m: string) => void; err: (m: string) => void } }) {
  const [f, setF] = useState({ ...s, competencesText: s.competences.join('\n') });
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: any) => setF((x) => ({ ...x, [k]: v }));
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try {
      const { publicTitle, description, headName, headTitle, phone, email, office, showOnPortal, verified, competencesText } = f;
      const r = await adminFetch<S>(`/admin/sectors/${s.id}/profile`, { method: 'PATCH', body: JSON.stringify({ publicTitle, description, headName, headTitle, phone, email, office, showOnPortal, competences: competencesText, ...(isAdmin ? { verified } : {}) }) });
      onSaved(r); toast.ok(`Spremljeno: ${r.publicTitle || r.name}`);
    } catch (x: any) { toast.err(x.message); } finally { setBusy(false); }
  }
  return (
    <Card>
      <CardHeader title={s.publicTitle || s.name} badge={<span className="flex gap-1.5">{s.showOnPortal ? <Badge tone="success" dot>Na portalu</Badge> : <Badge tone="gray" dot>Skriveno</Badge>}{s.verified ? <Badge tone="brand">Provjereno</Badge> : <Badge tone="warning">Provjeriti</Badge>}{!s.active && <Badge tone="gray">Neaktivan sektor</Badge>}</span>} description={`Sektor u CMS-u: ${s.name}`} />
      <form onSubmit={save} className="grid gap-5 p-4 md:grid-cols-2 md:p-6">
        <Field label="Naziv na portalu"><input className={input} value={f.publicTitle} disabled={ro} onChange={(e) => set('publicTitle', e.target.value)} placeholder={`npr. Sektor za ${s.name.toLowerCase()}`} /></Field>
        <Field label="Kancelarija / lokacija"><input className={input} value={f.office} disabled={ro} onChange={(e) => set('office', e.target.value)} placeholder="Braće Fejića bb, Mostar, kancelarija …" /></Field>
        <div className="md:col-span-2"><Field label="Opis nadležnosti"><textarea className={input} rows={3} value={f.description} disabled={ro} onChange={(e) => set('description', e.target.value)} /></Field></div>
        <Field label="Ključni djelokrug" hint="Jedna stavka po redu, najviše 12."><textarea className={input} rows={4} value={f.competencesText} disabled={ro} onChange={(e) => set('competencesText', e.target.value)} /></Field>
        <div className="grid gap-5">
          <Field label="Rukovodilac / kontakt osoba"><input className={input} value={f.headName} disabled={ro} onChange={(e) => set('headName', e.target.value)} /></Field>
          <Field label="Funkcija"><input className={input} value={f.headTitle} disabled={ro} onChange={(e) => set('headTitle', e.target.value)} placeholder="npr. Pomoćnik ministra" /></Field>
        </div>
        <Field label="Telefon"><input className={input} value={f.phone} disabled={ro} onChange={(e) => set('phone', e.target.value)} placeholder="+387 36 …" /></Field>
        <Field label="E-mail"><input type="email" className={input} value={f.email} disabled={ro} onChange={(e) => set('email', e.target.value)} placeholder="sektor@mtto.gov.ba" /></Field>
        <div className="flex flex-col gap-3 text-[14px] md:col-span-2">
          <label className="flex items-start gap-3"><input type="checkbox" className="mt-0.5 size-4 accent-[var(--br-600)]" checked={f.showOnPortal} disabled={ro} onChange={(e) => set('showOnPortal', e.target.checked)} /><span><span className="font-medium text-[#171717]">Prikaži na stranici O nama</span><span className="block text-[#525252]">Ime i kontakt osobe objavljuju se javno: upisujte samo službene podatke.</span></span></label>
          <label className="flex items-start gap-3"><input type="checkbox" className="mt-0.5 size-4 accent-[var(--br-600)]" checked={f.verified} disabled={!isAdmin} onChange={(e) => set('verified', e.target.checked)} /><span><span className="font-medium text-[#171717]">Podaci provjereni</span><span className="block text-[#525252]">Potvrđuje administrator nakon provjere s organizacionom šemom Ministarstva.</span></span></label>
        </div>
        {!ro && <div className="flex justify-end md:col-span-2"><button className={btnPrimary} disabled={busy}><Save01 />Spremi</button></div>}
      </form>
    </Card>
  );
}

export default function ResorniOdjeli() {
  const toast = useToast();
  const canWrite = useCan('portal', 'write');
  const isAdmin = getUser()?.role === 'ADMIN';
  const [rows, setRows] = useState<S[] | null>(null);
  useEffect(() => { adminFetch<S[]>('/admin/sectors/profiles').then(setRows).catch((e) => toast.err(e.message)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <PageTitle kicker="Organizaciona struktura, nadležnosti i kontakti sektora na stranici O nama. Prava urednika po sektorima su u Korisnici i dnevnik." crumbs={['Resorni odjeli']} title="Resorni odjeli">
        <Link href="/admin/korisnici" className={btnSecondary}><Users01 />Korisnici i sektori</Link>
        <a href="/o-nama#sektori" target="_blank" className={btnSecondary}><LinkExternal01 />O nama</a>
      </PageTitle>
      {!rows ? <div className="h-64 animate-pulse rounded-[12px] bg-[#f5f5f5]" /> : rows.length === 0 ? (
        <Card className="p-8 text-center"><Building07 className="mx-auto size-7 text-[#a3a3a3]" /><p className="mt-3 text-[14px] text-[#525252]">Nema sektora. Dodaje ih administrator u Korisnici i dnevnik.</p></Card>
      ) : <div className="space-y-6">{rows.map((s) => <SectorCard key={s.id} s={s} ro={!canWrite} isAdmin={isAdmin} toast={toast} onSaved={(x) => setRows(rows.map((r) => (r.id === x.id ? x : r)))} />)}</div>}
      {toast.node}
    </>
  );
}
