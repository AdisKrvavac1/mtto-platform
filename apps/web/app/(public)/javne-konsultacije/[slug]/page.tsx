import Link from 'next/link';
import { notFound } from 'next/navigation';
import { api } from '@/lib/api';
import { dateLong } from '@/lib/format';
import { COMMENT_STATUS, KINDS, PHASE, type Consultation } from '@/lib/consultations';
import { Badge, Card, Container, PageHero } from '@/components/uui';
import CommentForm from '@/components/consult/CommentForm';
import { Download01, File06, LinkExternal01 } from '@untitledui/icons';

export const dynamic = 'force-dynamic';
async function load(slug: string) {
  try { return await api<Consultation>(`/consultations/${encodeURIComponent(slug)}`); } catch (e: any) { if (e.status === 404) notFound(); throw e; }
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const c = await load((await params).slug);
  return { title: c.title, description: c.summary };
}

export default async function ConsultationPage({ params }: { params: Promise<{ slug: string }> }) {
  const c = await load((await params).slug);
  const ph = PHASE[c.phase];
  return (
    <>
      <PageHero crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Javne konsultacije', href: '/javne-konsultacije' }, { label: c.title }]} eyebrow={KINDS[c.kind] ?? c.kind} title={c.title}
        stats={[{ label: 'Početak', value: dateLong(c.opensAt) }, { label: 'Rok za primjedbe', value: dateLong(c.closesAt) }, { label: 'Primjedbi', value: c.commentCount }]}>
        {c.summary}
      </PageHero>
      <section className="bg-white pb-20 pt-12 md:pt-16">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="flex min-w-0 flex-col gap-10">
              <div className="flex flex-wrap items-center gap-2"><Badge tone={ph.tone} dot size="md">{ph.label}</Badge>{c.isDemo && <Badge tone="warning" size="md">Demo</Badge>}</div>
              {c.body && <div className="max-w-[720px] whitespace-pre-line text-[16px] leading-7 text-[#404040]">{c.body}</div>}

              {c.phase === 'OTVORENA' && (
                <div id="primjedba" className="scroll-mt-28 rounded-[12px] bg-[#fafafa] p-6 ring-1 ring-inset ring-[#e5e5e5] md:p-8">
                  <h2 className="text-[20px] leading-[30px] font-semibold text-[#171717]">Pošaljite primjedbu</h2>
                  <p className="mb-6 mt-1 text-[16px] text-[#525252]">Svaka primjedba dobija odgovor u izvještaju nakon roka.</p>
                  <CommentForm slug={c.slug} closesLabel={dateLong(c.closesAt)} />
                </div>
              )}
              {c.phase === 'NAJAVLJENA' && <p className="text-[16px] text-[#525252]">Primjedbe se primaju od {dateLong(c.opensAt)} do {dateLong(c.closesAt)}.</p>}
              {c.phase === 'ZATVORENA' && <p className="text-[16px] text-[#525252]">Rok za primjedbe je istekao. Ministarstvo razmatra {c.commentCount} primjedbi i objavljuje izvještaj s odgovorom na svaku.</p>}

              {c.phase === 'IZVJESTAJ' && (
                <section id="izvjestaj" className="scroll-mt-28">
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div><h2 className="text-[24px] leading-8 font-semibold text-[#171717]">Izvještaj o primjedbama</h2><p className="mt-1 text-[14px] text-[#525252]">Objavljen {dateLong(c.reportPublishedAt)}</p></div>
                    <a href={`/api/consultations/${c.slug}/report.csv`} className="inline-flex h-10 items-center gap-1.5 rounded-[8px] bg-white px-3.5 text-[14px] font-semibold text-[#404040] ring-1 ring-inset ring-[#d4d4d4] hover:bg-[#fafafa]"><Download01 size={20} />CSV</a>
                  </div>
                  {c.reportSummary && <p className="mt-6 max-w-[720px] whitespace-pre-line rounded-[12px] bg-[var(--br-25,#f5faff)] p-5 text-[16px] leading-7 text-[#1e3a5f] ring-1 ring-inset ring-[var(--br-100)]">{c.reportSummary}</p>}
                  {c.stats && <ul className="mt-6 flex flex-wrap gap-2">{Object.entries(c.stats).filter(([k, n]) => n > 0 && k !== 'PRIMLJENA').map(([k, n]) => <li key={k}><Badge tone={COMMENT_STATUS[k].tone} size="md">{COMMENT_STATUS[k].label}: {n}</Badge></li>)}</ul>}
                  <ol className="mt-8 flex flex-col gap-4">
                    {c.comments.map((m, i) => (
                      <li key={m.id}>
                        <Card className="p-6">
                          <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-[14px] font-semibold text-[#171717]">{i + 1}. {m.author}{m.section && <span className="font-normal text-[#737373]"> · {m.section}</span>}</p><Badge tone={COMMENT_STATUS[m.status]?.tone ?? 'gray'}>{m.statusLabel}</Badge></div>
                          <p className="mt-3 whitespace-pre-line text-[16px] leading-6 text-[#404040]">{m.text}</p>
                          {m.response && <div className="mt-4 border-l-2 border-[var(--br-300)] pl-4"><p className="text-[12px] font-semibold text-[var(--br-700)]">Odgovor Ministarstva</p><p className="mt-1 whitespace-pre-line text-[14px] leading-5 text-[#404040]">{m.response}</p></div>}
                        </Card>
                      </li>
                    ))}
                  </ol>
                  {c.comments.length === 0 && <p className="mt-6 text-[16px] text-[#525252]">U roku nije stigla nijedna primjedba.</p>}
                </section>
              )}
            </div>

            <aside className="flex flex-col gap-6">
              {c.documents.length > 0 && (
                <Card className="p-6">
                  <h2 className="text-[18px] font-semibold text-[#171717]">Dokumenti</h2>
                  <ul className="mt-4 flex flex-col gap-3">{c.documents.map((d) => (
                    <li key={d.url}><a href={d.url} target={d.url.startsWith('http') ? '_blank' : undefined} rel="noopener" className="flex items-start gap-2 text-[14px] font-semibold text-[var(--br-700)] hover:underline"><File06 size={18} className="mt-0.5 shrink-0" />{d.label}{d.url.startsWith('http') && <LinkExternal01 size={14} className="mt-1 shrink-0" />}</a></li>
                  ))}</ul>
                </Card>
              )}
              {c.permit && (
                <Card className="p-6">
                  <h2 className="text-[18px] font-semibold text-[#171717]">Okolišna dozvola</h2>
                  <p className="mt-2 text-[14px] text-[#525252]">{c.permit.operator}, {c.permit.facility}, {c.permit.municipality}</p>
                  <Link href={`/registri/okolisne-dozvole/${c.permit.id}`} className="mt-3 inline-block text-[14px] font-semibold text-[var(--br-700)] hover:underline">Dosje {c.permit.registerNumber}</Link>
                </Card>
              )}
              <Card className="p-6 text-[14px] text-[#525252]">
                <h2 className="text-[18px] font-semibold text-[#171717]">Kako se primjedbe razmatraju</h2>
                <p className="mt-2">Nakon roka Ministarstvo uz svaku primjedbu upisuje da li je prihvaćena, djelimično prihvaćena ili nije, s obrazloženjem, i objavljuje izvještaj na ovoj stranici.</p>
              </Card>
            </aside>
          </div>
        </Container>
      </section>
    </>
  );
}
