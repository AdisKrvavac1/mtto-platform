import Link from 'next/link';
import { apiSafe } from '@/lib/api';
import type { PublicRegistry } from '@/lib/registry';
import { dateShort } from '@/lib/format';
import { PageHero } from '@/components/uui';
import { Btn, RegCard, Sub } from '@/components/home/D';
import { Database01 } from '@untitledui/icons';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Javni registri', description: 'Javni registri Ministarstva: pretraga, karta, CSV i otvoreni podaci.' };

type Item = { href: string; name: string; text: string; count?: number; updated?: string; demo?: boolean };

/** 03d Svi registri (Figma 313:80866 / 313:81520). */
export default async function RegistriesIndex() {
  const regs = await apiSafe<PublicRegistry[]>('/registries', []);
  const items: Item[] = [
    ...regs.map((r) => ({ href: `/registri/${r.slug}`, name: r.name, text: r.description, count: r.count, updated: r.updatedAt, demo: r.isDemo })),
    { href: '/registri/okolisne-dozvole', name: 'Okolišne dozvole', text: 'Izdate okolišne dozvole s rješenjima, rokovima važenja i lokacijama postrojenja.' },
    { href: '/registri/upravljanje-otpadom', name: 'Upravljanje otpadom', text: 'Evidencija dozvola i operatera za upravljanje otpadom.' },
  ];
  const dates = regs.map((r) => r.updatedAt).filter(Boolean).sort();
  const range = dates.length ? (dates[0].slice(0, 10) === dates[dates.length - 1].slice(0, 10) ? dateShort(dates[0]) : `${dateShort(dates[0]).replace(/ \d{4}\.$/, '')} – ${dateShort(dates[dates.length - 1])}`) : '';
  const n = items.length;
  return (
    <>
      <PageHero crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'E-usluge i registri', href: '/e-usluge' }, { label: 'Svi registri' }]} eyebrow="Otvoreni podaci" title="Javni registri"
        search={{ action: '/pretraga', placeholder: 'Pretraži registre' }}
        actions={<Link href="/otvoreni-podaci">Otvoreni podaci</Link>}>
        Evidencije koje Ministarstvo vodi po zakonu, na jednom mjestu. Svaki registar ima pretragu, preuzimanje za Excel i podatke za aplikacije.
      </PageHero>

      {/* 04 · Registri (tamno) */}
      <Sub bg="bg-[var(--br-900)]" dark eyebrow={`${n} ${n % 10 === 1 && n % 100 !== 11 ? 'registar' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'registra' : 'registara'}`} title="Evidencije Ministarstva" text={`${range ? `Ažurirano ${range}. ` : ''}Zapisi označeni kao Demo služe za prezentaciju.`}>
        <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
          {items.map((i) => <RegCard key={i.href} icon={<Database01 size={22} />} title={i.name} text={i.text} meta={i.count !== undefined ? `${i.count.toLocaleString('bs-BA')} zapisa${i.demo ? ' · Demo' : ''}` : 'Namjenski registar'} href={i.href} />)}
        </div>
      </Sub>

      {/* 05 · Za aplikacije */}
      <Sub bg="bg-[var(--br-25)]">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-6">
          <div className="flex max-w-[840px] flex-col gap-3">
            <p className="text-[14px] leading-5 font-semibold text-[var(--br-600)]">Otvoreni podaci</p>
            <h2 className="text-[30px] leading-[38px] font-semibold text-[#171717] lg:text-[36px] lg:leading-[44px]">Popis registara za aplikacije</h2>
            <p className="text-[16px] leading-6 text-[#525252] lg:text-[18px] lg:leading-7"><code className="font-sans">/api/registries</code> — JSON, bez prijave.</p>
          </div>
          <div className="flex flex-col items-start gap-3 lg:flex-row"><Btn a={{ label: 'Otvoreni podaci', href: '/otvoreni-podaci', v: 'primary', arrow: true }} /><Btn a={{ label: 'Preuzmi JSON', href: '/api/registries', v: 'secondary' }} /></div>
        </div>
      </Sub>
    </>
  );
}
