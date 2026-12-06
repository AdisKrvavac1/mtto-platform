'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { adminFetch, getUser, inMySectors, useCan, useSectors } from '@/lib/adminApi';
import { dateTime } from '@/lib/format';
import { Avatar, Badge, FormField, PageTitle, Panel, StatusChip, Switch, Tabs, btnPrimary, btnSecondary, btnSm, btnTertiary, iconBtn, input, useToast } from '@/components/admin/ui';
import { ArrowRight, AlertTriangle, Archive, ClockRewind, FlipBackward, Send01, Bold01, Calendar, CheckCircle, Clock, Download01, Edit01, Eye, Globe01, Heading01, Heading02, Image01, Italic01, LinkExternal01, Link01, Lock01, Paperclip, Dotpoints01, List, MessageTextSquare01, Save01, ShieldTick, Strikethrough01, Table, Trash01, UploadCloud02, XClose, File06 } from '@untitledui/icons';
import { fileSize } from '@/lib/format';
const RichEditor = dynamic(() => import('./RichEditor'), { ssr: false, loading: () => <div className="h-[440px] animate-pulse bg-cm-pov2" /> });

type Post = {
  id?: string; slug?: string; type: string; category: string; title: string; excerpt: string; body: string; coverImage: string | null;
  status: string; publishedAt: string | null; deadline: string | null; formUrl: string | null; authorName?: string;
  unpublishAt?: string | null; reviewNote?: string | null; withdrawnReason?: string | null; submittedAt?: string | null;
  createdBy?: string | null; submittedBy?: string | null; version?: number; fourEyes?: boolean;
  documents?: { id: string; title: string; fileName: string; size: number; docType: string }[];
  translations?: { en?: { title?: string; excerpt?: string; body?: string } };
  pinnedUntil?: string | null; notify?: boolean;
};
type Ver = { version: number; status: string; userName: string; note: string | null; createdAt: string };
type Wf = 'submit' | 'return' | 'publish' | 'schedule' | 'withdraw' | 'draft';
const LIVE = ['OBJAVLJENO', 'ZAKAZANO'];
const FIELD_LABEL: Record<string, string> = { title: 'Naslov', excerpt: 'Sažetak', body: 'Tekst', type: 'Vrsta', category: 'Resor', coverImage: 'Naslovna fotografija', publishedAt: 'Datum objave', deadline: 'Rok za prijave', formUrl: 'Link na prijavu', unpublishAt: 'Automatsko povlačenje' };

/** Razlika po redovima (LCS) za poređenje verzija teksta. */
function diffLines(a: string, b: string): { t: ' ' | '-' | '+'; s: string }[] {
  const A = a.split('\n'), B = b.split('\n');
  const m = A.length, n = B.length;
  const L = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out: { t: ' ' | '-' | '+'; s: string }[] = [];
  let i = 0, j = 0;
  while (i < m && j < n) {
    if (A[i] === B[j]) { out.push({ t: ' ', s: A[i] }); i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) out.push({ t: '-', s: A[i++] });
    else out.push({ t: '+', s: B[j++] });
  }
  while (i < m) out.push({ t: '-', s: A[i++] });
  while (j < n) out.push({ t: '+', s: B[j++] });
  return out;
}

const EMPTY: Post = { type: 'VIJEST', category: 'Turizam', title: '', excerpt: '', body: '', coverImage: null, status: 'NACRT', publishedAt: null, deadline: null, formUrl: null, documents: [] };

