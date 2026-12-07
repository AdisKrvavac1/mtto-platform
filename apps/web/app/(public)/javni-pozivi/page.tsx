// F2-16: javni pozivi za sufinansiranje, s online prijavom i objavljenim listama korisnika.
import Link from 'next/link';
import { apiSafe, type PostListItem } from '@/lib/api';
import { PHASE, daysLeft, km, type CallListItem } from '@/lib/calls';
import { dateShort, POST_TYPE } from '@/lib/format';
import { BlogTag, PageHero } from '@/components/uui';
import { ArrowUpRight } from '@untitledui/icons';
import { Note, NewsRow, StatusBanner, Sub } from '@/components/home/D';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Javni pozivi', description: 'Otvoreni javni pozivi za sufinansiranje u turizmu i zaštiti okoliša, online prijava i liste korisnika s iznosima.' };

const TABS = [['otvoreni', 'Otvoreni i najavljeni'], ['zatvoreni', 'Zatvoreni i rezultati'], ['svi', 'Svi']] as const;

const PTONE = { gray: 'gray', blue: 'brand', success: 'success', warning: 'warning', brand: 'brand' } as const;

/** D / Kartica natječaja (Figma 335:103458): p28, razmak 18, r20; oznake, naslov 20/30, podaci, link. */
function CallCard({ c }: { c: CallListItem }) {
  const left = daysLeft(c.closesAt);
  const p = PHASE[c.phase];
  const rows: [string, string][] = [
    [c.phase === 'NAJAVLJEN' ? 'Prijave od' : 'Rok prijave', `${dateShort(c.phase === 'NAJAVLJEN' ? c.opensAt : c.closesAt)}${c.phase === 'OTVOREN' ? (left <= 0 ? ' · ističe danas' : ` · još ${left} ${left === 1 ? 'dan' : 'dana'}`) : ''}`],
    c.phase === 'REZULTATI' ? ['Dodijeljeno', `${km(c.awarded ?? 0)} · ${c.awards} korisnika`] : ['Iznos', `${km(c.budget)}${c.maxAmount != null ? ` · do ${km(c.maxAmount)} po projektu` : ''}`],
    ['Status', `${p.label}${c.sector ? ` · ${c.sector}` : ''}`],
  ];
  return (
    <li className="group relative flex flex-col gap-[18px] rounded-[20px] border border-[#e5e5e5] bg-white p-7">
      <div className="flex flex-wrap gap-2"><BlogTag tone="navy">Javni poziv</BlogTag><BlogTag tone={PTONE[p.tone]}>{c.phase === 'OTVOREN' ? 'Otvoren' : p.label}</BlogTag></div>
      <Link href={`/javni-pozivi/${c.slug}`} className="text-[20px] leading-[30px] font-semibold text-[#171717] after:absolute after:inset-0 group-hover:text-[var(--br-700)]">{c.title}</Link>
      <dl className="flex flex-col gap-2 border-t border-[#e5e5e5] pt-3.5 text-[14px] leading-5">
        {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="font-medium text-[#6b6b6b]">{k}</dt><dd className="text-right font-semibold text-[#171717]">{v}</dd></div>)}
      </dl>
      <span className="inline-flex items-center gap-1.5 pt-1 text-[14px] leading-5 font-semibold text-[var(--br-700)]">Detalji i prijava<ArrowUpRight size={16} /></span>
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

      <Sub id="pozivi" bg="bg-[var(--br-25)]" eyebrow="Pozivi Ministarstva" title="Pozivi i rokovi" text="Prijava se podnosi elektronski dok je poziv otvoren; nakon odluke ovdje se objavljuje lista korisnika s iznosima.">
        {all.length ? (
          <ul className="grid gap-6 lg:grid-cols-3">{[...open, ...closed].map((c) => <CallCard key={c.slug} c={c} />)}</ul>
        ) : <Note>Trenutno nema objavljenih poziva. Novi pozivi objavljuju se ovdje i među vijestima.</Note>}
        {all.some((c) => c.isDemo) && <Note>Primjer javnog poziva za prikaz modula. Iznosi, rokovi i uslovi nisu stvarni.</Note>}
      </Sub>

      {news.items.length > 0 && (
        <Sub eyebrow="Objave" title="Obavještenja o pozivima i nabavkama" text="Tekstovi poziva, odluke i obavještenja objavljeni među vijestima." acts={[{ label: 'Sve objave', href: '/vijesti?type=JAVNI_POZIV', v: 'secondary', arrow: true }]}>
          <div className="grid gap-x-6 lg:grid-cols-2 [&>*:nth-last-child(-n+2)]:lg:border-b">
            {news.items.map((p) => <NewsRow key={p.id} href={`/vijesti/${p.slug}`} img={p.coverImage} tag={<BlogTag tone="brand">{POST_TYPE[p.type]}</BlogTag>} date={`${dateShort(p.publishedAt)}${p.deadline ? ` · rok ${dateShort(p.deadline)}` : ''}${p.isDemo ? ' · Demo' : ''}`} title={p.title} />)}
          </div>
        </Sub>
      )}

      <Sub bg="bg-[#f5f5f5]" eyebrow="Otvoreni podaci" title="Liste korisnika i pozivi" text="Liste korisnika svakog poziva dostupne su u CSV-u na stranici poziva, a svi pozivi kao JSON." acts={[{ label: 'Pozivi (JSON)', href: '/api/calls', v: 'primary', arrow: true }, { label: 'Status prijave', href: '/e-usluge/status', v: 'secondary' }]} />
      <StatusBanner />
    </>
  );
}
