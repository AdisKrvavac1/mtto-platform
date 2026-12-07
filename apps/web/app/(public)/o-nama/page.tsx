import { apiSafe } from '@/lib/api';
import { PageHero } from '@/components/uui';
import { ArrowUpRight, Building07, Scales02, ShieldTick, ShoppingBag02, Sun, Waves } from '@untitledui/icons';
import { Sub } from '@/components/home/D';
import { tel } from '@/lib/contacts';

export const metadata = { title: 'O Ministarstvu' };


const SECTORS = [
  { n: '01', icon: ShoppingBag02, title: 'Sektor za trgovinu i tržišni nadzor', text: 'Provedba propisa o unutarnjoj trgovini, nadzor radnog vremena i neradne nedjelje, zaštita potrošača i praćenje cijena osnovnih namirnica.', tags: ['Neradna nedjelja', 'Zaštita potrošača', 'Evidencija cijena'], person: 'Nazif Nezirić', phone: '+387 36 551 823' },
  { n: '02', icon: Sun, title: 'Sektor za turizam i ugostiteljstvo', text: 'Razvoj i promocija turizma, kategorizacija ugostiteljskih objekata, stručni ispiti za turističke vodiče i razvoj cikloturizma.', tags: ['Kategorizacija objekata', 'Ispiti za vodiče', 'Razvoj Ćiro biciklističke staze'], person: 'Edina Jogunović', phone: '+387 36 552 498', email: 'turizam@mtto.gov.ba' },
  { n: '03', icon: Waves, title: 'Sektor za zaštitu okoliša i prirode', text: 'Okolišne dozvole, planiranje upravljanja otpadom, praćenje stanja okoliša sliva Neretve i parkovi prirode Hutovo blato i Blidinje.', tags: ['Okolišne dozvole', 'Kvaliteta zraka i vode', 'Zaštićena područja'], person: 'dr. sc. Zejnil Trešnjo', phone: '+387 36 551 324' },
  { n: '04', icon: Scales02, title: 'Sektor za pravne, opće i financijske poslove', text: 'Usklađenost s propisima Vlade HNK, javne nabavke, pisarnica, budžet i zahtjevi za slobodan pristup informacijama.', tags: ['Javne nabavke', 'Pristup informacijama', 'Pisarnica'], person: 'Vesna Krešić', phone: '+387 36 552 807', email: 'tajnik@mtto.gov.ba' },
];

type SectorProfile = { key: string; publicTitle: string; name: string; description: string; competences: string[]; headName: string; headTitle: string; phone: string; email: string; office: string; verified: boolean };
const ICON: Record<string, typeof Building07> = { Trgovina: ShoppingBag02, Turizam: Sun, 'Zaštita okoliša': Waves, 'Opće': Scales02, Inspekcija: ShieldTick };

export const dynamic = 'force-dynamic';

