import Link from 'next/link';
import { apiSafe } from '@/lib/api';
import { PageHero } from '@/components/uui';
import { Note, RegTable, SectorCard, ServiceCard, Sub } from '@/components/home/D';
import { BookOpen01, Building07, Edit05, MessageChatSquare, Route } from '@untitledui/icons';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Turistički vodiči i kategorizacija' };

const PARTS: [typeof Edit05, string, string][] = [
  [Edit05, 'Pismeni dio', 'Test iz propisa o turizmu, kulturno-historijske baštine i geografije kantona.'],
  [MessageChatSquare, 'Usmeni dio', 'Razgovor pred komisijom o odabranim lokalitetima i pravilima struke.'],
  [Route, 'Praktični dio', 'Vođenje kraće ture na terenu uz ocjenu komunikacije i sadržaja.'],
];
const STEPS: [string, string][] = [['Prijava na ispit', 'obrazac zahtjeva i dokaz o stručnoj spremi.'], ['Uplata takse', 'prema važećem rješenju o naknadama.'], ['Polaganje ispita', 'pismeni, usmeni i praktični dio.'], ['Izdavanje iskaznice', 'upis u registar licenciranih vodiča.']];
const KINDS: [string, string][] = [['Hoteli 4★ i 5★', 'Komisijski pregled, usklađenost sa standardima kvaliteta i sadržajima.'], ['Hoteli 1★–3★, pansioni i moteli', 'Minimalni tehnički uslovi, sigurnost i sanitarni zahtjevi.'], ['Kampovi, eko sela i kuće za odmor', 'Uslovi smještaja, priključci i zaštita okoliša.']];

/** 03f Turistički vodiči (Figma 315:84342 / 315:85050). */
export default async function GuidesPage() {
  const stats = await apiSafe<{ facilities: number }>('/stats', { facilities: 0 });
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Svi registri', href: '/registri' }, { label: 'Turistički vodiči' }]}
        eyebrow="Sektor za turizam i ugostiteljstvo"
        title="Stručni ispiti, licenciranje vodiča i kategorizacija objekata"
        search={{ action: '/propisi', placeholder: 'Pretraži obrasce za ispit' }}
        actions={<Link href="/registri/ugostiteljski-objekti">Registar objekata</Link>}
        stats={[{ label: 'Kategoriziranih objekata', value: String(stats.facilities) }, { label: 'Licencirani vodiči', value: 'Faza 2' }, { label: 'Dijela stručnog ispita', value: '3' }, { label: 'UNESCO lokaliteta', value: '2' }]}
      >
        Kako položiti stručni ispit za turističkog vodiča, dobiti službenu iskaznicu i podnijeti zahtjev za kategorizaciju ugostiteljskog objekta u HNK.
      </PageHero>

      {/* 05 · Stručni ispit */}
      <Sub id="ispit" bg="bg-[var(--br-25)]" eyebrow="Stručni ispit" title="Struktura ispita za turističkog vodiča" text="Ispit se polaže pred komisijom Ministarstva. Termini rokova objavljuju se među vijestima i javnim pozivima.">
        <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
          {PARTS.map(([I, t, x]) => <SectorCard key={t} icon={<I size={22} />} title={t} text={x} cta="Literatura" href="/propisi?q=vodi" photo={null} />)}
        </div>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-12">
          <div className="flex flex-col gap-3 lg:flex-1">
            <p className="text-[14px] leading-5 font-semibold text-[var(--br-600)]">Postupak</p>
            <h2 className="text-[30px] leading-[38px] font-semibold text-[#171717] lg:text-[36px] lg:leading-[44px]">Prijava u četiri koraka</h2>
            <ol className="flex flex-col gap-3">
              {STEPS.map(([t, x], i) => <li key={t} className="flex gap-4 text-[18px] leading-[31px] text-[#404040]"><span className="mt-0.5 flex h-7 min-w-[27px] shrink-0 items-center justify-center rounded-[6px] bg-[var(--br-700)] text-[14px] leading-5 font-semibold text-white">{i + 1}</span><span><b className="font-semibold text-[#171717]">{t}</b> — {x}</span></li>)}
            </ol>
          </div>
          <div className="lg:w-[400px] lg:shrink-0"><ServiceCard icon={<BookOpen01 size={22} />} tag="Propisi" title="Literatura i obrasci za pripremu" text="Pravilnik, ispitna pitanja i obrazac prijave nalaze se u Dokumentima i propisima." meta="Ispitni materijali" cta="Otvori propise i obrasce" href="/propisi?q=vodi" /></div>
        </div>
      </Sub>

      {/* 06 · Kategorizacija */}
      <Sub id="kategorizacija" bg="bg-[var(--br-50)]" eyebrow="Kategorizacija" title="Kategorizacija ugostiteljskih objekata" text="Rješenje o kategoriji izdaje Ministarstvo nakon pregleda objekta i minimalno-tehničkih uslova." acts={[{ label: 'Registar objekata', href: '/registri/ugostiteljski-objekti', v: 'secondary', arrow: true }]}>
        <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
          {KINDS.map(([t, x]) => <ServiceCard key={t} icon={<Building07 size={22} />} tag="Kategorizacija" title={t} text={x} meta="Rok: 30 dana" cta="Zahtjev za kategorizaciju" href="/e-usluge/obrasci/zahtjev-za-kategorizaciju" />)}
        </div>
      </Sub>

      {/* 07 · Registar vodiča (Faza 2) */}
      <Sub bg="bg-[var(--br-900)]" dark gap="gap-6" eyebrow="Faza 2" title="Registar licenciranih turističkih vodiča">
        <div className="flex flex-col gap-6 overflow-hidden rounded-[20px] bg-white pb-6">
          <RegTable head={['Broj iskaznice · vodič', 'Jezici · područje', 'Važi do', 'Status']} rows={[]} empty="" />
          <div className="px-4 lg:px-6"><Note>Registar vodiča objavljuje se u Fazi 2. Podaci o licenciranim vodičima prenose se iz arhive Sektora za turizam.</Note></div>
        </div>
      </Sub>

      {/* 08 · Pitanja */}
      <Sub bg="bg-[#f5f5f5]" gap="gap-6" eyebrow="Kontakt sektora" title="Pitanje o ispitu ili kategorizaciji?" text="Edina Jogunović, Sektor za turizam · radnim danima 08:00–16:00" acts={[{ label: '036 552 498', href: 'tel:+38736552498', v: 'primary', arrow: true }, { label: 'turizam@mtto.gov.ba', href: 'mailto:turizam@mtto.gov.ba', v: 'secondary' }]} />
    </>
  );
}
