// F2-16: javni pozivi za sufinansiranje, s online prijavom i objavljenim listama korisnika.
import Link from 'next/link';
import { apiSafe, type PostListItem } from '@/lib/api';
import { PHASE, daysLeft, km, type CallListItem } from '@/lib/calls';
import { dateShort, POST_TYPE } from '@/lib/format';
import { BlogTag, PageHero } from '@/components/uui';
import { ArrowUpRight, Calendar, Check, File06, InfoCircle } from '@untitledui/icons';
import { Arrow, DHead, StatusBanner, cx, dbtn, dwrap } from '@/components/home/D';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Javni pozivi', description: 'Otvoreni javni pozivi za sufinansiranje u turizmu i zaštiti okoliša, online prijava i liste korisnika s iznosima.' };

const TABS = [['otvoreni', 'Otvoreni i najavljeni'], ['zatvoreni', 'Zatvoreni i rezultati'], ['svi', 'Svi']] as const;

const PTONE = { gray: 'gray', blue: 'brand', success: 'success', warning: 'warning', brand: 'brand' } as const;

/** Kartica poziva (Figma 297:72057 „Pozivi i rokovi“): oznake, naslov, ključni podaci, link. */
function CallCard({ c }: { c: CallListItem }) {
  const left = daysLeft(c.closesAt);
  const p = PHASE[c.phase];
  const rows: [string, string][] = [
    [c.phase === 'NAJAVLJEN' ? 'Prijave od' : 'Rok prijave', `${dateShort(c.phase === 'NAJAVLJEN' ? c.opensAt : c.closesAt)}${c.phase === 'OTVOREN' ? (left <= 0 ? ' · ističe danas' : ` · još ${left} ${left === 1 ? 'dan' : 'dana'}`) : ''}`],
    c.phase === 'REZULTATI' ? ['Dodijeljeno', `${km(c.awarded ?? 0)} · ${c.awards} korisnika`] : ['Iznos', `${km(c.budget)}${c.maxAmount != null ? ` · do ${km(c.maxAmount)} po projektu` : ''}`],
    ['Status', `${p.label}${c.sector ? ` · ${c.sector}` : ''}`],
  ];
  return (
    <li className="group relative flex flex-col rounded-[16px] border border-[#e5e5e5] bg-white p-6 transition-shadow hover:shadow-[0_12px_16px_-4px_rgba(10,13,18,0.08)]">
      <div className="flex flex-wrap gap-2"><BlogTag tone="navy">Javni poziv</BlogTag><BlogTag tone={PTONE[p.tone]}>{c.phase === 'OTVOREN' ? 'Otvoren' : p.label}</BlogTag>{c.isDemo && <BlogTag tone="warning">Primjer</BlogTag>}</div>
      <Link href={`/javni-pozivi/${c.slug}`} className="mt-4 text-[18px] leading-7 font-semibold text-[#171717] after:absolute after:inset-0 group-hover:text-[var(--br-700)]">{c.title}</Link>
      <dl className="mt-4 flex flex-col gap-1.5 border-t border-[#e5e5e5] pt-4 text-[13px] leading-5">
        {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-[#737373]">{k}</dt><dd className="text-right font-semibold text-[#171717]">{v}</dd></div>)}
      </dl>
      <span className="mt-5 inline-flex items-center gap-1.5 text-[14px] font-semibold text-[var(--br-700)]">Detalji i prijava<ArrowUpRight size={16} /></span>
    </li>
  );
}

export default async function CallsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const sp = await searchParams;
  const status = TABS.some(([k]) => k === sp.status) ? sp.status! : 'otvoreni';
  const [all, news] = await Promise.all([
    apiSafe<CallListItem[]>('/calls', []),
    apiSafe<{ items: PostListItem[] }>('/posts?type=JAVNI_POZIV&limit=6', { items: [] }),
  ]);
  const open = all.filter((c) => c.phase === 'OTVOREN' || c.phase === 'NAJAVLJEN');
  const closed = all.filter((c) => c.phase === 'ZATVOREN' || c.phase === 'REZULTATI');
  const shown = status === 'otvoreni' ? open : status === 'zatvoreni' ? closed : all;
  const available = open.filter((c) => c.phase === 'OTVOREN').reduce((t, c) => t + (c.budget ?? 0), 0);
  const awarded = all.reduce((t, c) => t + (c.awarded ?? 0), 0);

  return (
    <>
      <PageHero
        crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Natječaji', href: '/javni-pozivi' }, { label: 'Javni pozivi' }]}
        eyebrow="Sufinansiranje" title="Javni pozivi"
        search={{ action: '/pretraga', placeholder: 'Pretraži pozive i obavještenja' }}
        stats={[
          { label: 'Otvorenih poziva', value: String(open.filter((c) => c.phase === 'OTVOREN').length) },
          { label: 'Sredstava u otvorenim pozivima', value: km(available) },
          { label: 'Objavljenih lista korisnika', value: String(all.filter((c) => c.phase === 'REZULTATI').length) },
          { label: 'Ukupno dodijeljeno', value: km(awarded) },
        ]}
        actions={<Link href="/obavijesti">Obavijesti o novim pozivima</Link>}
      >
        Sufinansiranje projekata u turizmu i zaštiti okoliša. Prijavite se elektronski, pratite status prijave brojem predmeta i pogledajte kome su i koliko sredstva dodijeljena.
      </PageHero>

      <section id="pozivi" className="scroll-mt-24 bg-[var(--br-25)] py-16 md:py-20">
        <div className={dwrap}>
          <DHead eyebrow="Pozivi Ministarstva" title="Pozivi i rokovi" text="Prijava se podnosi elektronski dok je poziv otvoren; nakon odluke ovdje se objavljuje lista korisnika s iznosima." />
          <nav aria-label="Filter poziva" className="mt-8 flex flex-wrap gap-2">
            {TABS.map(([k, l]) => {
              const n = k === 'otvoreni' ? open.length : k === 'zatvoreni' ? closed.length : all.length;
              const on = k === status;
              return <Link key={k} href={`/javni-pozivi?status=${k}#pozivi`} aria-current={on ? 'page' : undefined} className={cx('inline-flex h-9 items-center gap-1.5 rounded-[6px] px-3.5 text-[14px] font-semibold', on ? 'bg-[var(--br-700)] text-white' : 'border border-[#d4d4d4] bg-white text-[#404040] hover:border-[var(--br-700)] hover:text-[var(--br-700)]')}>{on && <Check size={16} />}{l}<span className={on ? 'text-[var(--br-200)]' : 'text-[#737373]'}>{n}</span></Link>;
            })}
          </nav>
          {shown.length ? (
            <ul className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{shown.map((c) => <CallCard key={c.slug} c={c} />)}</ul>
          ) : (
            <div className="mt-6 rounded-[16px] border border-[#e5e5e5] bg-white p-8 text-center">
              <Calendar size={24} className="mx-auto text-[#a3a3a3]" />
              <p className="mt-3 text-[16px] font-semibold text-[#171717]">{status === 'otvoreni' ? 'Trenutno nema otvorenih poziva' : 'Nema poziva u ovoj grupi'}</p>
              <p className="mt-1 text-[14px] text-[#525252]">Novi pozivi objavljuju se ovdje i među vijestima. {status === 'otvoreni' && <Link href="/javni-pozivi?status=zatvoreni#pozivi" className="font-semibold text-[var(--br-700)]">Pogledajte ranije pozive i rezultate.</Link>}</p>
            </div>
          )}
          {shown.some((c) => c.isDemo) && (
            <p className="mt-6 flex items-center gap-3 rounded-[10px] border border-[var(--br-100)] bg-white px-4 py-3.5 text-[14px] text-[var(--br-800)]"><InfoCircle size={20} className="shrink-0 text-[var(--br-700)]" />Primjer javnog poziva za prikaz modula. Iznosi, rokovi i uslovi nisu stvarni.</p>
          )}
        </div>
      </section>

      {news.items.length > 0 && (
        <section className="bg-white py-16 md:py-20">
          <div className={dwrap}>
            <DHead eyebrow="Objave" title="Obavještenja o pozivima i nabavkama" text="Tekstovi poziva, odluke i obavještenja objavljeni među vijestima." actions={<Link href="/vijesti?type=JAVNI_POZIV" className={cx(dbtn.sm, dbtn.secondary)}>Sve objave<Arrow /></Link>} />
            <ul className="mt-10 grid gap-x-8 md:grid-cols-2">
              {news.items.map((p) => (
                <li key={p.id} className="border-t border-[#e5e5e5]">
                  <Link href={`/vijesti/${p.slug}`} className="group flex gap-4 py-4">
                    <span className="flex h-[72px] w-24 shrink-0 items-center justify-center overflow-hidden rounded-[8px] bg-[var(--br-50)] text-[var(--br-600)]">{p.coverImage ? <img src={p.coverImage} alt="" className="size-full object-cover" /> : <File06 size={20} />}</span>
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-2 text-[12px] text-[#737373]"><BlogTag tone="brand">{POST_TYPE[p.type]}</BlogTag>{dateShort(p.publishedAt)}{p.deadline && <> · rok {dateShort(p.deadline)}</>}{p.isDemo && <BlogTag tone="warning">Demo</BlogTag>}</span>
                      <span className="mt-2 line-clamp-3 block text-[16px] leading-6 font-semibold text-[#171717] group-hover:text-[var(--br-700)]">{p.title}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="bg-[#f5f5f5] py-14 md:py-16">
        <div className={dwrap}>
          <DHead eyebrow="Otvoreni podaci" title="Liste korisnika i pozivi" text="Liste korisnika svakog poziva dostupne su u CSV-u na stranici poziva, a svi pozivi kao JSON." actions={<><a href="/api/calls" className={cx(dbtn.md, dbtn.primary)}>Pozivi (JSON)<Arrow /></a><Link href="/e-usluge/status" className={cx(dbtn.md, dbtn.secondary)}>Status prijave</Link></>} />
        </div>
      </section>
      <StatusBanner />
    </>
  );
}