export default async function ONamaPage() {
  // Resorni odjeli iz CMS-a; ako API nije dostupan, ostaje posljednji poznati prikaz
  const api = await apiSafe<SectorProfile[] | null>('/sectors', null);
  const sectors = api ? api.map((x, i) => ({ n: String(i + 1).padStart(2, '0'), icon: ICON[x.key] ?? Building07, title: x.publicTitle || x.name, text: x.description, tags: x.competences, person: [x.headName, x.headTitle].filter(Boolean).join(', '), phone: x.phone, email: x.email || undefined }))
    : SECTORS.map((x) => ({ ...x, person: x.person as string }));
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'Resori' }, { label: 'O Ministarstvu' }]}
        eyebrow="Institucionalni profil i uprava"
        title="Ministarstvo trgovine, turizma i zaštite okoliša HNK"
        stats={[
          { label: 'Općina i gradova', value: 9 },
          { label: 'Resorna sektora', value: sectors.length },
          { label: 'Površina kantona', value: '4.401 km²' },
          { label: 'UNESCO lokaliteta', value: 2 },
        ]}
      >
        Od obronaka Makljena i vrhova Prenja do obale Jadranskog mora u Neumu – vodimo politiku održivog privrednog razvoja, očuvanja kulturno-historijske baštine i zaštite okoliša Hercegovačko-neretvanskog kantona.
      </PageHero>

      {/* KABINET (Figma 296:70755) */}
      <Sub id="kabinet" bg="bg-[var(--br-25)]" eyebrow="Izvršno vodstvo" title="Kabinet ministra i upravljanje" text="Strateške smjernice usmjerene su ka otvorenoj upravi, digitalizaciji postupaka i strogoj zaštiti javnog interesa.">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-6">
            {/* Kartica ministra: službena fotografija (Vlada HNK) */}
            <article className="flex flex-col overflow-hidden rounded-[20px] border border-[#e5e5e5] bg-white sm:flex-row">
              <img src="/ministar-balavac.webp" alt="Emil Balavac, ministar trgovine, turizma i zaštite okoliša HNK" width={800} height={1024} loading="lazy" className="aspect-square w-full object-cover object-top sm:aspect-[4/5] sm:w-[240px] sm:shrink-0 lg:w-[260px]" />
              <div className="flex flex-1 flex-col gap-4 p-5 lg:p-8">
                <span className="self-start rounded-[4px] bg-[var(--br-50)] px-2 py-0.5 text-[12px] leading-[18px] font-semibold text-[var(--br-700)]">Ministar</span>
                <div className="flex flex-col gap-1">
                  <h3 className="text-[24px] leading-8 font-semibold text-[#171717] lg:text-[30px] lg:leading-[38px]">Emil Balavac</h3>
                  <p className="text-[16px] leading-6 text-[#525252]">Ministar trgovine, turizma i zaštite okoliša Hercegovačko-neretvanskog kantona</p>
                </div>
                <p className="text-[16px] leading-6 text-[#404040]">Rukovodi radom Ministarstva, predlaže propise iz nadležnosti resora i odgovoran je Vladi HNK.</p>
                <div className="mt-auto flex flex-col gap-2 border-t border-[#e5e5e5] pt-4 text-[14px] leading-5 text-[#525252]">
                  <a href="mailto:ministar@mtto.gov.ba" className="font-semibold text-[var(--br-700)] hover:underline">ministar@mtto.gov.ba</a>
                  <a href={tel('+387 36 551 823')} className="whitespace-nowrap hover:text-[var(--br-700)] hover:underline">+387 36 551 823</a>
                </div>
              </div>
            </article>
            <div className="flex flex-col gap-6">
              <div className="flex items-center gap-4 rounded-[12px] border border-[#e5e5e5] bg-white p-5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-[8px] bg-[var(--br-50)] text-[var(--br-700)]"><Building07 size={20} /></span>
                <span><b className="block text-[16px] leading-6 font-semibold text-[#171717]">Tajništvo ministarstva — Vesna Krešić</b><span className="mt-1 block text-[14px] leading-5 text-[#525252]">Koordinacija rada sektora i najava sastanaka. <a href="mailto:tajnik@mtto.gov.ba" className="hover:text-[var(--br-700)] hover:underline">tajnik@mtto.gov.ba</a> · <a href={tel('+387 36 552 807')} className="whitespace-nowrap hover:text-[var(--br-700)] hover:underline">+387 36 552 807</a></span></span>
              </div>
              <div className="flex flex-col gap-3">
                <p className="text-[14px] leading-5 font-semibold text-[var(--br-600)]">Strateški stupovi mandata</p>
                <h3 className="text-[30px] leading-[38px] font-semibold text-[#171717]">Prioriteti</h3>
                <ul className="flex flex-col gap-3 text-[16px] leading-6 text-[#404040] lg:text-[18px] lg:leading-7">
                  {['Slobodna nedjelja i dostojanstvo radnika u trgovini', 'Europski standardi zaštite okoliša i voda', 'Digitalizacija registara i javnih usluga'].map((x) => <li key={x} className="flex items-start gap-3"><span aria-hidden className="mt-2 size-2 shrink-0 lg:mt-2.5 bg-[var(--mtto-institution-herzeg-gold)]" />{x}</li>)}
                </ul>
              </div>
            </div>
          </div>
      </Sub>

      {/* SEKTORI */}
      <Sub id="sektori" eyebrow="Organizacijska struktura" title="Sektori ministarstva" text="Svaki resor djeluje kroz specijalizirane odjele s jasno definiranim zakonskim nadležnostima.">
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {sectors.map((s) => { const I = s.icon; return (
              <div key={s.n} className="flex flex-col rounded-[16px] border border-[#e5e5e5] bg-white p-6">
                <span className="flex size-10 items-center justify-center rounded-[8px] bg-[var(--br-50)] text-[var(--br-700)]"><I size={20} /></span>
                <h3 className="mt-5 text-[18px] leading-7 font-semibold text-[#171717]">{s.title}</h3>
                <p className="mt-2 text-[14px] leading-5 text-[#525252]">{s.tags.length ? s.tags.join(', ') : s.text}</p>
                {s.person && <p className="mt-2 text-[13px] text-[#6b6b6b]">Kontakt: {s.person}{s.phone ? ` · ${s.phone}` : ''}</p>}
                {(s.phone || s.email) && <a href={s.email ? `mailto:${s.email}` : tel(s.phone)} className="mt-auto inline-flex items-center gap-1 pt-5 text-[14px] font-semibold text-[var(--br-700)]">Kontakt sektora<ArrowUpRight size={16} /></a>}
              </div>
            ); })}
          </div>
      </Sub>

      {/* UPIT (sidra #kontakt/#upit zadržana zbog starih linkova) */}
      <span id="upit" className="block" aria-hidden />
      <Sub id="kontakt" bg="bg-[var(--br-700)]" dark eyebrow="Građanski servis i transparentnost" title="Izravni upit ili zahtjev za pristup informacijama" text="Postavite upit službenicima ili podnesite zahtjev prema Zakonu o slobodi pristupa informacijama u FBiH." acts={[{ label: 'Pošalji upit', href: '/kontakt#upit', v: 'gold', arrow: true }, { label: 'Kontakt i pisarnica', href: '/kontakt', v: 'outlineDark' }]} />
    </>
  );
}
