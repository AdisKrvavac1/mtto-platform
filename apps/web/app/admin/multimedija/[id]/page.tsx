'use client';
// Foto album: podaci, grupno učitavanje, opis (alt), autor i licenca svake fotografije, naslovna fotografija, objava.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { use, useEffect, useRef, useState } from 'react';
import { adminFetch, useCan, useSectors } from '@/lib/adminApi';
import { Badge, Card, CardHeader, Field, PageTitle, btnPrimary, btnSecondary, iconBtn, input, useToast } from '@/components/admin/ui';
import { LinkExternal01, Save01, Star01, Trash01, UploadCloud02 } from '@untitledui/icons';

type Photo = { id: string; fileName: string; size: number; alt: string; caption: string; author: string; license: string; sort: number };
type Album = { id: string; slug: string; title: string; description: string; place: string; sector: string | null; coverId: string | null; published: boolean; photos: Photo[]; licenses: string[] };

const MAX_BYTES = 7.5 * 1024 * 1024;
const MAX_EDGE = 3000;
async function shrink(f: File): Promise<File> {
  if (f.size <= MAX_BYTES) return f;
  const bmp = await createImageBitmap(f);
  const k = Math.min(1, MAX_EDGE / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
  for (const q of [0.88, 0.8, 0.7]) {
    const b = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', q));
    if (b && b.size <= MAX_BYTES) return new File([b], f.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
  }
  throw new Error('fotografija je prevelika i nakon smanjivanja');
}

function PhotoRow({ p, cover, licenses, ro, onSave, onCover, onDelete }: { p: Photo; cover: boolean; licenses: string[]; ro: boolean; onSave: (d: Partial<Photo>) => void; onCover: () => void; onDelete: () => void }) {
  const [f, setF] = useState(p);
  const dirty = f.alt !== p.alt || f.caption !== p.caption || f.author !== p.author || f.license !== p.license;
  return (
    <li className="grid gap-4 p-4 md:grid-cols-[180px_minmax(0,1fr)] md:px-6">
      <div className="relative self-start overflow-hidden rounded-[8px] bg-[#fafafa]"><img src={`/api/media/${p.id}`} alt="" className="aspect-[4/3] w-full object-cover" />{cover && <span className="absolute left-2 top-2"><Badge tone="brand">Naslovna</Badge></span>}</div>
      <div className="grid gap-3">
        <input aria-label="Opis za čitače ekrana (alt)" className={`${input} ${p.alt.trim().length < 5 ? '!border-[#fda29b]' : ''}`} value={f.alt} disabled={ro} onChange={(e) => setF({ ...f, alt: e.target.value })} placeholder="Šta je na fotografiji (obavezno za objavu)" />
        <input aria-label="Opis ispod fotografije" className={input} value={f.caption} disabled={ro} onChange={(e) => setF({ ...f, caption: e.target.value })} placeholder="Opis ispod fotografije (neobavezno)" />
        <div className="grid gap-3 sm:grid-cols-2">
          <input aria-label="Autor" className={`${input} ${!p.author.trim() ? '!border-[#fda29b]' : ''}`} value={f.author} disabled={ro} onChange={(e) => setF({ ...f, author: e.target.value })} placeholder="Autor (obavezno)" />
          <select aria-label="Licenca" className={input} value={f.license} disabled={ro} onChange={(e) => setF({ ...f, license: e.target.value })}><option value="">Licenca nije navedena</option>{licenses.map((l) => <option key={l}>{l}</option>)}</select>
        </div>
        {!ro && <div className="flex flex-wrap justify-end gap-2">
          {!cover && <button type="button" className={btnSecondary} onClick={onCover}><Star01 />Naslovna</button>}
          <button type="button" className={iconBtn} aria-label="Ukloni fotografiju" onClick={onDelete}><Trash01 /></button>
          <button type="button" className={btnPrimary} disabled={!dirty} onClick={() => onSave({ alt: f.alt, caption: f.caption, author: f.author, license: f.license })}><Save01 />Sačuvaj</button>
        </div>}
      </div>
    </li>
  );
}

export default function AlbumEditor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const toast = useToast();
  const sectors = useSectors();
  const canWrite = useCan('mediji', 'write');
  const canDelete = useCan('mediji', 'delete');
  const [a, setA] = useState<Album | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [up, setUp] = useState({ author: '', license: 'Sva prava zadržana (MTTO HNK)' });
  const fileIn = useRef<HTMLInputElement>(null);
  useEffect(() => { adminFetch<Album>(`/admin/albums/${id}`).then(setA).catch((x) => toast.err(x.message)); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!a) return <div className="h-64 animate-pulse rounded-[12px] bg-[#f5f5f5]">{toast.node}</div>;
  const ro = !canWrite;
  const set = <K extends keyof Album>(k: K, v: Album[K]) => setA({ ...a, [k]: v });
  const call = async (path: string, init: RequestInit, ok: string) => { setBusy(true); try { setA(await adminFetch<Album>(`/admin/albums/${id}${path}`, init)); toast.ok(ok); return true; } catch (x: any) { toast.err(x.message); return false; } finally { setBusy(false); } };
  // Svaka fotografija ide zasebnim zahtjevom (proxy portala prima do 10 MB po zahtjevu);
  // velike fotografije s fotoaparata smanjuju se u pregledniku na najviše 3000 px.
  async function upload(fl: File[]) {
    setBusy(true); let ok = 0; const errs: string[] = [];
    for (let i = 0; i < fl.length; i++) {
      setProgress(`Učitavam ${i + 1}/${fl.length}…`);
      try {
        const f = await shrink(fl[i]);
        const fd = new FormData(); fd.append('files', f, f.name); fd.append('author', up.author); fd.append('license', up.license);
        setA(await adminFetch<Album>(`/admin/albums/${id}/photos`, { method: 'POST', body: fd })); ok++;
      } catch (x: any) { errs.push(`${fl[i].name}: ${x.message}`); }
    }
    setProgress(''); setBusy(false);
    if (ok) toast.ok(`Učitano: ${ok} od ${fl.length}`);
    if (errs.length) toast.err(errs.slice(0, 3).join(' · ') + (errs.length > 3 ? ` (još ${errs.length - 3})` : ''));
  }
  const missing = a.photos.filter((p) => p.alt.trim().length < 5 || !p.author.trim()).length;

  return (
    <form onSubmit={(e) => { e.preventDefault(); const { title, slug, description, place, sector, published } = a; call('', { method: 'PATCH', body: JSON.stringify({ title, slug, description, place, sector, published }) }, 'Spremljeno'); }}>
      <PageTitle kicker={a.place || 'Foto album'} crumbs={['Multimedija', a.title]} title={a.title} badge={a.published ? <Badge tone="success" dot>Na portalu</Badge> : <Badge tone="gray" dot>Skriveno</Badge>}>
        {a.published && <Link href={`/foto-albumi/${a.slug}`} target="_blank" className={btnSecondary}><LinkExternal01 />Na portalu</Link>}
        {canWrite && <button className={btnPrimary} disabled={busy}><Save01 />Spremi</button>}
      </PageTitle>
      <div className="grid items-start gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          <Card>
            <CardHeader title="Fotografije" badge={<Badge tone="gray">{a.photos.length}</Badge>} description={missing ? `${missing} fotografija nema opis ili autora; album se ne može objaviti dok se ne dopune.` : 'Redoslijed je redoslijed učitavanja.'} />
            {canWrite && (
              <div className="grid gap-3 border-b border-[#e5e5e5] p-4 sm:grid-cols-[1fr_1fr_auto] md:px-6">
                <input aria-label="Autor za nove fotografije" className={input} value={up.author} onChange={(e) => setUp({ ...up, author: e.target.value })} placeholder="Autor za nove fotografije" />
                <select aria-label="Licenca za nove fotografije" className={input} value={up.license} onChange={(e) => setUp({ ...up, license: e.target.value })}>{a.licenses.map((l) => <option key={l}>{l}</option>)}</select>
                <button type="button" className={btnSecondary} disabled={busy} onClick={() => fileIn.current?.click()}><UploadCloud02 />{progress || (busy ? 'Učitavam…' : 'Učitaj fotografije')}</button>
                <input ref={fileIn} type="file" multiple accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { const fl = [...(e.target.files ?? [])]; e.target.value = ''; if (fl.length) upload(fl); }} />
                <p className="text-[12px] text-[#737373] sm:col-span-3">JPG, PNG ili WEBP. Veće fotografije se prije slanja automatski smanje na najviše 3000 px. Ne objavljujte fotografije javnih ličnosti ni fotografije čiji autor nije poznat.</p>
              </div>
            )}
            {a.photos.length === 0 ? <p className="p-6 text-[14px] text-[#737373]">Album je prazan.</p> : (
              <ol className="divide-y divide-[#e5e5e5]">
                {a.photos.map((p) => <PhotoRow key={p.id + p.alt + p.author + p.license + p.caption} p={p} cover={(a.coverId ?? a.photos[0]?.id) === p.id} licenses={a.licenses} ro={ro}
                  onSave={(d) => call(`/photos/${p.id}`, { method: 'PATCH', body: JSON.stringify(d) }, 'Fotografija sačuvana')}
                  onCover={() => call('', { method: 'PATCH', body: JSON.stringify({ coverId: p.id }) }, 'Naslovna fotografija postavljena')}
                  onDelete={() => { if (confirm('Ukloniti fotografiju iz albuma?')) call(`/photos/${p.id}`, { method: 'DELETE' }, 'Fotografija uklonjena'); }} />)}
              </ol>
            )}
          </Card>
        </div>
        <div className="space-y-6 xl:col-span-4">
          <Card>
            <CardHeader title="Album" />
            <div className="space-y-5 p-4 md:p-6">
              <Field label="Naslov" required><input className={input} value={a.title} disabled={ro} onChange={(e) => set('title', e.target.value)} /></Field>
              <Field label="Adresa na portalu" hint={`/foto-albumi/${a.slug}`}><input className={input} value={a.slug} disabled={ro} onChange={(e) => set('slug', e.target.value)} /></Field>
              <Field label="Mjesto"><input className={input} value={a.place} disabled={ro} onChange={(e) => set('place', e.target.value)} placeholder="npr. Čapljina, Hutovo blato" /></Field>
              <Field label="Opis"><textarea className={input} rows={4} value={a.description} disabled={ro} onChange={(e) => set('description', e.target.value)} /></Field>
              <Field label="Sektor"><select className={input} value={a.sector ?? ''} disabled={ro} onChange={(e) => set('sector', e.target.value || null)}><option value="">Više sektora</option>{sectors.map((s) => <option key={s.key} value={s.key}>{s.name}</option>)}</select></Field>
              <label className="flex items-start gap-3 text-[14px]"><input type="checkbox" className="mt-0.5 size-4 accent-[var(--br-600)]" checked={a.published} disabled={ro} onChange={(e) => set('published', e.target.checked)} /><span><span className="font-medium text-[#171717]">Prikaži na portalu</span><span className="block text-[#525252]">Na stranici Foto albumi. Svaka fotografija mora imati opis i autora.</span></span></label>
            </div>
          </Card>
          {canDelete && <button type="button" className={`${btnSecondary} w-full !text-[#b42318]`} onClick={async () => { if (!confirm(`Obrisati album „${a.title}“? Fotografije ostaju u multimediji ako su korištene u objavama.`)) return; try { await adminFetch(`/admin/albums/${id}`, { method: 'DELETE' }); router.push('/admin/multimedija'); } catch (x: any) { toast.err(x.message); } }}><Trash01 />Obriši album</button>}
        </div>
      </div>
      {toast.node}
    </form>
  );
}