function toLocal(d: string | null) {
  if (!d) return '';
  const x = new Date(d);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}T${pad(x.getHours())}:${pad(x.getMinutes())}`;
}

export default function PostEditor({ id }: { id?: string }) {
  const router = useRouter();
  const [p, setP] = useState<Post>(EMPTY);
  const [loaded, setLoaded] = useState(!id);
  const [busy, setBusy] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const toast = useToast();
  const canPublishRole = useCan('objave', 'publish');
  const sectorList = useSectors();
  const canDelete = useCan('objave', 'delete');
  const [dirty, setDirty] = useState(false);
  const [dialog, setDialog] = useState<null | { action: Wf; title: string; label: string; required: boolean; placeholder: string }>(null);
  const [note, setNote] = useState('');
  const [versions, setVersions] = useState<Ver[]>([]);
  const [compare, setCompare] = useState<null | { v: Ver; snap: Record<string, any> }>(null);
  const me = typeof window !== 'undefined' ? getUser()?.id : undefined;

  const loadVersions = (pid = p.id) => pid && adminFetch<Ver[]>(`/admin/posts/${pid}/versions`).then(setVersions).catch(() => {});
  useEffect(() => {
    const mine = getUser()?.sectors;
    if (!id && mine?.length && getUser()?.role !== 'ADMIN') setP((s) => ({ ...s, category: mine[0] }));
    if (!id) return;
    adminFetch<Post>(`/admin/posts/${id}`).then((x) => { setP(x); setLoaded(true); }).catch((e) => toast.err(e.message));
    loadVersions(id);
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = <K extends keyof Post>(k: K, v: Post[K]) => { setP((s) => ({ ...s, [k]: v })); setDirty(true); };
  // F2-06: izvornik (bs) ili prijevod na engleski
  const [editLang, setEditLang] = useState<'bs' | 'en'>('bs');
  const [autoOff, setAutoOff] = useState(false);
  const [pinOn, setPinOn] = useState(false);
  type TF = 'title' | 'excerpt' | 'body';
  const val = (f: TF) => (editLang === 'bs' ? p[f] : p.translations?.en?.[f] ?? '');
  const setVal = (f: TF, v: string) => {
    if (editLang === 'bs') return set(f, v);
    setP((s) => ({ ...s, translations: { ...s.translations, en: { ...s.translations?.en, [f]: v } } })); setDirty(true);
  };
  // F2-22: objava tuđeg sektora je samo za čitanje
  const outOfScope = !!p.id && !inMySectors(getUser(), p.category);
  const publisher = canPublishRole && !outOfScope;
  const locked = outOfScope || ((p.status === 'NA_ODOBRENJU' || LIVE.includes(p.status) || p.status === 'POVUCENO') && !publisher);
  const ownWork = !!me && (p.createdBy === me || p.submittedBy === me);
  const needsSecondPair = !!p.fourEyes && ownWork && getUser()?.role !== 'ADMIN';

  /** Sprema sadržaj (svaka izmjena postaje nova verzija). Vraća id objave ili null. */
  async function save(quiet = false): Promise<string | null> {
    if (!p.title.trim()) { toast.err('Naslov je obavezan'); return null; }
    setBusy(true);
    const body = {
      type: p.type, category: p.category, title: p.title, excerpt: p.excerpt, body: p.body, coverImage: p.coverImage ?? '',
      publishedAt: p.publishedAt, deadline: p.deadline, formUrl: p.formUrl ?? '', unpublishAt: p.unpublishAt ?? null,
      translations: p.translations ?? {}, pinnedUntil: p.pinnedUntil ?? null, notify: p.notify !== false,
    };
    try {
      let r: Post;
      if (p.id) {
        r = await adminFetch<Post>(`/admin/posts/${p.id}`, { method: 'PATCH', body: JSON.stringify(body) });
        setP((s) => ({ ...s, ...r, documents: s.documents, fourEyes: s.fourEyes }));
      } else {
        r = await adminFetch<Post>('/admin/posts', { method: 'POST', body: JSON.stringify(body) });
        setP((s) => ({ ...s, ...r }));
        window.history.replaceState(null, '', `/admin/objave/${r.id}`);
      }
      setDirty(false);
      setSavedAt(new Date().toLocaleTimeString('bs-BA', { hour: '2-digit', minute: '2-digit' }));
      if (!quiet) toast.ok('Sačuvano');
      loadVersions(r.id);
      return r.id!;
    } catch (e: any) {
      toast.err(e.message);
      return null;
    } finally {
      setBusy(false);
    }
  }

  /** Radnja uredničkog toka; nespremljene izmjene se prvo spreme. */
  async function act(action: Wf, extra: { note?: string; publishedAt?: string | null } = {}) {
    if (action === 'schedule' && (!p.publishedAt || new Date(p.publishedAt) <= new Date())) { toast.err('Odaberite budući datum i sat u kartici Objava'); return; }
    const pid = !p.id || (dirty && !locked) ? await save(true) : p.id;
    if (!pid) return;
    setBusy(true);
    try {
      const r = await adminFetch<Post>(`/admin/posts/${pid}/workflow`, { method: 'POST', body: JSON.stringify({ action, ...extra, publishedAt: action === 'schedule' ? p.publishedAt : undefined }) });
      setP((s) => ({ ...s, ...r, documents: s.documents, fourEyes: s.fourEyes }));
      setDialog(null); setNote('');
      loadVersions(pid);
      toast.ok({ submit: 'Poslano uredniku na odobrenje', return: 'Vraćeno autoru na doradu', publish: 'Objavljeno na portalu', schedule: 'Objava zakazana', withdraw: 'Povučeno s portala', draft: 'Vraćeno u nacrt' }[action]);
    } catch (e: any) {
      toast.err(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function openCompare(v: Ver) {
    if (!p.id) return;
    try {
      const r = await adminFetch<{ snapshot: Record<string, any> }>(`/admin/posts/${p.id}/versions/${v.version}`);
      setCompare({ v, snap: r.snapshot });
    } catch (e: any) { toast.err(e.message); }
  }
  async function restore(v: Ver) {
    if (!p.id || !confirm(`Vratiti sadržaj iz verzije ${v.version}? Trenutni sadržaj ostaje sačuvan kao prethodna verzija.`)) return;
    try {
      const r = await adminFetch<Post>(`/admin/posts/${p.id}/versions/${v.version}/restore`, { method: 'POST' });
      setP((s) => ({ ...s, ...r, documents: s.documents, fourEyes: s.fourEyes }));
      setCompare(null); setDirty(false); loadVersions();
      toast.ok(`Vraćen sadržaj iz verzije ${v.version}`);
    } catch (e: any) { toast.err(e.message); }
  }

  async function uploadImage(f: File): Promise<string | null> {
    const fd = new FormData();
    fd.append('file', f);
    try { return (await adminFetch<{ url: string }>('/admin/media', { method: 'POST', body: fd })).url; } catch (e: any) { toast.err(e.message); return null; }
  }

  /** Link za pregled prije objave (72 h), otvara se u novom tabu. */
  async function openPreview() {
    const pid = !p.id || (dirty && !locked) ? await save(true) : p.id;
    if (!pid) return;
    const w = window.open('about:blank', '_blank');
    try {
      const r = await adminFetch<{ url: string }>(`/admin/posts/${pid}/preview-link`, { method: 'POST' });
      if (w) w.location.href = r.url; else window.location.href = r.url;
    } catch (e: any) { w?.close(); toast.err(e.message); }
  }

  async function uploadCover(f: File) {
    const fd = new FormData();
    fd.append('file', f);
    try {
      const r = await adminFetch<{ url: string }>('/admin/media', { method: 'POST', body: fd });
      set('coverImage', r.url);
      toast.ok('Fotografija učitana');
    } catch (e: any) { toast.err(e.message); }
  }

  async function uploadDoc(f: File) {
    if (!p.id) { toast.err('Prvo sačuvajte objavu, pa dodajte priloge'); return; }
    const fd = new FormData();
    fd.append('file', f);
    fd.append('title', f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '));
    fd.append('docType', /obrazac/i.test(f.name) ? 'OBRAZAC' : 'OSTALO');
    fd.append('sector', p.category === 'Turizam' ? 'Turizam i ugostiteljstvo' : p.category);
    fd.append('postId', p.id);
    try {
      const d = await adminFetch<any>('/admin/documents', { method: 'POST', body: fd });
      setP((s) => ({ ...s, documents: [...(s.documents ?? []), d] }));
      toast.ok('Prilog dodan');
    } catch (e: any) { toast.err(e.message); }
  }

  async function removeDoc(docId: string) {
    try {
      await adminFetch(`/admin/documents/${docId}`, { method: 'DELETE' });
      setP((s) => ({ ...s, documents: (s.documents ?? []).filter((d) => d.id !== docId) }));
    } catch (e: any) { toast.err(e.message); }
  }

  async function remove() {
    if (!p.id || !confirm('Obrisati ovu objavu? Ova radnja se ne može poništiti.')) return;
    await adminFetch(`/admin/posts/${p.id}`, { method: 'DELETE' });
    router.replace('/admin/objave');
  }

  if (!loaded) return <div className="h-64 animate-pulse rounded-[12px] bg-cm-hover" />;
  const fileTone = (n: string) => /\.pdf$/i.test(n) ? ['PDF', 'bg-cm-er'] : /\.xlsx?$/i.test(n) ? ['XLS', 'bg-cm-ok'] : ['DOC', 'bg-cm-in'];
  const toggleRow = (label: string, Ico: any) => (
    <label className="flex items-center justify-between gap-3 text-[14px] text-cm-t3"><span className="flex items-center gap-2"><Ico size={16} className="text-cm-i2" />{label}</span><span className="relative inline-flex h-5 w-9 shrink-0 rounded-full bg-cm-hover ring-1 ring-inset ring-cm-ob"><span className="absolute left-0.5 top-0.5 size-4 rounded-full bg-cm-pov shadow-sm" /></span></label>
  );
  const CATLABEL: Record<string, string> = { Turizam: 'Turizam i ugostiteljstvo', 'Zaštita okoliša': 'Zaštita okoliša', Trgovina: 'Trgovina', 'Opće': 'Opće informacije' };

  const words = (val('body') || '').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  const STATE: Record<string, string> = { OBJAVLJENO: 'Na portalu', NACRT: 'Nije na portalu', VRACENO: 'Vraćeno autoru na doradu', NA_ODOBRENJU: 'Čeka odobrenje urednika', ZAKAZANO: `Zakazano za ${dateTime(p.publishedAt)}`, POVUCENO: 'Povučeno s portala' };
  const sectors = sectorList.length ? sectorList.filter((x) => x.active || x.key === p.category).map((x) => [x.key, x.name] as const) : Object.entries(CATLABEL);
  const primaryWorkflow = (['NACRT', 'VRACENO'].includes(p.status) && !outOfScope) || (publisher && ['NACRT', 'VRACENO', 'NA_ODOBRENJU', 'POVUCENO', 'ZAKAZANO'].includes(p.status));

  return (
    <>
      <PageTitle kicker={`Objave i vijesti › ${p.id ? 'Uređivanje postojeće objave' : 'Nova vijest, javni poziv ili saopćenje'}`} title={p.id ? 'Uredi objavu' : 'Nova objava'} />

      <div className="mb-[var(--cm-razmak-sekcija)] flex flex-wrap items-center gap-3">
        <span className="flex min-w-0 flex-1 items-center gap-2.5 text-[14px] leading-5 text-cm-t3"><StatusChip status={p.status} /><span className="truncate">{STATE[p.status] ?? ''}{p.version ? ` · verzija ${p.version}` : ''}</span></span>
        <div className="btn-row flex flex-wrap items-center gap-2.5">
        <button className={btnSecondary} type="button" disabled={busy} onClick={openPreview} title="Otvara stranicu kako će izgledati na portalu (link važi 72 sata i može se poslati na provjeru)"><Eye />Pregled</button>
        {!locked && <button className={primaryWorkflow ? btnSecondary : `${btnPrimary} order-last`} type="button" disabled={busy || (!!p.id && !dirty)} onClick={() => save()}><Save01 />{LIVE.includes(p.status) ? 'Spremi izmjene' : 'Spremi'}</button>}
        {/* autor (ili urednik kad važi pravilo četiri oka) šalje na odobrenje */}
        {['NACRT', 'VRACENO'].includes(p.status) && !outOfScope && (!publisher || needsSecondPair) && (
          <button className={btnPrimary} type="button" disabled={busy} onClick={() => act('submit')}><Send01 />Pošalji na odobrenje</button>
        )}
        {publisher && p.status === 'NA_ODOBRENJU' && (
          <button className={btnSecondary} type="button" disabled={busy} onClick={() => { setNote(''); setDialog({ action: 'return', title: 'Vrati autoru na doradu', label: 'Šta treba doraditi', required: true, placeholder: 'Npr. dodajte rok za prijave i kontakt osobu.' }); }}><FlipBackward />Vrati na doradu</button>
        )}
        {publisher && ['NACRT', 'VRACENO', 'NA_ODOBRENJU', 'POVUCENO', 'ZAKAZANO'].includes(p.status) && !needsSecondPair && (
          <div className="inline-flex">
            <button className={`${btnPrimary} rounded-r-none`} type="button" disabled={busy} onClick={() => act('publish')}><UploadCloud02 />{p.status === 'NA_ODOBRENJU' ? 'Odobri i objavi' : p.status === 'POVUCENO' ? 'Objavi ponovo' : p.status === 'ZAKAZANO' ? 'Objavi odmah' : 'Objavi'}</button>
            <button className={`${btnPrimary} rounded-l-none border-l border-l-white/20 !px-3`} type="button" title="Zakaži objavu za datum iz kartice Objava" aria-label="Zakaži objavu" disabled={busy} onClick={() => act('schedule')}><Clock /></button>
          </div>
        )}
        {publisher && LIVE.includes(p.status) && (
          <button className={btnSecondary} type="button" disabled={busy} onClick={() => { setNote(''); setDialog({ action: 'withdraw', title: 'Povuci objavu s portala', label: 'Razlog povlačenja', required: true, placeholder: 'Npr. pogrešan iznos u javnom pozivu; ispravljena verzija slijedi.' }); }}><Archive />Povuci</button>
        )}
        </div>
      </div>

      {outOfScope && (
        <div role="status" className="mb-6 flex items-start gap-3 rounded-[12px] bg-cm-pov2 p-4 ring-1 ring-inset ring-cm-ob"><Lock01 size={20} className="mt-0.5 shrink-0 text-cm-t3" /><p className="text-[14px] leading-5 text-cm-t2"><b className="font-semibold">Objava pripada sektoru „{sectorList.find((x) => x.key === p.category)?.name ?? p.category}”.</b> Možete je čitati; mijenjaju je i objavljuju urednici tog sektora.</p></div>
      )}
      {p.status === 'VRACENO' && p.reviewNote && (
        <div role="status" className="mb-6 flex items-start gap-3 rounded-[12px] bg-cm-er-bg p-4 ring-1 ring-inset ring-cm-er-ob"><AlertTriangle size={20} className="mt-0.5 shrink-0 text-cm-er" /><div><p className="text-[14px] font-semibold text-cm-er">Urednik je vratio objavu na doradu</p><p className="mt-1 text-[14px] leading-5 text-cm-er">{p.reviewNote}</p></div></div>
      )}
      {p.status === 'NA_ODOBRENJU' && (
        <div role="status" className="mb-6 flex items-start gap-3 rounded-[12px] bg-cm-up-bg p-4 ring-1 ring-inset ring-cm-up-ob"><Clock size={20} className="mt-0.5 shrink-0 text-cm-up" /><p className="text-[14px] leading-5 text-cm-up"><b className="font-semibold">Čeka odobrenje urednika</b>{p.submittedAt ? ` od ${dateTime(p.submittedAt)}` : ''}. {publisher ? (needsSecondPair ? 'Poslali ste je vi, pa je po pravilu četiri oka odobrava drugi urednik.' : 'Pregledajte sadržaj, pa je objavite ili vratite autoru s napomenom.') : 'Dok čeka, sadržaj se ne može mijenjati.'}</p></div>
      )}
      {p.status === 'POVUCENO' && (
        <div role="status" className="mb-6 flex items-start gap-3 rounded-[12px] bg-cm-pov2 p-4 ring-1 ring-inset ring-cm-ob"><Archive size={20} className="mt-0.5 shrink-0 text-cm-t3" /><p className="text-[14px] leading-5 text-cm-t2"><b className="font-semibold">Povučeno s portala.</b> {p.withdrawnReason}</p></div>
      )}
      {needsSecondPair && ['NACRT', 'VRACENO'].includes(p.status) && publisher && (
        <p className="mb-6 text-[14px] text-cm-t2">Uključeno je pravilo četiri oka: objavu koju napišete objavljuje drugi urednik.</p>
      )}

      <div className="grid grid-cols-1 items-start gap-[var(--cm-razmak-sekcija)] lg:grid-cols-[minmax(0,1fr)_328px]">
        <fieldset disabled={locked} className="flex min-w-0 flex-col gap-[var(--cm-razmak-sekcija)] disabled:opacity-90">
          <Panel title="Sadržaj">
            <Tabs<'bs' | 'en'> value={editLang} onChange={setEditLang} items={[{ value: 'bs', label: 'Bosanski / Hrvatski / Srpski' }, { value: 'en', label: <>English <Badge tone={p.translations?.en?.title ? 'brand' : 'gray'}>{p.translations?.en?.title ? 'preveden' : 'nema prijevoda'}</Badge></> }]} />
            <FormField label={editLang === 'en' ? 'Naslov (engleski)' : 'Naslov'} required={editLang === 'bs'} count={`${val('title').length}/140`}>
              <input id="post-title" className={input} maxLength={140} placeholder={editLang === 'en' ? 'Title in English' : 'Naslov vijesti ili javnog poziva'} lang={editLang} value={val('title')} onChange={(e) => setVal('title', e.target.value)} />
            </FormField>
            <FormField label={editLang === 'en' ? 'Sažetak (engleski)' : 'Sažetak'} count={`${val('excerpt').length}/260`}>
              <input id="post-lead" className={input} maxLength={260} placeholder="Kratki sažetak za naslovnu i društvene mreže" lang={editLang} value={val('excerpt')} onChange={(e) => setVal('excerpt', e.target.value)} />
            </FormField>
            <div className="overflow-hidden rounded-cm-k border border-cm-ob">
              <RichEditor key={editLang} value={val('body')} onChange={(html) => setVal('body', html)} docs={p.documents ?? []} onUpload={uploadImage} onError={(m) => toast.err(m)} disabled={locked} />
              <div className="flex flex-wrap justify-between gap-2 border-t border-cm-ob bg-cm-pov2 px-3 py-2 text-[12px] leading-[18px] text-cm-t2"><span>{words} {words % 10 === 1 && words % 100 !== 11 ? 'riječ' : 'riječi'} · {Math.max(1, Math.round(words / 200))} min čitanja</span><span>Portal čisti sadržaj pri prikazu; skripte i stilovi se ne prenose.</span></div>
            </div>
            <p className="flex items-center gap-1.5 text-[12px] leading-[18px] text-cm-t3">{savedAt ? <CheckCircle size={14} className="text-cm-ok" /> : null}{savedAt ? `Spremljeno u ${savedAt}` : p.id ? 'Učitano iz baze' : 'Nije spremljeno'}</p>
          </Panel>

          <Panel title="Naslovna fotografija" sub="Za zaglavlje članka i dijeljenje na društvenim mrežama, omjer 16:9. Maks. 5 MB.">
            <div className="overflow-hidden rounded-cm-k border border-cm-ob">
              {p.coverImage ? <img src={p.coverImage} alt="" className="aspect-[16/7] w-full object-cover" /> : (
                <label className="flex aspect-[16/6] cursor-pointer flex-col items-center justify-center gap-2 bg-cm-pov2 text-center text-[12px] leading-[18px] text-cm-t2 hover:bg-cm-hover">
                  <Image01 size={24} className="text-cm-i1" /><span><b className="font-semibold text-cm-tb">Kliknite za učitavanje</b> · JPG, PNG ili WEBP</span>
                  <input type="file" className="hidden" accept="image/jpeg,image/png,image/webp" onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadCover(f); e.target.value = ''; }} />
                </label>
              )}
              {p.coverImage && (
                <div className="flex justify-end gap-2 border-t border-cm-ob p-2.5">
                  <label className={`${btnSm} cursor-pointer border border-cm-obj bg-cm-pov text-cm-t1 hover:bg-cm-hover`}><Image01 />Zamijeni<input type="file" className="hidden" accept="image/jpeg,image/png,image/webp" onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadCover(f); e.target.value = ''; }} /></label>
                  <button className={`${btnSm} bg-cm-er text-white hover:opacity-90`} type="button" onClick={() => set('coverImage', null)}><Trash01 />Ukloni</button>
                </div>
              )}
            </div>
          </Panel>

          <Panel title={`Prilozi · ${(p.documents ?? []).length}`} sub="Obrasci i dokumentacija za preuzimanje." actions={
            <label className={`${btnTertiary} !h-auto !px-1 ${p.id ? 'cursor-pointer' : 'pointer-events-none opacity-50'}`}>Dodaj prilog<ArrowRight /><input type="file" className="hidden" disabled={!p.id} accept=".pdf,.doc,.docx,.xls,.xlsx" onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadDoc(f); e.target.value = ''; }} /></label>
          }>
            {!p.id && <p className="text-[14px] text-cm-t2">Prilozi se dodaju nakon prvog spremanja objave.</p>}
            {p.id && (p.documents ?? []).length === 0 && <p className="text-[14px] text-cm-t2">Nema priloženih dokumenata.</p>}
            {(p.documents ?? []).map((d) => {
              const [kind, bg] = fileTone(d.fileName);
              return (
                <div key={d.id} className="flex items-center gap-3 rounded-cm-k border border-cm-ob p-3">
                  <span className="relative flex h-10 w-8 shrink-0 items-end justify-center rounded-[4px] bg-cm-pov ring-1 ring-inset ring-cm-obj"><span className={`mb-1 rounded-[2px] px-0.5 text-[9px] font-bold leading-[12px] text-white ${bg}`}>{kind}</span></span>
                  <span className="min-w-0 flex-1"><b className="block truncate text-[14px] font-medium text-cm-t1">{d.title}</b><span className="text-[12px] text-cm-t3">{fileSize(d.size)} · {d.fileName}</span></span>
                  <a className={iconBtn} title="Preuzmi" href={`/api/documents/${d.id}/file`} target="_blank" rel="noopener"><Download01 /></a>
                  <button className={`${iconBtn} hover:!text-cm-er`} title="Ukloni prilog" type="button" onClick={() => removeDoc(d.id)}><Trash01 /></button>
                </div>
              );
            })}
          </Panel>
        </fieldset>

        <div className="flex flex-col gap-[var(--cm-razmak-sekcija)] lg:sticky lg:top-0">
          <Panel title="Objava" sub={p.version ? `verzija ${p.version}` : 'još nije spremljena'}>
            <FormField label="Datum i vrijeme objave" hint="Budući datum + dugme sa satom zakazuje">
              <input type="datetime-local" className={input} disabled={locked} value={toLocal(p.publishedAt)} onChange={(e) => set('publishedAt', e.target.value ? new Date(e.target.value).toISOString() : null)} />
            </FormField>
            <Switch label="Automatski povuci s portala" hint="Npr. nakon isteka javnog poziva" disabled={locked} checked={!!p.unpublishAt || autoOff} onChange={(v) => { setAutoOff(v); if (!v) set('unpublishAt', null); }} />
            {(!!p.unpublishAt || autoOff) && <input type="datetime-local" aria-label="Datum automatskog povlačenja" className={input} disabled={locked} value={toLocal(p.unpublishAt ?? null)} onChange={(e) => set('unpublishAt', e.target.value ? new Date(e.target.value).toISOString() : null)} />}
            <div className="flex items-center gap-2.5 border-t border-cm-ob pt-3">
              <Avatar name={p.authorName ?? 'Urednik MTTO'} size={32} />
              <span className="flex flex-col"><span className="text-[14px] leading-5 font-semibold text-cm-t1">{p.authorName ?? 'Urednik MTTO'}</span><span className="text-[12px] leading-[18px] text-cm-t3">Autor</span></span>
            </div>
          </Panel>

          <Panel title="Vrsta i resor" sub="Obavezno">
            <FormField label="Vrsta objave">
              <select className={input} disabled={locked} value={p.type} onChange={(e) => set('type', e.target.value)}><option value="VIJEST">Vijest</option><option value="JAVNI_POZIV">Javni poziv</option><option value="SAOPCENJE">Saopćenje</option></select>
            </FormField>
            <FormField label="Resor" hint={sectors.map(([, l]) => l).join(' · ')}>
              <select className={input} disabled={locked} value={p.category} onChange={(e) => set('category', e.target.value)}>
                {sectors.map(([c, label]) => <option key={c} value={c} disabled={!inMySectors(getUser(), c)}>{label}</option>)}
              </select>
            </FormField>
            {p.type === 'JAVNI_POZIV' && (
              <>
                <FormField label="Rok za prijave"><input type="datetime-local" className={input} disabled={locked} value={toLocal(p.deadline)} onChange={(e) => set('deadline', e.target.value ? new Date(e.target.value).toISOString() : null)} /></FormField>
                <FormField label="Link na online prijavu"><input className={input} disabled={locked} value={p.formUrl ?? ''} onChange={(e) => set('formUrl', e.target.value)} placeholder="https://mtto.gov.ba/…" /></FormField>
              </>
            )}
          </Panel>

          <Panel title="Istaknuto i obavijesti">
            <Switch label="Zakači na vrh naslovnice" hint="Objava stoji prva na naslovnici i u vijestima do izabranog datuma." disabled={locked} checked={!!p.pinnedUntil || pinOn} onChange={(v) => { setPinOn(v); if (!v) set('pinnedUntil', null); }} />
            {(!!p.pinnedUntil || pinOn) && <input type="datetime-local" aria-label="Zakačeno do" className={input} disabled={locked} value={toLocal(p.pinnedUntil ?? null)} onChange={(e) => set('pinnedUntil', e.target.value ? new Date(e.target.value).toISOString() : null)} />}
            <div className="border-t border-cm-ob pt-3"><Switch label="Pošalji e-bilten pretplatnicima" hint="Dnevni e-bilten i obavijest u pregledniku. Isključite za ispravke." disabled={locked} checked={p.notify !== false} onChange={(v) => set('notify', v)} /></div>
          </Panel>

          <Panel title="Pregled u pretraživaču" actions={p.title && p.excerpt ? <Badge tone="success" dot>Spremno</Badge> : <Badge tone="warning" dot>Nepotpuno</Badge>}>
            <div className="space-y-1 rounded-cm-k bg-cm-pov2 p-3">
              <p className="truncate text-[12px] leading-[18px] text-cm-t2">mtto.gov.ba › vijesti › {p.slug ?? 'generira se pri spremanju'}</p>
              <p className="line-clamp-3 text-[16px] leading-[22px] text-cm-in">{p.title || 'Naslov objave'}</p>
              <p className="line-clamp-3 text-[12px] leading-[18px] text-cm-t2">{p.excerpt || 'Sažetak objave prikazuje se kao meta opis u Google rezultatima.'}</p>
            </div>
          </Panel>

          {p.id && (
            <Panel title={`Historija verzija · ${versions.length}`} sub="Svako spremanje i promjena statusa.">
              <ol className="relative flex max-h-[360px] flex-col gap-4 overflow-y-auto">
                {versions.map((v, i) => (
                  <li key={v.version} className="relative flex gap-3 pl-5">
                    <span aria-hidden className="absolute left-0 top-1.5 size-2.5 rounded-full bg-cm-i2" />
                    {i < versions.length - 1 && <span aria-hidden className="absolute bottom-[-14px] left-[4.5px] top-5 w-px bg-cm-ob" />}
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2 text-[14px] leading-5 font-semibold text-cm-t1">{v.note || 'Izmjena sadržaja'}<Badge tone="gray">Interno</Badge></span>
                      <span className="block text-[14px] leading-5 text-cm-t2">Verzija {v.version}</span>
                      <span className="block text-[12px] leading-[18px] text-cm-t3">{v.userName} · {dateTime(v.createdAt)}</span>
                    </span>
                    {v.version !== p.version && <button type="button" className={`${iconBtn} !size-8`} title={`Uporedi verziju ${v.version} s trenutnom`} aria-label={`Uporedi verziju ${v.version}`} onClick={() => openCompare(v)}><ClockRewind /></button>}
                  </li>
                ))}
              </ol>
            </Panel>
          )}

          {p.id && canDelete && <div><button type="button" onClick={remove} className={`${btnSm} bg-cm-er text-white hover:opacity-90`}><Trash01 />Obriši objavu</button></div>}
        </div>
      </div>
      {dialog && (
        <>
          <div className="fixed inset-0 z-[55] bg-cm-overlay/70 backdrop-blur-[2px]" onClick={() => setDialog(null)} />
          <form role="dialog" aria-modal="true" aria-labelledby="wf-title" onSubmit={(e) => { e.preventDefault(); if (dialog.required && note.trim().length < 3) return; act(dialog.action, { note }); }}
            className="fixed left-1/2 top-1/2 z-[56] w-[calc(100%-32px)] max-w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-[12px] bg-cm-pov p-6 shadow-[0_24px_48px_-12px_rgba(10,13,18,0.18)]">
            <h2 id="wf-title" className="text-[18px] font-semibold leading-7 text-cm-t1">{dialog.title}</h2>
            <p className="mt-1 text-[14px] text-cm-t2">Napomena se upisuje u historiju verzija i dnevnik aktivnosti.</p>
            <label className="mt-5 block"><span className="mb-1.5 block text-[14px] font-medium text-cm-t2">{dialog.label}</span>
              <textarea autoFocus rows={4} className={input} value={note} onChange={(e) => setNote(e.target.value)} placeholder={dialog.placeholder} required={dialog.required} minLength={3} /></label>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" className={btnSecondary} onClick={() => setDialog(null)}>Odustani</button>
              <button className={dialog.action === 'withdraw' ? `${btnPrimary} !bg-cm-er hover:!bg-cm-er` : btnPrimary} disabled={busy || (dialog.required && note.trim().length < 3)}>{dialog.action === 'withdraw' ? 'Povuci s portala' : 'Vrati autoru'}</button>
            </div>
          </form>
        </>
      )}

      {compare && (
        <>
          <div className="fixed inset-0 z-[55] bg-cm-overlay/70 backdrop-blur-[2px]" onClick={() => setCompare(null)} />
          <div role="dialog" aria-modal="true" aria-labelledby="cmp-title" className="fixed inset-y-0 right-0 z-[56] flex w-full max-w-[720px] flex-col bg-cm-pov shadow-[0_24px_48px_-12px_rgba(10,13,18,0.18)]">
            <div className="flex items-start justify-between gap-4 border-b border-cm-ob px-6 py-5">
              <div><h2 id="cmp-title" className="text-[18px] font-semibold leading-7 text-cm-t1">Verzija {compare.v.version} naspram trenutne</h2><p className="text-[14px] text-cm-t2">{compare.v.userName} · {dateTime(compare.v.createdAt)}{compare.v.note ? ` · ${compare.v.note}` : ''}</p></div>
              <button type="button" className={iconBtn} aria-label="Zatvori" onClick={() => setCompare(null)}><XClose /></button>
            </div>
            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
              {(() => {
                const cur: Record<string, any> = { ...p };
                const keys = Object.keys(FIELD_LABEL).filter((k) => k !== 'body' && JSON.stringify(compare.snap[k] ?? null) !== JSON.stringify(cur[k] ?? null));
                const bodyDiff = diffLines(compare.snap.body ?? '', p.body ?? '');
                const bodyChanged = bodyDiff.some((d) => d.t !== ' ');
                if (!keys.length && !bodyChanged) return <p className="text-[14px] text-cm-t2">Sadržaj je isti kao trenutni.</p>;
                return (
                  <>
                    {keys.length > 0 && (
                      <table className="w-full text-[14px] leading-5"><thead><tr className="text-left text-[12px] font-semibold text-cm-t2"><th className="w-[160px] pb-2">Polje</th><th className="pb-2">U verziji {compare.v.version}</th><th className="pb-2">Trenutno</th></tr></thead>
                        <tbody>{keys.map((k) => <tr key={k} className="align-top"><td className="py-1.5 pr-4 font-medium text-cm-t2">{FIELD_LABEL[k]}</td><td className="py-1.5 pr-4 text-cm-er [overflow-wrap:anywhere]">{String(compare.snap[k] ?? '—')}</td><td className="py-1.5 text-cm-ok [overflow-wrap:anywhere]">{String(cur[k] ?? '—')}</td></tr>)}</tbody></table>
                    )}
                    {bodyChanged && (
                      <div><h3 className="mb-2 text-[14px] font-semibold text-cm-t1">Tekst</h3>
                        <pre className="overflow-x-auto whitespace-pre-wrap rounded-[8px] bg-cm-pov2 p-3 font-sans text-[14px] leading-6 ring-1 ring-inset ring-cm-ob">
                          {bodyDiff.map((d, i) => <span key={i} className={`block ${d.t === '-' ? 'bg-cm-er-bg text-cm-er line-through decoration-cm-er/50' : d.t === '+' ? 'bg-cm-ok-bg text-cm-ok' : 'text-cm-t2'}`}><span aria-hidden className="mr-2 select-none">{d.t === ' ' ? ' ' : d.t}</span><span className="sr-only">{d.t === '-' ? 'Uklonjeno: ' : d.t === '+' ? 'Dodano: ' : ''}</span>{d.s || ' '}</span>)}
                        </pre></div>
                    )}
                  </>
                );
              })()}
            </div>
            {!locked && <div className="btn-row flex justify-end gap-3 border-t border-cm-ob px-6 py-4"><button type="button" className={btnSecondary} onClick={() => setCompare(null)}>Zatvori</button><button type="button" className={btnPrimary} onClick={() => restore(compare.v)}><FlipBackward />Vrati sadržaj iz verzije {compare.v.version}</button></div>}
          </div>
        </>
      )}
      {toast.node}
    </>
  );
}
