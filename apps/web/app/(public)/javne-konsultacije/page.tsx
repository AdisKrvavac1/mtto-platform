import Link from 'next/link';
import { apiSafe } from '@/lib/api';
import { dateLong } from '@/lib/format';
import { KINDS, PHASE, type ConsultationSummary } from '@/lib/consultations';
import { Badge, Card, Container, PageHero } from '@/components/uui';
import { ArrowRight, MessageChatSquare } from '@untitledui/icons';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Javne konsultacije', description: 'Nacrti propisa, planova i zahtjevi za okolišne dozvole na javnom uvidu: pošaljite primjedbu i pratite izvještaj.' };

export default async function ConsultationsPage() {
  const all = await apiSafe<ConsultationSummary[]>('/consultations', []);
  const open = all.filter((c) => c.phase === 'OTVORENA' || c.phase === 'NAJAVLJENA');
  const past = all.filter((c) => c.phase === 'ZATVORENA' || c.phase === 'IZVJESTAJ');
  const Item = ({ c }: { c: ConsultationSummary }) => (
    <li>
      <Link href={`/javne-konsultacije/${c.slug}`} className="group block h-full">
        <Card className="uui-lift flex h-full flex-col p-6">
          <div className="flex flex-wrap items-center gap-2"><Badge tone={PHASE[c.phase].tone} dot>{PHASE[c.phase].label}</Badge><Badge tone="gray">{KINDS[c.kind] ?? c.kind}</Badge>{c.isDemo && <Badge tone="warning">Demo</Badge>}</div>
          <h2 className="mt-4 text-[18px] leading-7 font-semibold text-[#171717] group-hover:text-[var(--br-700)]">{c.title}</h2>
          {c.summary && <p className="mt-2 line-clamp-3 flex-1 text-[14px] text-[#525252]">{c.summary}</p>}
          <p className="mt-5 flex items-center justify-between gap-3 border-t border-[#e5e5e5] pt-4 text-[14px] text-[#525252]">
            <span>{c.phase === 'NAJAVLJENA' ? `Počinje ${dateLong(c.opensAt)}` : c.phase === 'OTVORENA' ? `Primjedbe do ${dateLong(c.closesAt)}` : `${c.commentCount} primjedbi`}</span>
            <ArrowRight size={16} className="text-[var(--br-700)]" />
          </p>
        </Card>
      </Link>
    </li>
  );
  return (
    <>
      <PageHero crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Javne konsultacije' }]} eyebrow="Učešće javnosti" title="Javne konsultacije"
        stats={[{ label: 'U toku', value: all.filter((c) => c.phase === 'OTVORENA').length }, { label: 'Objavljenih izvještaja', value: all.filter((c) => c.phase === 'IZVJESTAJ').length }]}>
        Nacrti propisa, planova i zahtjevi za okolišne dozvole na javnom uvidu. Pošaljite primjedbu do roka; nakon roka Ministarstvo objavljuje izvještaj s odgovorom na svaku primjedbu.
      </PageHero>
      <section className="bg-white pb-20 pt-12 md:pt-16">
        <Container>
          <h2 className="text-[24px] leading-8 font-semibold text-[#171717]">Otvorene za primjedbe</h2>
          {open.length === 0 ? (
            <Card className="mt-6 p-8 text-center"><MessageChatSquare size={28} className="mx-auto text-[#a3a3a3]" /><p className="mt-4 text-[16px] text-[#525252]">Trenutno nema otvorenih konsultacija. Nove objavljujemo i u vijestima i <Link href="/obavijesti" className="font-semibold text-[var(--br-700)] hover:underline">obavijestima</Link>.</p></Card>
          ) : <ul className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">{open.map((c) => <Item key={c.slug} c={c} />)}</ul>}
          {past.length > 0 && (<>
            <h2 className="mt-16 text-[24px] leading-8 font-semibold text-[#171717]">Završene</h2>
            <ul className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">{past.map((c) => <Item key={c.slug} c={c} />)}</ul>
          </>)}
        </Container>
      </section>
    </>
  );
}
