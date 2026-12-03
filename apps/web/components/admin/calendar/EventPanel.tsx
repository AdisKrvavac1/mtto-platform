'use client';
// Bočni panel stavke kalendara: pregled s radnjama ili obrazac (novi / uređivanje), s dijeljenjem među korisnicima.
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { adminFetch, getUser } from '@/lib/adminApi';
import { Avatar, Badge, Field, btnPrimary, btnSecondary, btnTertiary, iconBtn, input } from '@/components/admin/ui';
import { Archive, Calendar, Copy01, Download01, Edit01, LinkExternal01, Lock01, LogOut01, MarkerPin01, Trash01, Users01, XClose } from '@untitledui/icons';
import { KINDS, REPEAT, TONE, hm, longDate, sameDay, ymd, type CalEvent, type Kind, type Participant, type Person, type Repeat } from './model';

type Toast = { ok: (m: string) => void; err: (m: string) => void };
type Draft = { title: string; kind: Kind; allDay: boolean; date: string; start: string; endDate: string; end: string; location: string; description: string; link: string; visibility: 'PRIVATNO' | 'JAVNO'; participants: Participant[]; notify: boolean; repeat: Repeat; until: string };

export function draftFrom(e: Partial<CalEvent> & { startsAt: string; endsAt: string }): Draft {
  const s = new Date(e.startsAt); const en = new Date(e.endsAt);
  return { title: e.title ?? '', kind: e.kind ?? 'DOGADJAJ', allDay: !!e.allDay, date: ymd(s), start: hm(s), endDate: ymd(en), end: hm(en), location: e.location ?? '', description: e.description ?? '', link: e.link ?? '', visibility: e.visibility ?? 'PRIVATNO', participants: (e.participants ?? []).map((p) => ({ userId: p.userId, canEdit: p.canEdit })), notify: true, repeat: e.repeat ?? 'NE', until: e.repeatUntil ? ymd(new Date(e.repeatUntil)) : '' };
}

function toBody(d: Draft) {
  const [y, m, dd] = d.date.split('-').map(Number); const [y2, m2, d2] = d.endDate.split('-').map(Number);
  const [h, mi] = d.start.split(':').map(Number); const [h2, mi2] = d.end.split(':').map(Number);
  const startsAt = d.allDay ? new Date(y, m - 1, dd) : new Date(y, m - 1, dd, h, mi);
  const endsAt = d.allDay ? new Date(y2, m2 - 1, d2, 23, 59) : new Date(y2, m2 - 1, d2, h2, mi2);
  return { title: d.title, kind: d.kind, allDay: d.allDay, startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString(), location: d.location, description: d.description, link: d.link, visibility: d.visibility, participants: d.participants, notify: d.notify, repeat: d.repeat, repeatUntil: d.repeat !== 'NE' && d.until ? (() => { const [a, b, c] = d.until.split('-').map(Number); return new Date(a, b - 1, c, 23, 59).toISOString(); })() : null };
}

export function when(e: CalEvent) {
  const s = new Date(e.startsAt); const en = new Date(e.endsAt);
  if (e.allDay) return sameDay(s, en) ? `${longDate(s)}, cijeli dan` : `${longDate(s)} – ${longDate(en)}`;
  if (+s === +en) return `${longDate(s)} u ${hm(s)}`;
  return sameDay(s, en) ? `${longDate(s)}, ${hm(s)} – ${hm(en)}` : `${longDate(s)} ${hm(s)} – ${longDate(en)} ${hm(en)}`;
}

