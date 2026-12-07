// Red vožnje (ADR 0038, pilot za Ministarstvo prometa i veza): pretraga polazaka od stanice do stanice za izabrani dan.
// Obrazac radi bez JavaScripta (GET), rezultat je tabela s polaskom, dolaskom i trajanjem.
import { apiSafe } from '@/lib/api';
import { Badge, Card, Container, PageHero } from '@/components/uui';
import { Bus, SwitchVertical01 } from '@untitledui/icons';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Red vožnje', description: 'Polasci javnog prijevoza od stanice do stanice, po danima, i sve linije sa stanicama.' };

type Stop = { name: string; min: number };
type Line = { id: string; code: string; name: string; carrier: string; kind: string; stops: Stop[]; departures: { time: string; days: string }[]; validFrom: string | null; validTo: string | null; note: string; demo: boolean };
type Trip = { lineId: string; code: string; name: string; carrier: string; from: string; to: string; departs: string; arrives: string; minutes: number; nextDay: boolean; demo: boolean };

const DAY: Record<string, string> = { R: 'radni dan', S: 'subota', N: 'nedjelja i praznik' };
const KIND: Record<string, string> = { gradski: 'Gradski', prigradski: 'Prigradski', medjugradski: 'Međugradski' };
const dur = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} h ${m % 60 ? `${m % 60} min` : ''}` : `${m} min`).trim();
const daysLabel = (d: string) => d.split('').map((x) => ({ R: 'R', S: 'S', N: 'N' }[x])).join(' ');
const field = 'h-11 w-full rounded-[8px] border border-[#d4d4d4] bg-white px-3.5 text-[16px] text-[#171717] shadow-[0_1px_2px_rgba(10,13,18,0.05)] focus:border-[var(--br-300)] focus:outline-none focus:ring-4 focus:ring-[var(--br-ring)]';

export default async function TimetablePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Sarajevo' });
  const from = (sp.od ?? '').slice(0, 120), to = (sp.do ?? '').slice(0, 120);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(sp.dan ?? '') ? sp.dan! : today;
  const [lines, stops, res] = await Promise.all([
    apiSafe<Line[]>('/transport/lines', []),
    apiSafe<string[]>('/transport/stops', []),
    from && to ? apiSafe<{ date: string; dayType: string; trips: Trip[] } | null>(`/transport/search?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&date=${date}`, null) : Promise.resolve(null),
  ]);
  const anyDemo = lines.some((l) => l.demo);
  return (
    <>
      <PageHero crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Red vožnje' }]} eyebrow="Javni prijevoz" title="Red vožnje"
        stats={[{ label: 'Linija', value: lines.length }, { label: 'Stanica', value: stops.length }]}>
        Pronađite polaske od stanice do stanice za izabrani dan. Vremena su planirana; prijevoznik može imati izmjene.
      </PageHero>
      <section className="bg-white pb-20 pt-12 md:pt-16">
        <Container>
          {anyDemo && <p className="mb-6 rounded-[12px] bg-[#fffaeb] px-4 py-3 text-[14px] leading-5 text-[#93370d] ring-1 ring-[#fedf89]"><strong>Demo podaci.</strong> Linije, vremena i prijevoznici na ovoj stranici služe za prezentaciju i nisu stvarni.</p>}
          <Card className="p-4 md:p-6">
            <form method="get" className="grid gap-4 md:grid-cols-[1fr_auto_1fr_200px_auto] md:items-end">
              <label className="block"><span className="mb-1.5 block text-[14px] leading-5 font-medium text-[#404040]">Od stanice</span>
                <input name="od" defaultValue={from} list="stanice" required autoComplete="off" className={field} placeholder="npr. Mostar" /></label>
              <span className="hidden pb-3 text-[#a3a3a3] md:block" aria-hidden><SwitchVertical01 size={20} className="rotate-90" /></span>
              <label className="block"><span className="mb-1.5 block text-[14px] leading-5 font-medium text-[#404040]">Do stanice</span>
                <input name="do" defaultValue={to} list="stanice" required autoComplete="off" className={field} placeholder="npr. Čapljina" /></label>
              <label className="block"><span className="mb-1.5 block text-[14px] leading-5 font-medium text-[#404040]">Dan</span>
                <input type="date" name="dan" defaultValue={date} className={field} /></label>
              <button type="submit" className="inline-flex h-11 items-center justify-center gap-2 rounded-[8px] bg-[var(--br-600)] px-5 text-[16px] font-semibold text-white hover:bg-[var(--br-700)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--br-600)]">Prikaži polaske</button>
              <datalist id="stanice">{stops.map((s) => <option key={s} value={s} />)}</datalist>
            </form>
          </Card>

          {res && (
            <div className="mt-8" aria-live="polite">
              <h2 className="text-[20px] leading-[30px] font-semibold text-[#171717]">{from} → {to}</h2>
              <p className="mt-1 text-[14px] text-[#525252]">{new Date(`${res.date}T12:00:00`).toLocaleDateString('bs-BA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · {DAY[res.dayType]} · {res.trips.length} polazaka</p>
              {res.trips.length === 0 ? (
                <Card className="mt-4 p-8 text-center"><Bus size={28} className="mx-auto text-[#a3a3a3]" /><p className="mt-4 text-[16px] text-[#525252]">Nema polazaka za ovaj dan. Provjerite nazive stanica i smjer, ili izaberite drugi dan.</p></Card>
              ) : (
                <div tabIndex={0} role="region" aria-label="Tabela, može se pomjerati vodoravno" className="mt-4 overflow-x-auto rounded-[12px] ring-1 ring-[#e5e5e5]">
                  <table className="w-full min-w-[560px] text-left text-[14px]">
                    <thead className="bg-[#fafafa] text-[12px] font-semibold text-[#525252]"><tr><th scope="col" className="px-4 py-3">Polazak</th><th scope="col" className="px-4 py-3">Dolazak</th><th scope="col" className="px-4 py-3">Trajanje</th><th scope="col" className="px-4 py-3">Linija</th><th scope="col" className="px-4 py-3">Prijevoznik</th></tr></thead>
                    <tbody className="divide-y divide-[#e5e5e5]">
                      {res.trips.map((t, k) => (
                        <tr key={k}>
                          <td className="px-4 py-3 text-[16px] font-semibold text-[#171717] tabular-nums">{t.departs}<span className="block text-[12px] font-normal text-[#6b6b6b]">{t.from}</span></td>
                          <td className="px-4 py-3 text-[16px] text-[#171717] tabular-nums">{t.arrives}{t.nextDay && <span className="ml-1 text-[12px] text-[#6b6b6b]">(sutra)</span>}<span className="block text-[12px] text-[#6b6b6b]">{t.to}</span></td>
                          <td className="px-4 py-3 text-[#525252]">{dur(t.minutes)}</td>
                          <td className="px-4 py-3"><span className="font-semibold text-[#404040]">{t.code}</span> <span className="text-[#525252]">{t.name}</span></td>
                          <td className="px-4 py-3 text-[#525252]">{t.carrier || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          <h2 className="mt-16 text-[24px] leading-8 font-semibold text-[#171717]">Sve linije</h2>
          {lines.length === 0 ? <p className="mt-4 text-[16px] text-[#525252]">Još nema objavljenih linija.</p> : (
            <ul className="mt-6 grid gap-4 md:grid-cols-2">
              {lines.map((l) => (
                <li key={l.id}>
                  <Card className="p-5">
                    <div className="flex flex-wrap items-center gap-2"><span className="rounded-[6px] bg-[var(--br-50)] px-2 py-0.5 text-[14px] font-semibold text-[var(--br-700)]">{l.code}</span><Badge tone="gray">{KIND[l.kind] ?? l.kind}</Badge>{l.demo && <Badge tone="warning">DEMO</Badge>}</div>
                    <h3 className="mt-3 text-[16px] leading-6 font-semibold text-[#171717]">{l.name}</h3>
                    {l.carrier && <p className="text-[14px] text-[#525252]">{l.carrier}</p>}
                    <details className="mt-3 group">
                      <summary className="cursor-pointer text-[14px] font-semibold text-[var(--br-700)]">Stanice i polasci</summary>
                      <ol className="mt-3 space-y-1 text-[14px] text-[#404040]">{l.stops.map((s, k) => <li key={k} className="flex justify-between gap-3"><span>{s.name}</span><span className="tabular-nums text-[#6b6b6b]">+{s.min} min</span></li>)}</ol>
                      <p className="mt-3 text-[12px] font-semibold text-[#525252]">Polasci s prve stanice (R radni dan, S subota, N nedjelja i praznik)</p>
                      <ul className="mt-1 flex flex-wrap gap-1.5">{l.departures.map((d, k) => <li key={k} className="rounded-[6px] bg-[#f5f5f5] px-2 py-1 text-[12px] leading-[18px] tabular-nums text-[#404040]">{d.time} <span className="text-[#6b6b6b]">{daysLabel(d.days)}</span></li>)}</ul>
                      {l.note && <p className="mt-3 text-[12px] leading-[18px] text-[#525252]">{l.note}</p>}
                    </details>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </Container>
      </section>
    </>
  );
}
