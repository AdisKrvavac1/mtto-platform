'use client';
import { SearchStats } from '@/components/admin/SearchStats';
import Overview from '@/components/admin/dashboard/Overview';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { adminFetch, useCan } from '@/lib/adminApi';
import { dateShort, dateTime } from '@/lib/format';
import { AlertTriangle, ArrowRight, BookOpen01, CheckCircle, Database01, File06, Ticket01 } from '@untitledui/icons';
import { Avatar, Card, EmptyState, MetricCard, PageTitle, ProgressBar } from '@/components/admin/ui';

type Dash = {
  published: number; drafts: number; scheduled: number; pending?: number; views: number; documents: number; permits: number; facilities: number; locations: number;
  expiring: { id: string; registerNumber: string; operator: string; validUntil: string; status: string }[];
  recentPosts: { id: string; title: string; status: string; type: string; category: string; updatedAt: string }[];
  audit: { id: string; userName: string; action: string; target: string; createdAt: string }[];
  monthly?: { m: string; type: string; n: number }[];
  topPosts?: { id: string; title: string; views: number; type: string; publishedAt: string }[];
  reports?: { status: string; n: number }[];
};
const ACTION: Record<string, string> = { LOGIN: 'se prijavio/la na CMS', CREATE: 'je kreirao/la', UPDATE: 'je izmijenio/la', DELETE: 'je obrisao/la', PUBLISH: 'je objavio/la', UPLOAD: 'je učitao/la datoteku' };
const TYPE: Record<string, string> = { VIJEST: 'Vijest', JAVNI_POZIV: 'Javni poziv', SAOPCENJE: 'Saopćenje' };