export default function EventPanel({ event, draft: initial, people, canWrite, onClose, onChanged, toast }: {
  event: CalEvent | null; draft: Draft | null; people: Person[]; canWrite: boolean; onClose: () => void; onChanged: (e?: CalEvent | null) => void; toast: Toast;
}) {
  const [edit, setEdit] = useState<Draft | null>(initial);
  const [busy, setBusy] = useState(false);
  const [who, setWho] = useState('');
  const me = getUser();
  const e = event;
  const sys = !!e?.source;
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setEdit((x) => (x ? { ...x, [k]: v } : x));
  const candidates = useMemo(() => people.filter((p) => p.id !== (e?.ownerId ?? me?.id) && !edit?.participants.some((x) => x.userId === p.id) && (!who || `${p.name} ${p.email}`.toLowerCase().includes(who.toLowerCase()))).slice(0, 6), [people, edit, who, e, me]);
  const person = (id: string) => people.find((p) => p.id === id);
  const ownerOrNew = !e || e.my?.owner || (me?.role === 'ADMIN' && e.visibility === 'JAVNO');

  async function act(fn: () => Promise<any>, ok: string, close = false) {
    setBusy(true);
    try { const r = await fn(); toast.ok(ok); onChanged(close ? null : r); if (close) onClose(); } catch (x: any) { toast.err(x.message); } finally { setBusy(false); }
  }
  async function save(ev: React.FormEvent) {
    ev.preventDefault(); if (!edit) return;
    const body = toBody(edit);
    if (new Date(body.endsAt) < new Date(body.startsAt)) { toast.err('Kraj ne može biti prije početka.'); return; }
    await act(async () => {
      const r = await adminFetch<CalEvent>(e ? `/admin/calendar/events/${e.id}` : '/admin/calendar/events', { method: e ? 'PATCH' : 'POST', body: JSON.stringify(body) });
      setEdit(null); return r;
    }, e ? 'Spremljeno' : 'Dodano u kalendar');
  }

  const t = e ? TONE[e.kind] : TONE[edit?.kind ?? 'DOGADJAJ'];
  return (
    <>
      <div className="fixed inset-0 z-[55] bg-[#0a0d12]/70 backdrop-blur-[2px]" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-labelledby="cal-dlg" className="fixed inset-y-0 right-0 z-[56] flex w-full max-w-[520px] flex-col bg-white shadow-[0_24px_48px_-12px_rgba(10,13,18,0.18)]">
        <div className="flex items-start justify-between gap-4 border-b border-[#e5e5e5] px-4 py-5 md:px-6">
          <div className="flex min-w-0 items-start gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-[10px] ring-1 ring-inset" style={{ background: t.bg, color: t.title, boxShadow: `inset 0 0 0 1px ${t.border}` }}><Calendar size={24} /></span>
            <div className="min-w-0">
              <h2 id="cal-dlg" className="text-[18px] leading-7 font-semibold text-[#171717]">{edit ? (e ? 'Uredi stavku' : 'Nova stavka u kalendaru') : e?.title}</h2>
              {!edit && e && <p className="text-[14px] text-[#525252]">{when(e)}</p>}
              {edit && <p className="text-[14px] text-[#525252]">Vidljivo samo u CMS-u, ne na javnom portalu.</p>}
            </div>
          </div>
          <button type="button" className={iconBtn} onClick={onClose} aria-label="Zatvori"><XClose /></button>
        </div>

        {!edit && e && (
          <div className="flex-1 space-y-6 overflow-y-auto px-4 py-6 md:px-6">
            <div className="flex flex-wrap gap-2">
              <Badge tone="gray"><span className="mr-1.5 size-2 rounded-full" style={{ background: t.dot }} />{KINDS[e.kind]}</Badge>
              {sys ? <Badge tone="gray">{e.source}</Badge> : e.visibility === 'JAVNO' ? <Badge tone="brand"><Users01 size={12} className="mr-1" />Svi u CMS-u</Badge> : <Badge tone="gray"><Lock01 size={12} className="mr-1" />Privatno</Badge>}
              {e.archived && <Badge tone="warning">Arhivirano</Badge>}
              {e.repeat && e.repeat !== 'NE' && <Badge tone="gray">{REPEAT[e.repeat]}{e.repeatUntil ? ` do ${longDate(new Date(e.repeatUntil))}` : ''}</Badge>}
            </div>
            {e.location && <p className="flex items-start gap-2 text-[14px] text-[#404040]"><MarkerPin01 size={20} className="shrink-0 text-[#a3a3a3]" />{e.location}</p>}
            {e.description && <p className="whitespace-pre-wrap text-[14px] leading-5 text-[#404040]">{e.description}</p>}
            {e.link && <Link href={e.link} className={`${btnSecondary} w-fit`} target={e.link.startsWith('http') ? '_blank' : undefined}><LinkExternal01 />{sys ? 'Otvori izvor' : 'Otvori link'}</Link>}
            {!sys && <a href={`/api/admin/calendar/events/${e.id}.ics`} className={`${btnSecondary} w-fit`}><Download01 />Dodaj u Outlook / Google (.ics)</a>}
            {sys && <p className="rounded-[8px] bg-[#fafafa] p-3 text-[14px] leading-5 text-[#525252]">Ova stavka dolazi iz {e.source?.toLowerCase().includes('poziv') ? 'javnih poziva' : e.source?.toLowerCase().includes('konsult') ? 'javnih konsultacija' : 'objava'} i mijenja se tamo.</p>}
            {!sys && (
              <div>
                <p className="text-[14px] font-semibold text-[#171717]">Učesnici</p>
                <ul className="mt-3 space-y-3">
                  <li className="flex items-center gap-3"><Avatar name={e.ownerName || '?'} size={32} /><span className="min-w-0 flex-1 text-[14px]"><span className="block font-medium text-[#171717]">{e.ownerName}</span><span className="text-[#525252]">Organizator</span></span></li>
                  {(e.participants ?? []).map((p) => <li key={p.userId} className="flex items-center gap-3"><Avatar name={p.name || '?'} size={32} /><span className="min-w-0 flex-1 text-[14px]"><span className="block truncate font-medium text-[#171717]">{p.name}</span><span className="block truncate text-[#525252]">{p.email}</span></span><Badge tone={p.canEdit ? 'brand' : 'gray'}>{p.canEdit ? 'Uređuje' : 'Pregled'}</Badge></li>)}
                </ul>
              </div>
            )}
          </div>
        )}

        {edit && (
          <form id="cal-form" onSubmit={save} className="flex-1 space-y-5 overflow-y-auto px-4 py-6 md:px-6">
            <Field label="Naziv" required><input required autoFocus className={input} value={edit.title} onChange={(x) => set('title', x.target.value)} placeholder="npr. Sastanak s turističkim zajednicama" /></Field>
            <Field label="Vrsta">
              <div className="flex flex-wrap gap-2">
                {(Object.keys(KINDS) as Kind[]).map((k) => (
                  <button key={k} type="button" onClick={() => set('kind', k)} aria-pressed={edit.kind === k}
                    className={`flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-[14px] font-medium ring-1 ring-inset ${edit.kind === k ? 'ring-2' : 'ring-[#d4d4d4] text-[#404040] hover:bg-[#fafafa]'}`}
                    style={edit.kind === k ? { background: TONE[k].bg, color: TONE[k].title, boxShadow: `inset 0 0 0 2px ${TONE[k].border}` } : undefined}>
                    <span className="size-2 rounded-full" style={{ background: TONE[k].dot }} />{KINDS[k]}
                  </button>
                ))}
              </div>
            </Field>
            <label className="flex items-center gap-3 text-[14px] font-medium text-[#404040]"><input type="checkbox" className="size-4 accent-[var(--br-600)]" checked={edit.allDay} onChange={(x) => set('allDay', x.target.checked)} />Cijeli dan</label>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Početak"><input type="date" required className={input} value={edit.date} onChange={(x) => { const v = x.target.value; setEdit((d) => d && ({ ...d, date: v, endDate: d.endDate < v ? v : d.endDate })); }} /></Field>
              {!edit.allDay ? <Field label="Vrijeme"><input type="time" required className={input} value={edit.start} onChange={(x) => set('start', x.target.value)} /></Field> : <span />}
              <Field label="Kraj"><input type="date" required min={edit.date} className={input} value={edit.endDate} onChange={(x) => set('endDate', x.target.value)} /></Field>
              {!edit.allDay ? <Field label="Vrijeme"><input type="time" required className={input} value={edit.end} onChange={(x) => set('end', x.target.value)} /></Field> : <span />}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Ponavljanje"><select className={input} value={edit.repeat} onChange={(x) => set('repeat', x.target.value as Repeat)}>{(Object.keys(REPEAT) as Repeat[]).map((r) => <option key={r} value={r}>{REPEAT[r]}</option>)}</select></Field>
              {edit.repeat !== 'NE' ? <Field label="Do (uključivo)" hint="Prazno = bez kraja"><input type="date" min={edit.date} className={input} value={edit.until} onChange={(x) => set('until', x.target.value)} /></Field> : <span />}
            </div>
            <Field label="Mjesto"><input className={input} value={edit.location} onChange={(x) => set('location', x.target.value)} placeholder="Sala, adresa ili online" /></Field>
            <Field label="Opis / napomena"><textarea rows={4} className={input} value={edit.description} onChange={(x) => set('description', x.target.value)} /></Field>
            <Field label="Link" hint="Npr. /admin/objave/… ili https://…"><input className={input} value={edit.link} onChange={(x) => set('link', x.target.value)} /></Field>

            {ownerOrNew && (
              <>
                <Field label="Ko vidi">
                  <div className="grid gap-2 sm:grid-cols-2">
                    {([['PRIVATNO', 'Ja i pozvani', Lock01], ['JAVNO', 'Svi korisnici CMS-a', Users01]] as const).map(([v, l, I]) => (
                      <label key={v} className={`flex cursor-pointer items-center gap-2 rounded-[8px] p-3 text-[14px] ring-1 ring-inset ${edit.visibility === v ? 'bg-[var(--br-50)] ring-2 ring-[var(--br-600)]' : 'ring-[#e5e5e5] hover:bg-[#fafafa]'}`}>
                        <input type="radio" name="vis" className="accent-[var(--br-600)]" checked={edit.visibility === v} onChange={() => set('visibility', v)} /><I size={16} className="text-[#737373]" />{l}
                      </label>
                    ))}
                  </div>
                </Field>
                <div>
                  <p className="text-[14px] font-medium text-[#404040]">Pozvani korisnici</p>
                  <ul className="mt-2 space-y-2">
                    {edit.participants.map((p) => { const u = person(p.userId); return (
                      <li key={p.userId} className="flex items-center gap-3 rounded-[8px] p-2 ring-1 ring-inset ring-[#e5e5e5]">
                        <Avatar name={u?.name ?? '?'} size={32} />
                        <span className="min-w-0 flex-1 text-[14px]"><span className="block truncate font-medium text-[#171717]">{u?.name ?? 'Korisnik'}</span><span className="block truncate text-[#525252]">{u?.email}</span></span>
                        <select aria-label={`Pravo: ${u?.name}`} className="h-9 rounded-[8px] border border-[#d4d4d4] bg-white px-2 text-[14px]" value={p.canEdit ? '1' : '0'} onChange={(x) => set('participants', edit.participants.map((q) => (q.userId === p.userId ? { ...q, canEdit: x.target.value === '1' } : q)))}><option value="0">Pregled</option><option value="1">Uređuje</option></select>
                        <button type="button" className={iconBtn} aria-label={`Ukloni: ${u?.name}`} onClick={() => set('participants', edit.participants.filter((q) => q.userId !== p.userId))}><XClose /></button>
                      </li>); })}
                  </ul>
                  <input className={`${input} mt-2`} value={who} onChange={(x) => setWho(x.target.value)} placeholder="Dodaj korisnika: ime ili e-mail" aria-label="Pretraga korisnika" />
                  {(who || edit.participants.length === 0) && candidates.length > 0 && (
                    <ul className="mt-1 rounded-[8px] ring-1 ring-inset ring-[#e5e5e5]">
                      {candidates.map((p) => <li key={p.id}><button type="button" onClick={() => { set('participants', [...edit.participants, { userId: p.id, canEdit: false }]); setWho(''); }} className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-[#fafafa]"><Avatar name={p.name} size={24} /><span className="min-w-0 flex-1 truncate text-[14px] text-[#171717]">{p.name}</span><span className="truncate text-[12px] text-[#737373]">{p.email}</span></button></li>)}
                    </ul>
                  )}
                  {edit.participants.length > 0 && <label className="mt-3 flex items-center gap-3 text-[14px] text-[#404040]"><input type="checkbox" className="size-4 accent-[var(--br-600)]" checked={edit.notify} onChange={(x) => set('notify', x.target.checked)} />Pošalji novim pozvanima e-mail</label>}
                </div>
              </>
            )}
          </form>
        )}

        <div className="btn-row flex flex-wrap items-center justify-end gap-2 border-t border-[#e5e5e5] px-4 py-4 md:px-6">
          {edit ? (
            <>
              <button type="button" className={btnSecondary} onClick={() => (e ? setEdit(null) : onClose())}>Odustani</button>
              <button form="cal-form" className={btnPrimary} disabled={busy}>{busy ? 'Spremanje…' : e ? 'Spremi' : 'Dodaj'}</button>
            </>
          ) : e && !sys ? (
            <>
              {e.my?.canDelete && <button type="button" className={`${btnTertiary} mr-auto !text-[#b42318]`} disabled={busy} onClick={() => { if (confirm(`Obrisati „${e.title}“? Pozvani ga više neće vidjeti.`)) act(() => adminFetch(`/admin/calendar/events/${e.id}`, { method: 'DELETE' }), 'Obrisano', true); }}><Trash01 />Obriši</button>}
              {e.my?.guest && !e.my.owner && <button type="button" className={`${btnTertiary} mr-auto`} disabled={busy} onClick={() => act(() => adminFetch(`/admin/calendar/events/${e.id}/leave`, { method: 'POST' }), 'Uklonjeni ste sa stavke', true)}><LogOut01 />Napusti</button>}
              {canWrite && <button type="button" className={btnSecondary} disabled={busy} onClick={() => act(() => adminFetch(`/admin/calendar/events/${e.id}/duplicate`, { method: 'POST', body: JSON.stringify({}) }), 'Kopirano na isti dan sljedeće sedmice')}><Copy01 />Kopiraj +7 dana</button>}
              {e.my?.canEdit && <button type="button" className={btnSecondary} disabled={busy} onClick={() => act(() => adminFetch(`/admin/calendar/events/${e.id}/archive`, { method: 'POST', body: JSON.stringify({ archived: !e.archived }) }), e.archived ? 'Vraćeno iz arhive' : 'Arhivirano')}><Archive />{e.archived ? 'Vrati' : 'Arhiviraj'}</button>}
              {e.my?.canEdit && <button type="button" className={btnPrimary} onClick={() => setEdit(draftFrom(e))}><Edit01 />Uredi</button>}
            </>
          ) : <button type="button" className={btnSecondary} onClick={onClose}>Zatvori</button>}
        </div>
      </div>
    </>
  );
}
