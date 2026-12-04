'use client';
// Institucije i moduli (ADR 0037): administrator platforme dodaje institucije (ministarstva, uprave, zavode),
// uređuje njihov naziv, domene, logo i boju CMS-a, i uključuje module iz kataloga. Isključivanje ne briše podatke.
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { adminFetch, getUser } from '@/lib/adminApi';
import { Badge, Card, CardHeader, EmptyState, Field, PageTitle, btnDanger, btnPrimary, btnSecondary, input, useToast } from '@/components/admin/ui';
import { Drawer } from '@/components/admin/settings/Row';
import { Edit05, Lock01, Plus, Server01, Trash01 } from '@untitledui/icons';

type Kind = 'jezgro' | 'zajednicki' | 'resorni' | 'konektor';
type Def = { key: string; label: string; kind: Kind; requires: string[]; description: string; owner?: string };
type T = { id: string; name: string; shortName: string; domains: string[]; theme: { logo?: string; cmsAccent?: string }; active: boolean; demo: boolean; maintenance?: boolean; features: string[]; counts: { users: number; posts: number } };

const KINDS: [Kind, string, string][] = [
  ['jezgro', 'Jezgro', 'Uvijek uključeno.'],
  ['zajednicki', 'Zajednički moduli', 'Koristi ih svaka institucija po potrebi.'],
  ['resorni', 'Resorni moduli', 'Napravljeni za jedno ministarstvo; drugo ih uključuje kad mu trebaju.'],
  ['konektor', 'Konektori', 'Veza s vanjskim sistemom; ključevi su u Render env.'],
];
const ACCENTS: [string, string][] = [['', 'Zadana (tamnoplava portala)'], ['tamnoplava', 'Tamnoplava portala'], ['plava', 'Plava portala'], ['zelena', 'Zelena'], ['ljubicasta', 'Ljubičasta']];