export default function Dashboard() {
  const canPost = useCan('objave', 'write');
  const canCalls = useCan('pozivi', 'write');
  const canReg = useCan('registri', 'write');
  const [search, setSearch] = useState<{ days: number; zero: { query: string }[]; total: { zero: number } } | null>(null);
  useEffect(() => { adminFetch<typeof search>('/admin/search/stats?days=30').then(setSearch).catch(() => {}); }, []);
  const [d, setD] = useState<Dash | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    const load = () => adminFetch<Dash>('/admin/dashboard').then(setD).catch((e) => setErr(e.message));
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, []);

  if (err) return <Card className="p-6"><EmptyState icon={AlertTriangle} title="Kontrolnu ploču nije moguće učitati">{err}</EmptyState></Card>;
  if (!d) return <div className="space-y-6"><div className="h-12 w-80 animate-pulse rounded-[8px] bg-cm-hover" /><div className="grid gap-4 md:grid-cols-5">{[0, 1, 2, 3, 4].map((i) => <div key={i} className="h-28 animate-pulse rounded-cm-c bg-cm-hover" />)}</div><div className="h-96 animate-pulse rounded-cm-c bg-cm-hover" /></div>;

  const reportsTotal = (d.reports ?? []).reduce((s, r) => s + r.n, 0);
  const reportsNew = (d.reports ?? []).find((r) => r.status === 'NOVO')?.n ?? 0;
  const structure: [string, number, string][] = [['Objave', d.published, '/admin/objave'], ['Dokumenti i propisi', d.documents, '/admin/dokumenti'], ['Okolišne dozvole', d.permits, '/admin/registri'], ['Ugostiteljski objekti', d.facilities, '/registri/ugostiteljski-objekti'], ['Lokacije na karti', d.locations, '/admin/mapa']];
  const maxS = Math.max(1, ...structure.map((s) => s[1]));
  const total = structure.reduce((s, x) => s + x[1], 0);

  const zero = search?.zero ?? [];
  const tiles: { href: string; title: string; sub: string; icon: typeof File06; tone: string; show: boolean }[] = [
    { href: '/admin/objave/nova', title: 'Nova objava', sub: 'Vijest, saopćenje ili poziv', icon: File06, tone: 'bg-cm-in-bg border-cm-in-ob', show: canPost },
    { href: '/admin/pozivi', title: 'Novi javni poziv', sub: 'Rok, iznos i obrasci', icon: Ticket01, tone: 'bg-cm-lj-bg border-cm-lj-ob', show: canCalls },
    { href: '/admin/registri', title: 'Uvoz CSV u registar', sub: 'Novi i ažurirani zapisi', icon: Database01, tone: 'bg-cm-ok-bg border-cm-ok-ob', show: canReg },
    { href: '/admin/zivotne-situacije', title: 'Nova životna situacija', sub: 'Koraci za građane', icon: BookOpen01, tone: 'bg-cm-up-bg border-cm-up-ob', show: canPost },
  ];
  const panel = 'flex flex-col gap-3 rounded-cm-c border border-cm-ob bg-cm-pov p-[var(--cm-padding-kartica)]';
  const head = (title: string, sub?: string, link?: [string, string]) => (
    <div className="flex items-end gap-3"><div className="min-w-0 flex-1"><h2 className="text-[16px] leading-6 font-semibold text-cm-t1">{title}</h2>{sub && <p className="text-[14px] leading-5 text-cm-t3">{sub}</p>}</div>{link && <Link href={link[1]} className="flex shrink-0 items-center gap-1 text-[14px] font-semibold text-cm-tb hover:underline">{link[0]}<ArrowRight size={16} /></Link>}</div>
  );

  return (
    <>
      <PageTitle kicker="Pregled sadržaja portala, registara i prijava građana." title="Kontrolna ploča" />

      {/* C / KPI kartica */}
      <div className="grid grid-cols-2 gap-[var(--cm-razmak-kartica)] md:grid-cols-3 xl:grid-cols-5 [&>*:last-child]:col-span-2 md:[&>*:last-child]:col-span-1">
        <MetricCard title="Objavljeno" value={d.published.toLocaleString('bs-BA')} footer={d.pending ? `${d.pending} čeka odobrenje · ${d.scheduled} zakazano` : `${d.drafts} nacrt · ${d.scheduled} zakazano`} href="/admin/objave" />
        <MetricCard title="Pregledi objava" value={d.views.toLocaleString('bs-BA')} footer="ukupno od pokretanja" href="/admin/objave" />
        <MetricCard title="Okolišne dozvole" value={d.permits} footer={d.expiring.length ? <span className="text-cm-up">{d.expiring.length} ističu u 60 dana</span> : 'nijedna ne ističe uskoro'} href="/admin/registri" />
        <MetricCard title="Prijave građana" value={reportsTotal} footer={reportsNew ? <span className="text-cm-up">{reportsNew} novih</span> : 'sve obrađene'} href="/admin/eko-rizik" />
        <MetricCard title="Zapisa u sistemu" value={total} footer={<span className="text-cm-ok">objave, dokumenti, registri</span>} />
      </div>

      <div className="mt-[var(--cm-razmak-sekcija)] grid gap-[var(--cm-razmak-sekcija)] xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-[var(--cm-razmak-sekcija)]">
          {tiles.some((t) => t.show) && (
            <section className={panel}>
              {head('Brze akcije', 'Najčešći poslovi jednim klikom.')}
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {tiles.filter((t) => t.show).map((t) => (
                  <Link key={t.title} href={t.href} className={`flex min-h-[110px] flex-col gap-1 rounded-cm-c border p-3.5 transition-transform hover:-translate-y-0.5 ${t.tone}`}>
                    <t.icon size={20} className="text-cm-t1" />
                    <span className="flex-1" />
                    <span className="text-[16px] leading-6 font-semibold text-cm-t1">{t.title}</span>
                    <span className="text-[12px] leading-[18px] text-cm-t2">{t.sub}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}
          <div className="grid gap-[var(--cm-razmak-sekcija)] lg:grid-cols-[3fr_2fr]">
            <section className={panel}>
              {head('Najčitanije objave', 'Prema broju pregleda na portalu.', ['Sve objave', '/admin/objave'])}
              {(d.topPosts?.length ?? 0) === 0 ? <p className="py-6 text-[14px] text-cm-t3">Još nema pregleda objava.</p> : (
                <ol className="flex flex-col gap-1">
                  {d.topPosts!.slice(0, 5).map((p, i) => (
                    <li key={p.id}><Link href={`/admin/objave/${p.id}`} className="flex items-center gap-3 rounded-[8px] p-2 hover:bg-cm-hover">
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-[6px] bg-cm-ne-bg text-[12px] font-semibold text-cm-t1">{i + 1}</span>
                      <span className="min-w-0 flex-1"><span className="block truncate text-[14px] leading-5 font-medium text-cm-t1">{p.title}</span><span className="block text-[12px] leading-[18px] text-cm-t3">{TYPE[p.type] ?? p.type} · {dateShort(p.publishedAt)}</span></span>
                      <span className="text-[14px] font-semibold tabular-nums text-cm-t1">{p.views.toLocaleString('bs-BA')}</span>
                    </Link></li>
                  ))}
                </ol>
              )}
            </section>
            <section className={`${panel} gap-3.5`}>
              {head('Zapisi u sistemu', `Ukupno ${total.toLocaleString('bs-BA')}`)}
              {/* C / Traka udjela */}
              <ul className="flex flex-col gap-3.5">
                {[...structure].sort((x, y) => y[1] - x[1]).map(([l, n, href]) => (
                  <li key={l}><Link href={href} className="group block"><span className="flex justify-between text-[14px] text-cm-t1"><span className="group-hover:text-cm-tb">{l}</span><span className="font-semibold tabular-nums">{n}</span></span><span className="mt-1.5 block"><ProgressBar value={(n / maxS) * 100} /></span></Link></li>
                ))}
              </ul>
            </section>
          </div>
        </div>

        <aside className="flex min-w-0 flex-col gap-[var(--cm-razmak-sekcija)]">
          <section className={`${panel} gap-3.5`}>
            {head('Aktivnost', 'Dnevnik prijava i izmjena u CMS-u.', ['Dnevnik', '/admin/korisnici'])}
            {d.audit.length === 0 ? <p className="text-[14px] text-cm-t3">Još nema zapisa.</p> : (
              <ul className="flex flex-col gap-3.5">
                {d.audit.slice(0, 4).map((a) => (
                  <li key={a.id} className="flex gap-2.5"><Avatar name={a.userName} size={24} /><span className="min-w-0"><span className="block text-[14px] leading-5 text-cm-t1">{a.userName} {ACTION[a.action] ?? a.action.toLowerCase()} {a.target}</span><span className="text-[12px] leading-[18px] text-cm-t3">{dateTime(a.createdAt)}</span></span></li>
                ))}
              </ul>
            )}
          </section>
          <section className={panel}>
            {head('Upozorenja')}
            {d.expiring.length === 0 && zero.length === 0 && <p className="flex items-center gap-2 text-[14px] text-cm-t2"><CheckCircle size={16} className="text-cm-ok" />Nema otvorenih upozorenja.</p>}
            {/* C / Upozorenje */}
            {d.expiring.length > 0 && (
              <div className="flex gap-2.5 rounded-[10px] border border-cm-up-ob bg-cm-up-bg p-3">
                <AlertTriangle size={18} className="mt-px shrink-0 text-cm-up" />
                <div className="min-w-0 flex flex-col gap-1.5">
                  <p className="text-[14px] leading-5 font-semibold text-cm-t1">{d.expiring.length} {d.expiring.length === 1 ? 'okolišna dozvola ističe' : 'okolišne dozvole ističu'} u 60 dana</p>
                  <p className="text-[12px] leading-[18px] text-cm-t2">{d.expiring.map((x) => `${x.operator} (${dateShort(x.validUntil)})`).join(' · ')}</p>
                  <Link href="/admin/registri" className="flex items-center gap-1 text-[14px] font-semibold text-cm-tb hover:underline">Pregledaj registar<ArrowRight size={14} /></Link>
                </div>
              </div>
            )}
            {zero.length > 0 && (
              <div className="flex gap-2.5 rounded-[10px] border border-cm-er-ob bg-cm-er-bg p-3">
                <AlertTriangle size={18} className="mt-px shrink-0 text-cm-er" />
                <div className="min-w-0 flex flex-col gap-1.5">
                  <p className="text-[14px] leading-5 font-semibold text-cm-t1">{search!.total.zero} {search!.total.zero === 1 ? 'pretraga' : 'pretraga'} bez rezultata ({search!.days} dana)</p>
                  <p className="text-[12px] leading-[18px] text-cm-t2">{zero.slice(0, 3).map((z) => `„${z.query}“`).join(', ')}: sadržaj koji građani traže, a portal ga nema.</p>
                  <a href="#pretraga" className="flex items-center gap-1 text-[14px] font-semibold text-cm-tb hover:underline">Pogledaj upite<ArrowRight size={14} /></a>
                </div>
              </div>
            )}
          </section>
        </aside>
      </div>

      <div className="mt-[var(--cm-razmak-sekcija)]"><Overview /></div>
      <div id="pretraga"><SearchStats /></div>
    </>
  );
}
