'use client';
// Postavke → Moji podaci: ime, fotografija, funkcija, telefon, e-mail obavijesti; sektor, uloga i grupe samo za pregled.
import { useEffect, useRef, useState } from 'react';
import { adminFetch, refreshUser } from '@/lib/adminApi';
import { Avatar, Badge, btnPrimary, btnSecondary, btnTertiary, input } from '@/components/admin/ui';
import { Mail01, UploadCloud02 } from '@untitledui/icons';
import { Row, SectionHead } from './Row';

export type Me = { id: string; name: string; email: string; role: string; phone: string; jobTitle: string; avatarId: string | null; headOf: string[]; sectors: string[]; prefs: { kalendar: boolean; obavijesti: boolean }; mfaEnabled: boolean;
  employee: { id: string; sector: string | null; jobTitle: string; office: string; phone: string } | null; groups: { id: string; name: string; coordinator: boolean }[] };
const ROLE: Record<string, string> = { ADMIN: 'Administrator', UREDNIK: 'Urednik', SARADNIK: 'Saradnik (autor)', REFERENT: 'Referent registra', PREGLED: 'Samo pregled' };

export default function MyDetails({ toast }: { toast: { ok: (m: string) => void; err: (m: string) => void } }) {
  const [me, setMe] = useState<Me | null>(null);
  const [f, setF] = useState({ name: '', phone: '', jobTitle: '', kalendar: true, obavijesti: true });
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const fill = (m: Me) => { setMe(m); setF({ name: m.name, phone: m.phone || m.employee?.phone || '', jobTitle: m.jobTitle || m.employee?.jobTitle || '', kalendar: m.prefs.kalendar, obavijesti: m.prefs.obavijesti }); };
  useEffect(() => { adminFetch<Me>('/admin/me').then(fill).catch((e) => toast.err(e.message)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!me) return <div className="h-96 animate-pulse rounded-[12px] bg-[#f5f5f5]" />;
  const dirty = f.name !== me.name || f.phone !== (me.phone || me.employee?.phone || '') || f.jobTitle !== (me.jobTitle || me.employee?.jobTitle || '') || f.kalendar !== me.prefs.kalendar || f.obavijesti !== me.prefs.obavijesti;
  async function save(e?: React.FormEvent) {
    e?.preventDefault(); setBusy(true);
    try { fill(await adminFetch<Me>('/admin/me', { method: 'PATCH', body: JSON.stringify({ name: f.name, phone: f.phone, jobTitle: f.jobTitle, prefs: { kalendar: f.kalendar, obavijesti: f.obavijesti } }) })); await refreshUser().catch(() => {}); toast.ok('Podaci su spremljeni'); }
    catch (x: any) { toast.err(x.message); } finally { setBusy(false); }
  }
  async function photo(fl?: File) {
    if (!fl) return;
    if (fl.size > 2 * 1024 * 1024) { toast.err('Fotografija je veća od 2 MB.'); return; }
    const fd = new FormData(); fd.append('file', fl);
    try { fill(await adminFetch<Me>('/admin/me/avatar', { method: 'POST', body: fd })); toast.ok('Fotografija je promijenjena'); } catch (x: any) { toast.err(x.message); }
  }
  const actions = <><button type="button" className={btnSecondary} disabled={!dirty} onClick={() => fill(me)}>Odustani</button><button className={btnPrimary} disabled={busy || !dirty}>{busy ? 'Spremanje…' : 'Spremi'}</button></>;
  return (
    <form onSubmit={save}>
      <SectionHead title="Lični podaci" sub="Vaše ime, fotografija i kontakt u CMS-u.">{actions}</SectionHead>
      <Row label="Ime i prezime" required><input required className={input} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Row>
      <Row label="E-mail adresa" hint="Služi za prijavu; mijenja je administrator.">
        <div className="relative"><Mail01 size={20} className="pointer-events-none absolute left-3 top-2.5 text-[#a3a3a3]" /><input className={`${input} pl-10`} value={me.email} disabled readOnly /></div>
      </Row>
      <Row label="Fotografija" hint="Prikazuje se uz vaše ime u CMS-u.">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          {me.avatarId ? <img src={`/api/media/${me.avatarId}`} alt="" className="size-16 shrink-0 rounded-full object-cover ring-1 ring-black/10" /> : <Avatar name={me.name} size={64} />}
          <div className="flex-1">
            <button type="button" onClick={() => file.current?.click()} onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); photo(e.dataTransfer.files?.[0]); }}
              className={`flex w-full flex-col items-center gap-3 rounded-[12px] px-6 py-4 text-center ring-inset ${drag ? 'ring-2 ring-[#7f56d9]' : 'ring-1 ring-[#e5e5e5]'}`}>
              <span className="flex size-10 items-center justify-center rounded-[8px] text-[#525252] ring-1 ring-inset ring-[#d4d4d4] shadow-[0_1px_2px_rgba(10,13,18,0.05)]"><UploadCloud02 size={20} /></span>
              <span className="text-[14px] text-[#525252]"><b className="font-semibold text-[#6941c6]">Kliknite za učitavanje</b> ili prevucite fotografiju</span>
              <span className="text-[12px] text-[#737373]">JPG, PNG ili WEBP, do 2 MB</span>
            </button>
            <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { photo(e.target.files?.[0]); e.target.value = ''; }} />
            {me.avatarId && <button type="button" className={`${btnTertiary} mt-2`} onClick={async () => { try { fill(await adminFetch<Me>('/admin/me/avatar', { method: 'DELETE' })); } catch (x: any) { toast.err(x.message); } }}>Ukloni fotografiju</button>}
          </div>
        </div>
      </Row>
      <Row label="Funkcija"><input className={input} value={f.jobTitle} onChange={(e) => setF({ ...f, jobTitle: e.target.value })} placeholder="npr. Stručni savjetnik za turizam" /></Row>
      <Row label="Telefon"><input className={input} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="+387 36 …" /></Row>
      <Row label="Uloga i sektori" hint="Dodjeljuje administrator.">
        <div className="flex flex-wrap gap-2">
          <Badge tone="brand">{ROLE[me.role] ?? me.role}</Badge>
          {me.employee?.sector && <Badge tone="gray">Sektor: {me.employee.sector}</Badge>}
          {me.headOf.map((k) => <Badge key={k} tone="success">Rukovodilac: {k}</Badge>)}
          {me.sectors.length > 0 && <Badge tone="gray">Uređuje: {me.sectors.join(', ')}</Badge>}
          {!me.employee && <span className="text-[14px] text-[#737373]">Niste u evidenciji zaposlenih (veza je po e-mailu).</span>}
        </div>
      </Row>
      <Row label="Radne grupe">
        {me.groups.length ? <div className="flex flex-wrap gap-2">{me.groups.map((g) => <Badge key={g.id} tone={g.coordinator ? 'brand' : 'gray'}>{g.name}{g.coordinator ? ' · koordinator' : ''}</Badge>)}</div> : <span className="text-[14px] text-[#737373]">Niste član nijedne radne grupe.</span>}
      </Row>
      <Row label="E-mail obavijesti" hint="Šta vam šaljemo na e-mail.">
        <div className="space-y-3 text-[14px]">
          <label className="flex items-start gap-3"><input type="checkbox" className="mt-0.5 size-4 accent-[#7f56d9]" checked={f.kalendar} onChange={(e) => setF({ ...f, kalendar: e.target.checked })} /><span><span className="font-medium text-[#404040]">Kalendar</span><span className="block text-[#525252]">Kad vas neko doda u događaj ili sastanak.</span></span></label>
          <label className="flex items-start gap-3"><input type="checkbox" className="mt-0.5 size-4 accent-[#7f56d9]" checked={f.obavijesti} onChange={(e) => setF({ ...f, obavijesti: e.target.checked })} /><span><span className="font-medium text-[#404040]">Interne obavijesti</span><span className="block text-[#525252]">Obavijesti sektoru ili radnoj grupi. U CMS-u ih vidite i bez e-maila.</span></span></label>
        </div>
      </Row>
      <div className="flex justify-end gap-3 pt-5">{actions}</div>
    </form>
  );
}