function Switch({ on, disabled, label, onChange }: { on: boolean; disabled?: boolean; label: string; onChange: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={onChange}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--br-600)] disabled:cursor-not-allowed disabled:opacity-60 ${on ? 'bg-[var(--cms-accent)]' : 'bg-[#e5e5e5]'}`}>
      <span className={`inline-block size-5 rounded-full bg-white shadow-[0_1px_3px_rgba(10,13,18,0.1)] transition-transform ${on ? 'translate-x-[22px]' : 'translate-x-0.5'}`} />
    </button>
  );
}

type Form = { id: string; name: string; shortName: string; domains: string; logo: string; cmsAccent: string; demo: boolean; active: boolean };
const empty: Form = { id: '', name: '', shortName: '', domains: '', logo: '', cmsAccent: '', demo: false, active: true };

export default function PlatformPage() {
  const toast = useToast();
  const [list, setList] = useState<T[] | null>(null);
  const [catalog, setCatalog] = useState<Def[]>([]);
  const [err, setErr] = useState<{ code?: string; message: string } | null>(null);
  const [edit, setEdit] = useState<{ mode: 'new' | 'edit'; f: Form } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [del, setDel] = useState<{ t: T; typed: string } | null>(null);
  const me = typeof window !== 'undefined' ? getUser() : null;

  useEffect(() => {
    Promise.all([adminFetch<T[]>('/admin/platform/tenants'), adminFetch<Def[]>('/admin/platform/catalog')])
      .then(([t, c]) => { setList(t); setCatalog(c); })
      .catch((e: any) => setErr({ code: e.code, message: e.message }));
  }, []);
  const labels = useMemo(() => Object.fromEntries(catalog.map((d) => [d.key, d.label])), [catalog]);

  async function toggle(t: T, d: Def) {
    const enabled = !t.features.includes(d.key);
    setBusy(`${t.id}:${d.key}`);
    try {
      const r = await adminFetch<{ features: string[] }>(`/admin/platform/tenants/${t.id}/features/${d.key}`, { method: 'PUT', body: JSON.stringify({ enabled }) });
      setList((l) => l!.map((x) => (x.id === t.id ? { ...x, features: r.features } : x)));
      toast.ok(`${t.shortName}: ${d.label} ${enabled ? 'uključen' : 'isključen'}${enabled ? '' : '. Podaci ostaju sačuvani.'}`);
    } catch (x: any) { toast.err(x.message); } finally { setBusy(null); }
  }

  async function save() {
    if (!edit) return;
    const f = edit.f;
    const body = { name: f.name, shortName: f.shortName, domains: f.domains.split(/[\s,]+/).filter(Boolean), theme: { logo: f.logo, cmsAccent: f.cmsAccent }, demo: f.demo, ...(edit.mode === 'edit' ? { active: f.active } : { id: f.id }) };
    setBusy('form');
    try {
      const r = await adminFetch<T>(edit.mode === 'new' ? '/admin/platform/tenants' : `/admin/platform/tenants/${f.id}`, { method: edit.mode === 'new' ? 'POST' : 'PATCH', body: JSON.stringify(body) });
      setList((l) => (edit.mode === 'new' ? [...(l ?? []), r] : l!.map((x) => (x.id === r.id ? r : x))));
      toast.ok(edit.mode === 'new' ? `Institucija ${r.shortName} je kreirana` : 'Izmjene su spremljene');
      setEdit(null);
    } catch (x: any) { toast.err(x.message); } finally { setBusy(null); }
  }
  async function setMaintenance(t: T) {
    const on = !t.maintenance;
    if (on && !confirm(`Uključiti „U izradi“ za ${t.shortName}? Portal i CMS tada vidi samo administrator platforme; ostali korisnici se odjavljuju iz CMS-a.`)) return;
    setBusy(`${t.id}:izrada`);
    try {
      const r = await adminFetch<T>(`/admin/platform/tenants/${t.id}`, { method: 'PATCH', body: JSON.stringify({ maintenance: on }) });
      setList((l) => l!.map((x) => (x.id === t.id ? { ...x, maintenance: r.maintenance } : x)));
      toast.ok(on ? `${t.shortName}: portal i CMS su u izradi` : `${t.shortName}: portal i CMS su otvoreni svima`);
    } catch (x: any) { toast.err(x.message); } finally { setBusy(null); }
  }

  async function remove() {
    if (!del) return;
    setBusy('delete');
    try {
      await adminFetch(`/admin/platform/tenants/${del.t.id}`, { method: 'DELETE', body: JSON.stringify({ confirm: del.typed.trim() }) });
      setList((l) => l!.filter((x) => x.id !== del.t.id));
      toast.ok(`Institucija ${del.t.shortName} je obrisana`);
      setDel(null);
    } catch (x: any) { toast.err(x.message); } finally { setBusy(null); }
  }
  const open = (t?: T) => setEdit(t
    ? { mode: 'edit', f: { id: t.id, name: t.name, shortName: t.shortName, domains: t.domains.join('\n'), logo: t.theme.logo ?? '', cmsAccent: t.theme.cmsAccent ?? '', demo: t.demo, active: t.active } }
    : { mode: 'new', f: { ...empty } });
  const setF = (k: keyof Form, v: any) => setEdit((e) => (e ? { ...e, f: { ...e.f, [k]: v } } : e));

  if (err || (me && !me.platformAdmin)) {
    const mfa = err?.code === 'PLATFORM_MFA_REQUIRED';
    return (
      <div>
        <PageTitle kicker="Administracija" title="Institucije i moduli" />
        <Card>
          <EmptyState icon={Lock01} title={mfa ? 'Potrebna je dvofaktorska prijava' : 'Samo administrator platforme'}
            action={mfa ? <Link href="/admin/sigurnost" className={btnPrimary}>Sigurnost naloga</Link> : undefined}>
            {mfa ? 'Upravljanje institucijama traži prijavu potvrđenu drugim faktorom. Uključite ga, odjavite se i prijavite ponovo.' : err?.message ?? 'Ovu stranicu vidi samo administrator platforme. Dodjeljuje se na serveru, ne iz CMS-a.'}
          </EmptyState>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <PageTitle kicker="Administracija" title="Institucije i moduli">
        <button type="button" className={btnPrimary} onClick={() => open()}><Plus />Nova institucija</button>
      </PageTitle>
      <p className="mb-6 max-w-[720px] text-[14px] leading-5 text-[#525252]">Svaka institucija ima svoje podatke, domenu i izgled, a module bira iz zajedničkog kataloga. Isključen modul nestaje iz menija i portala, ali podaci ostaju sačuvani.</p>

      {!list ? <div className="h-64 animate-pulse rounded-[12px] bg-[#f5f5f5]" /> : (
        <div className="space-y-6">
          {list.map((t) => (
            <Card key={t.id}>
              <CardHeader
                title={t.name}
                badge={<span className="flex flex-wrap gap-1.5"><Badge tone="gray">{t.id}</Badge>{t.demo && <Badge tone="warning">DEMO</Badge>}{!t.active && <Badge tone="error" dot>Neaktivna</Badge>}</span>}
                description={`${t.domains.length ? t.domains.join(', ') : 'Bez domene'} · ${t.counts.users} korisnika · ${t.counts.posts} objava`}
                actions={<span className="btn-row flex gap-2">
                  {t.demo && t.id !== me?.tenant?.id && <button type="button" className={btnSecondary} onClick={() => setDel({ t, typed: '' })}><Trash01 />Obriši</button>}
                  <button type="button" className={btnSecondary} onClick={() => open(t)}><Edit05 />Uredi</button>
                </span>}
              />
              <div className={`flex items-start gap-3 border-b border-[#e5e5e5] px-4 py-3 md:px-6 ${t.maintenance ? 'bg-[#fffaeb]' : ''}`}>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] leading-5 font-semibold text-[#404040]">U izradi {t.maintenance && <Badge tone="warning" dot>Uključeno</Badge>}</p>
                  <p className="text-[12px] leading-[18px] text-[#525252]">{t.maintenance ? 'Posjetioci vide stranicu „U izradi“; portal i CMS vidi samo administrator platforme.' : 'Portal i CMS su otvoreni svima. Uključite dok institucija priprema sadržaj.'}</p>
                </div>
                <Switch on={!!t.maintenance} disabled={busy === `${t.id}:izrada`} label={`U izradi: ${t.shortName}`} onChange={() => setMaintenance(t)} />
              </div>
              <div className="grid gap-6 p-4 md:p-6 lg:grid-cols-2">
                {KINDS.map(([kind, title, sub]) => {
                  const defs = catalog.filter((d) => d.kind === kind);
                  if (!defs.length) return null;
                  return (
                    <section key={kind}>
                      <h3 className="text-[14px] leading-5 font-semibold text-[#171717]">{title}</h3>
                      <p className="mb-2 text-[12px] leading-[18px] text-[#737373]">{sub}</p>
                      <ul className="divide-y divide-[#e5e5e5] rounded-[12px] ring-1 ring-[#e5e5e5]">
                        {defs.map((d) => {
                          const on = t.features.includes(d.key);
                          return (
                            <li key={d.key} className="flex items-start gap-3 px-4 py-3">
                              <div className="min-w-0 flex-1">
                                <p className="text-[14px] leading-5 font-semibold text-[#404040]">{d.label}{d.owner && <span className="ml-2 font-normal text-[#737373]">({d.owner})</span>}</p>
                                <p className="text-[12px] leading-[18px] text-[#525252]">{d.description}</p>
                                {d.requires.length > 0 && <p className="text-[12px] leading-[18px] text-[#737373]">Traži: {d.requires.map((r) => labels[r] ?? r).join(', ')}</p>}
                              </div>
                              <Switch on={on} disabled={kind === 'jezgro' || busy === `${t.id}:${d.key}`} label={`${d.label} za ${t.shortName}`} onChange={() => toggle(t, d)} />
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                  );
                })}
              </div>
            </Card>
          ))}
          {list.length === 0 && <Card><EmptyState icon={Server01} title="Nema institucija" /></Card>}
        </div>
      )}

      {del && (
        <Drawer title={`Obriši: ${del.t.name}`} sub="Brisanje se ne može vratiti." onClose={() => setDel(null)}
          footer={<><button type="button" className={btnSecondary} onClick={() => setDel(null)}>Odustani</button><button type="button" className={btnDanger} disabled={busy === 'delete' || del.typed.trim() !== del.t.id} onClick={remove}><Trash01 />{busy === 'delete' ? 'Brisanje…' : 'Obriši instituciju'}</button></>}>
          <div className="rounded-[12px] bg-[#fef3f2] p-4 text-[14px] leading-5 text-[#912018] ring-1 ring-[#fecdca]">
            Brišu se svi podaci ove demo institucije: korisnici, objave, dokumenti, registri, predmeti, linije i ostalo ({del.t.counts.users} korisnika, {del.t.counts.posts} objava). Domene se oslobađaju.
          </div>
          <p className="text-[14px] leading-5 text-[#525252]">Dnevnik radnji ostaje sačuvan radi revizije, pa oznaka <strong>{del.t.id}</strong> ostaje zauzeta. Stvarne institucije se ne brišu nego deaktiviraju.</p>
          <Field label={`Za potvrdu upišite oznaku: ${del.t.id}`} required><input className={input} value={del.typed} onChange={(e) => setDel({ ...del, typed: e.target.value })} autoComplete="off" /></Field>
        </Drawer>
      )}

      {edit && (
        <Drawer title={edit.mode === 'new' ? 'Nova institucija' : `Uredi: ${edit.f.shortName}`} sub="Moduli se uključuju na kartici institucije." onClose={() => setEdit(null)}
          footer={<><button type="button" className={btnSecondary} onClick={() => setEdit(null)}>Odustani</button><button type="button" className={btnPrimary} disabled={busy === 'form'} onClick={save}>{busy === 'form' ? 'Spremanje…' : edit.mode === 'new' ? 'Kreiraj' : 'Spremi'}</button></>}>
          {edit.mode === 'new' && <Field label="Oznaka" hint="Mala slova, brojevi i crtice; ne mijenja se kasnije (npr. mpsv)." required><input className={input} value={edit.f.id} onChange={(e) => setF('id', e.target.value.toLowerCase())} placeholder="mpsv" /></Field>}
          <Field label="Puni naziv" required><input className={input} value={edit.f.name} onChange={(e) => setF('name', e.target.value)} placeholder="Ministarstvo … HNK" /></Field>
          <Field label="Kratki naziv" required><input className={input} value={edit.f.shortName} onChange={(e) => setF('shortName', e.target.value)} placeholder="MPŠV HNK" /></Field>
          <Field label="Domene" hint="Jedna po redu. Domena se dodaje i na Renderu, a DNS podešava vlasnik domene."><textarea className={input} rows={3} value={edit.f.domains} onChange={(e) => setF('domains', e.target.value)} placeholder="mpsv.hnzk.ba" /></Field>
          <Field label="Logo" hint="Putanja na portalu (/…) ili https adresa; prazno = logo MTTO."><input className={input} value={edit.f.logo} onChange={(e) => setF('logo', e.target.value)} placeholder="/api/media/…/logo.svg" /></Field>
          <Field label="Boja CMS-a" hint="Zadana boja za korisnike institucije; korisnik je može promijeniti za sebe.">
            <select className={input} value={edit.f.cmsAccent} onChange={(e) => setF('cmsAccent', e.target.value)}>{ACCENTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </Field>
          <label className="flex items-start gap-3 text-[14px] leading-5 text-[#404040]"><input type="checkbox" className="mt-0.5 size-4 accent-[var(--br-600)]" checked={edit.f.demo} onChange={(e) => setF('demo', e.target.checked)} /><span><span className="font-semibold">Demo institucija</span><br /><span className="text-[#525252]">Označena kao DEMO u CMS-u; za prezentacije, bez stvarnih podataka.</span></span></label>
          {edit.mode === 'edit' && <label className="flex items-start gap-3 text-[14px] leading-5 text-[#404040]"><input type="checkbox" className="mt-0.5 size-4 accent-[var(--br-600)]" checked={edit.f.active} onChange={(e) => setF('active', e.target.checked)} /><span><span className="font-semibold">Aktivna</span><br /><span className="text-[#525252]">Neaktivna institucija nema portal ni prijavu; podaci ostaju.</span></span></label>}
        </Drawer>
      )}
    </div>
  );
}
