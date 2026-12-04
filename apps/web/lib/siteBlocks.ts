/* Izgled portala (builder): oblik blokova, zadane vrijednosti i spajanje sa sačuvanim sadržajem iz CMS-a. */

export type Link = { label: string; href: string };
export type Img = { src: string; srcMobile?: string; alt?: string };

export type NavItem = { href: string; label: string; desc?: string; icon?: string; badge?: string };
export type NavGroup = { title: string; items: NavItem[] };
export type NavFeature = { title: string; more?: { href: string; label: string }; cards: { img: string; title: string; text: string; href: string; cta: string }[] };
export type Nav = { label: string; href?: string; hidden?: boolean; groups?: NavGroup[]; feature?: NavFeature; match?: string[] };

export type HeaderBlock = { topText: string; showAqi: boolean; showRisk: boolean; showClock: boolean; nav: Nav[] };

export type FooterBlock = {
  newsletterTitle: string; newsletterText: string; newsletterBadge: string; showNewsletter: boolean;
  about: string; phoneLabel: string; phone: string;
  columns: { title: string; links: Link[] }[];
  social: { network: string; url: string }[];
  copyright: string;
};

export type SectionId = 'hero' | 'destinations' | 'sectors' | 'news' | 'eko' | 'areas' | 'gis' | 'registers' | 'cta';
export type Card = { img: string; alt: string; title: string; text: string; href: string };
export type IconCard = { icon: string; title: string; text: string; href: string; cta: string };
export type Head = { eyebrow: string; title: string; text: string; moreLabel?: string; moreHref?: string };

export type HomeBlock = {
  sections: { id: SectionId; enabled: boolean }[];
  hero: { badge: string; badgeText: string; badgeHref: string; title: string; titleAccent: string; text: string; primaryLabel: string; primaryHref: string; primaryIcon: string; secondaryLabel: string; secondaryHref: string; secondaryIcon: string; interval: number; overlayColor: string; overlayOpacity: number; slides: Img[] };
  destinations: { cta: string; items: Card[] };
  sectors: { icon: string; title: string; text: string; cta: string; items: Omit<IconCard, 'cta'>[] };
  news: Head & { callsTitle: string; archiveLabel: string; archiveHref: string; showDemoCalls: boolean; infoTitle: string; infoText: string; phone: string };
  eko: Head;
  areas: Head & { items: Card[] };
  gis: Head & { img: string; alt: string; tags: string; kicker: string; cardTitle: string; cardText: string; buttonLabel: string; href: string };
  registers: Head & { items: IconCard[] };
  cta: { source: 'call' | 'custom'; badge: string; title: string; text: string; img: string; primaryLabel: string; primaryHref: string; secondaryLabel: string; secondaryHref: string };
};

export const SECTION_LABEL: Record<SectionId, string> = {
  hero: 'Hero (fotografije)', destinations: 'Destinacije', sectors: 'Sektori', news: 'Aktualnosti i konkursi',
  eko: 'Eko-monitoring', areas: 'Zaštićena područja', gis: 'GIS registar', registers: 'Službeni registri', cta: 'Istaknuti javni poziv',
};

export const DEFAULT_NAV: Nav[] = [
  { label: 'Naslovna', href: '/', match: [] },
  { label: 'Vijesti', href: '/vijesti', match: ['/vijesti'] },
  {
    label: 'E-usluge i registri', match: ['/e-usluge', '/registri', '/zivotne-situacije', '/transparentnost'],
    groups: [
      { title: 'E-usluge', items: [
        { href: '/zivotne-situacije', label: 'Životne situacije', desc: 'Šta vam treba, korak po korak.', icon: 'compass' },
        { href: '/e-usluge', label: 'Centar e-usluga', desc: 'Registri, obrasci i javni uvidi na jednom mjestu.', icon: 'globe' },
        { href: '/e-usluge/obrasci', label: 'Elektronski zahtjevi', desc: 'Podnesite zahtjev i pratite status predmeta.', icon: 'edit' },
        { href: '/javni-pozivi', label: 'Javni pozivi', desc: 'Otvoreni pozivi, rokovi i online prijava.', icon: 'ticket' },
        { href: '/propisi', label: 'Propisi i obrasci', desc: 'Zakoni, pravilnici i obrasci zahtjeva.', icon: 'file' },
        { href: '/transparentnost', label: 'Transparentnost', desc: 'Budžet, nabavke i pristup informacijama.', icon: 'scales' },
      ] },
      { title: 'Registri', items: [
        { href: '/registri', label: 'Svi registri', desc: 'Pretraga, CSV i otvoreni podaci.', icon: 'database' },
        { href: '/registri/okolisne-dozvole', label: 'Okolišne dozvole', desc: 'Javni registar izdatih dozvola.', icon: 'file-search' },
        { href: '/registri/ugostiteljski-objekti', label: 'Ugostiteljski objekti', desc: 'Kategorizirani smještaj, izvoz u CSV.', icon: 'building' },
        { href: '/turisticki-vodici', label: 'Turistički vodiči', desc: 'Stručni ispit i licenciranje.', icon: 'users' },
        { href: '/registri/turisticke-zajednice', label: 'Turističke zajednice', desc: 'Upisnik i kontakti.', icon: 'building' },
        { href: '/registri/upravljanje-otpadom', label: 'Upravljanje otpadom', desc: 'Registar operatera otpada.', icon: 'trash', badge: 'Faza 2' },
      ] },
    ],
    feature: { title: 'Brzi pristup', cards: [
      { img: '/hero/neretva-m.jpg', title: 'Prijava ekološkog incidenta', text: 'Deponija, požar ili zagađenje vode: pošaljite lokaciju i fotografiju.', href: '/eko-rizik/prijava', cta: 'Prijavi incident' },
      { img: '/hero/mostar-m.jpg', title: 'Interaktivna GIS karta', text: 'Dozvole, objekti i zaštićena područja na jednoj karti.', href: '/mapa', cta: 'Otvori kartu' },
    ] },
  },
  { label: 'Natječaji', href: '/javni-pozivi', match: ['/javni-pozivi'] },
  { label: 'Propisi i obrasci', href: '/propisi', match: ['/propisi'] },
  { label: 'Trgovina', href: '/trgovina', match: ['/trgovina', '/inspekcija'] },
  {
    label: 'Turizam i baština', match: ['/turizam-i-bastina', '/turisticki-vodici', '/foto-albumi'],
    groups: [
      { title: 'Turizam', items: [
        { href: '/turizam-i-bastina', label: 'Turizam i baština', desc: 'Destinacija HNK, UNESCO baština i poticaji.', icon: 'sun' },
        { href: '/turisticki-vodici', label: 'Turistički vodiči', desc: 'Ispit, licence i registar vodiča.', icon: 'users' },
        { href: '/registri/ugostiteljski-objekti', label: 'Ugostiteljski objekti', desc: 'Kategorizacija smještaja.', icon: 'building' },
        { href: '/turizam-i-bastina/boravisna-taksa', label: 'Boravišna taksa', desc: 'Prijava gostiju na prijava.ba.', icon: 'file' },
      ] },
      { title: 'Baština i priroda', items: [
        { href: '/foto-albumi/hutovo-blato', label: 'Foto albumi', desc: 'Galerije zaštićenih područja.', icon: 'image' },
        { href: '/zastita-okolisa#podrucja', label: 'Zaštićena područja', desc: 'Blidinje, Hutovo blato, Kanjon Neretve.', icon: 'waves' },
        { href: '/mapa', label: 'GIS karta', desc: 'Turističke lokacije na karti.', icon: 'map-1' },
      ] },
    ],
    feature: { title: 'Destinacije', more: { href: '/turizam-i-bastina', label: 'Sve destinacije' }, cards: [
      { img: '/hero/mostar-m.jpg', title: 'Stari most, Mostar', text: 'UNESCO svjetska baština u srcu kantona.', href: '/turizam-i-bastina', cta: 'Saznaj više' },
      { img: '/hero/pocitelj-m.jpg', title: 'Počitelj', text: 'Kulturno-historijska cjelina na Neretvi.', href: '/turizam-i-bastina', cta: 'Saznaj više' },
    ] },
  },
  {
    label: 'Zaštita okoliša', match: ['/zastita-okolisa', '/eko-rizik', '/mapa'],
    groups: [
      { title: 'Okoliš', items: [
        { href: '/zastita-okolisa', label: 'Zaštita okoliša', desc: 'Dozvole, javni uvidi i zaštićena područja.', icon: 'waves' },
        { href: '/registri/okolisne-dozvole', label: 'Okolišne dozvole', desc: 'Registar s rokovima i dosjeima.', icon: 'file-search' },
        { href: '/registri/upravljanje-otpadom', label: 'Upravljanje otpadom', desc: 'Registar operatera otpada.', icon: 'trash', badge: 'Faza 2' },
      ] },
      { title: 'Rizici', items: [
        { href: '/eko-rizik', label: 'Eko-rizik HNK', desc: 'Požari, poplave, klizišta i kvalitet zraka.', icon: 'alert' },
        { href: '/zastita-okolisa/kvalitet-zraka', label: 'Kvalitet zraka', desc: 'Indeks po općinama, pragovi i prognoza.', icon: 'wind' },
        { href: '/eko-rizik/prijava', label: 'Prijava incidenta', desc: 'Prijavite deponiju, požar ili zagađenje.', icon: 'pin-alert' },
        { href: '/mapa', label: 'GIS karta', desc: 'Dozvole i zaštićena područja na karti.', icon: 'map-1' },
      ] },
    ],
    feature: { title: 'Uživo', more: { href: '/eko-rizik/krizni', label: 'Krizni prikaz' }, cards: [
      { img: '/hero/neretva-m.jpg', title: 'Protok Neretve i rizici', text: 'Satelitska žarišta, meteo upozorenja i GloFAS prognoza.', href: '/eko-rizik', cta: 'Otvori Eko-rizik' },
      { img: '/fig/tile-hutovo.jpg', title: 'Hutovo blato', text: 'Ramsarsko stanište uz donji tok Neretve.', href: '/foto-albumi/hutovo-blato', cta: 'Foto album' },
    ] },
  },
  { label: 'O nama', href: '/o-nama', match: ['/o-nama'] },
  { label: 'Kontakt', href: '/o-nama#kontakt', match: [] },
];

export const DEFAULT_HEADER: HeaderBlock = { topText: 'Službeni portal Ministarstva · Hercegovačko-neretvanski kanton', showAqi: true, showRisk: true, showClock: true, nav: DEFAULT_NAV };

export const DEFAULT_FOOTER: FooterBlock = {
  newsletterTitle: 'Novosti Ministarstva na e-mail', newsletterText: 'Vijesti, javni pozivi i upozorenja direktno u vaš sandučić.', newsletterBadge: '', showNewsletter: true,
  about: 'Službeni portal Ministarstva nadležnog za unutarnju trgovinu, razvoj održivog turizma i očuvanje prirodne baštine sliva Neretve i jadranskog primorja.',
  phoneLabel: 'Info-desk', phone: '+387 36 551 823',
  columns: [
    { title: 'Resori', links: [{ label: 'Unutarnja trgovina', href: '/trgovina' }, { label: 'Turizam i baština', href: '/turizam-i-bastina' }, { label: 'Zaštita okoliša', href: '/zastita-okolisa' }, { label: 'Inspekcija', href: '/inspekcija' }, { label: 'O Ministarstvu', href: '/o-nama' }] },
    { title: 'E-usluge', links: [{ label: 'Životne situacije', href: '/zivotne-situacije' }, { label: 'Elektronski zahtjevi', href: '/e-usluge/obrasci' }, { label: 'Status predmeta', href: '/e-usluge/status' }, { label: 'Javni pozivi', href: '/javni-pozivi' }, { label: 'Propisi i obrasci', href: '/propisi' }] },
    { title: 'Registri', links: [{ label: 'Svi registri', href: '/registri' }, { label: 'Okolišne dozvole', href: '/registri/okolisne-dozvole' }, { label: 'Ugostiteljski objekti', href: '/registri/ugostiteljski-objekti' }, { label: 'Turistički vodiči', href: '/turisticki-vodici' }, { label: 'GIS karta', href: '/mapa' }] },
    { title: 'Okoliš uživo', links: [{ label: 'Eko-rizik HNK', href: '/eko-rizik' }, { label: 'Kvalitet zraka', href: '/zastita-okolisa/kvalitet-zraka' }, { label: 'Prijava incidenta', href: '/eko-rizik/prijava' }, { label: 'Krizni prikaz', href: '/eko-rizik/krizni' }, { label: 'Neradni dani', href: '/trgovina/neradni-dani' }] },
    { title: 'Informacije', links: [{ label: 'Vijesti', href: '/vijesti' }, { label: 'Transparentnost', href: '/transparentnost' }, { label: 'Javne konsultacije', href: '/javne-konsultacije' }, { label: 'Obavijesti i RSS', href: '/obavijesti' }, { label: 'Otvoreni podaci', href: '/otvoreni-podaci' }, { label: 'Pristup informacijama', href: '/o-nama#upit' }, { label: 'Zaštita podataka', href: '/zastita-podataka' }, { label: 'Kontakt', href: '/o-nama#kontakt' }, { label: 'Prijava za službenike', href: '/admin/prijava' }] },
  ],
  social: [{ network: 'facebook', url: '' }, { network: 'instagram', url: '' }],
  copyright: 'Ministarstvo trgovine, turizma i zaštite okoliša HNK. Sva prava zadržana.',
};

export const DEFAULT_HOME: HomeBlock = {
  sections: (['hero', 'destinations', 'sectors', 'news', 'eko', 'areas', 'gis', 'registers', 'cta'] as SectionId[]).map((id) => ({ id, enabled: true })),
  hero: {
    badge: 'Održivi razvoj', badgeText: 'Prirodna baština HNK', badgeHref: '/zastita-okolisa',
    title: 'Prirodna baština, održivi turizam i transparentna uprava:', titleAccent: 'od Makljena do Jadranskog mora',
    text: 'Ravnoteža turističkog rasta, očuvanja kraških krajolika i smaragdnog kanjona Neretve, uz europske standarde zaštite prirode u srcu Hercegovine.',
    primaryLabel: 'Istraži zaštićena područja', primaryHref: '/zastita-okolisa', primaryIcon: 'map',
    secondaryLabel: 'Eko-monitoring uživo', secondaryHref: '/eko-rizik', secondaryIcon: 'waves',
    interval: 5,
    overlayColor: '#171717',
    overlayOpacity: 60,
    slides: [
      { src: '/hero/blagaj-tekija.jpg', srcMobile: '/hero/blagaj-tekija-m.jpg', alt: 'Vrelo Bune i tekija u Blagaju' },
      { src: '/hero/neum-aerial.jpg', alt: 'Neumski zaljev iz zraka' },
      { src: '/hero/pocitelj-2.jpg', alt: 'Počitelj na Neretvi' },
      { src: '/hero/neretva.jpg', srcMobile: '/hero/neretva-m.jpg', alt: 'Kanjon Neretve' },
      { src: '/hero/mostar.jpg', srcMobile: '/hero/mostar-m.jpg', alt: 'Stari most u Mostaru' },
    ],
  },
  destinations: {
    cta: 'Saznaj više',
    items: [
      { img: '/hero/neum-aerial.jpg', alt: 'Neumski zaljev iz zraka', title: 'Neumski zaljev', text: 'Jedini izlaz Bosne i Hercegovine na Jadransko more i kupališni turizam.', href: '/turizam-i-bastina' },
      { img: '/hero/neretva-m.jpg', alt: 'Kanjon rijeke Neretve', title: 'Kanjon Neretve', text: 'Smaragdni riječni koridor od Konjica do Čapljine, rafting i kajak.', href: '/zastita-okolisa' },
      { img: '/fig/tile-hutovo.jpg', alt: 'Park prirode Hutovo blato', title: 'Hutovo blato', text: 'Ramsarsko područje i park prirode, zimovalište ptica selica.', href: '/foto-albumi/hutovo-blato' },
    ],
  },
  sectors: {
    icon: 'zap-fast', title: 'Četiri temeljna sektora ministarstva', text: 'Svaki resor djeluje kroz specijalizirane odjele s jasno definiranim zakonskim nadležnostima.', cta: 'Saznaj više',
    items: [
      { icon: 'book-open', title: 'Sektor za trgovinu i tržišni nadzor', text: 'Provedba propisa o unutarnjoj trgovini, nadzor radnog vremena i neradne nedjelje, zaštita potrošača i praćenje cijena osnovnih namirnica.', href: '/trgovina' },
      { icon: 'zap', title: 'Sektor za turizam i ugostiteljstvo', text: 'Razvoj i promocija turizma, kategorizacija ugostiteljskih objekata, stručni ispiti za turističke vodiče i razvoj cikloturizma.', href: '/turizam-i-bastina' },
      { icon: 'message-smile', title: 'Sektor za zaštitu okoliša i prirode', text: 'Okolišne dozvole, planiranje upravljanja otpadom, praćenje stanja okoliša sliva Neretve i parkovi prirode Hutovo blato i Blidinje.', href: '/zastita-okolisa' },
      { icon: 'chart-breakout', title: 'Sektor za pravne, opće i financijske poslove', text: 'Usklađenost s propisima Vlade HNK, javne nabavke, pisarnica, budžet i zahtjevi za slobodan pristup informacijama.', href: '/transparentnost' },
    ],
  },
  news: {
    eyebrow: 'Informativni bilten', title: 'Aktualnosti i vijesti resora', text: 'Najnovije vijesti, saopćenja i javni pozivi Ministarstva.', moreLabel: 'Sve objave', moreHref: '/vijesti',
    callsTitle: 'Konkursi i javni uvidi', archiveLabel: 'Arhiva natječaja i odluka', archiveHref: '/javni-pozivi', showDemoCalls: true,
    infoTitle: 'Info-desk Ministarstva', infoText: 'Rad sa strankama radnim danom 08:30–12:00, Braće Fejića bb, Mostar.', phone: '+387 36 551 823',
  },
  eko: { eyebrow: 'Mreža mjernih podataka', title: 'Eko-monitoring uživo', text: 'Kvalitet zraka (Copernicus CAMS), meteo upozorenja (Meteoalarm) i protok rijeka (GloFAS) za područje kantona.' },
  areas: {
    eyebrow: 'Resor zaštite okoliša i prirode', title: 'Zaštićena područja i prirodni rezervati', text: 'Čuvarske službe, valorizacija kraških fenomena i planovi upravljanja zaštićenim krajolicima.', moreLabel: 'Zaštita okoliša', moreHref: '/zastita-okolisa',
    items: [
      { title: 'Blidinje i Čvrsnica', text: 'Planinski plato i nekropola stećaka.', img: '/fig/pa-blidinje.jpg', alt: 'Park prirode Blidinje', href: '/zastita-okolisa' },
      { title: 'Hutovo blato', text: 'Submediteranska močvara i stanište ptica.', img: '/fig/tile-hutovo.jpg', alt: 'Park prirode Hutovo blato', href: '/foto-albumi/hutovo-blato' },
      { title: 'Vrelo Bune, Blagaj', text: 'Krško vrelo i tekija pod liticom.', img: '/hero/blagaj-m.jpg', alt: 'Vrelo Bune i tekija u Blagaju', href: '/turizam-i-bastina' },
      { title: 'Kanjon Neretve', text: 'Riječni koridor od Konjica do Čapljine.', img: '/hero/neretva-m.jpg', alt: 'Kanjon Neretve', href: '/zastita-okolisa' },
      { title: 'Počitelj', text: 'Kulturno-historijska cjelina na lijevoj obali Neretve.', img: '/hero/pocitelj-2.jpg', alt: 'Počitelj na Neretvi', href: '/turizam-i-bastina' },
      { title: 'Neumsko primorje', text: 'Obala i more pod posebnom zaštitom prostornog plana.', img: '/hero/neum-m.jpg', alt: 'Neumsko primorje', href: '/turizam-i-bastina' },
    ],
  },
  gis: {
    eyebrow: 'WGS-84', title: 'GIS registar zaštićenih područja', text: 'Dozvole, ugostiteljski objekti, zaštićena područja i projekti na jednoj karti.',
    img: '/fig/pa-blidinje.jpg', alt: 'Park prirode Blidinje', tags: 'Posušje, Tomislavgrad, Jablanica', kicker: 'Park prirode', cardTitle: 'Blidinje i Masna Luka',
    cardText: 'Planinski plato između Čvrsnice i Vran planine, stanište munike i nekropole stećaka.', buttonLabel: 'Otvori punu GIS kartu', href: '/mapa',
  },
  registers: {
    eyebrow: 'Administrativne baze podataka', title: 'Službeni registri i e-evidencije', text: 'Javni registri s pretragom, izvozom u CSV i otvorenim podacima.', moreLabel: 'Centar e-usluga', moreHref: '/e-usluge',
    items: [
      { icon: 'building', title: 'Registar ugostiteljskih objekata', text: '{objekti} kategoriziranih objekata u 9 općina i gradova, s pretragom i izvozom u CSV.', href: '/registri/ugostiteljski-objekti', cta: 'Pretraži registar' },
      { icon: 'file', title: 'Registar okolišnih dozvola', text: '{dozvole} dozvola za postrojenja, energetske objekte i deponije, s rokovima važenja.', href: '/registri/okolisne-dozvole', cta: 'Uvid u dozvole' },
      { icon: 'users', title: 'Ispiti za turističke vodiče', text: 'Stručni ispit za turističke vodiče, rokovi prijave i registar licenciranih vodiča.', href: '/turisticki-vodici', cta: 'Prijavi ispit' },
    ],
  },
  cta: {
    source: 'call', badge: 'Za udruženja i privredu', title: '', text: '', img: '',
    primaryLabel: 'Prijavi projekt online', primaryHref: '', secondaryLabel: 'Kriteriji i upute', secondaryHref: '',
  },
};

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
/** Sačuvano preko zadanog: objekti se spajaju po poljima, nizovi i vrijednosti se zamjenjuju u cjelini. */
export function merge<T>(base: T, saved: unknown): T {
  if (!isObj(saved) || !isObj(base)) return (saved === undefined || saved === null ? base : (saved as T));
  const out: Record<string, unknown> = { ...base };
  for (const [k, v] of Object.entries(saved)) out[k] = k in out && isObj(out[k]) && isObj(v) ? merge(out[k], v) : v ?? out[k];
  return out as T;
}

/** Redoslijed sekcija: sačuvani redoslijed, a nove sekcije iz koda dodaju se na kraj. */
export function sectionsOf(h: HomeBlock) {
  const seen = new Set(h.sections.map((s) => s.id));
  return [...h.sections.filter((s) => s.id in SECTION_LABEL), ...DEFAULT_HOME.sections.filter((s) => !seen.has(s.id))];
}

/** Aktivni meni za stavku: zadani „match“ ili prvi dio adresa iz stavke i njenih grupa. */
export function matchOf(n: Nav): string[] {
  if (n.match) return n.match;
  const hrefs = [n.href, ...(n.groups ?? []).flatMap((g) => g.items.map((i) => i.href))].filter((h): h is string => !!h && h !== '/' && h.startsWith('/'));
  return [...new Set(hrefs.map((h) => '/' + h.split(/[/?#]/)[1]))];
}

export const SOCIAL: Record<string, { label: string; d: string }> = {
  facebook: { label: 'Facebook', d: 'M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12Z' },
  instagram: { label: 'Instagram', d: 'M12 2.2c3.2 0 3.6 0 4.8.1 3.3.1 4.8 1.7 4.9 4.9.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 3.2-1.7 4.8-4.9 4.9-1.3.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-3.3-.1-4.8-1.7-4.9-4.9C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8C2.4 3.9 3.9 2.4 7.2 2.3c1.2-.1 1.6-.1 4.8-.1Zm0 4.8a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0 8.2a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4Zm5.2-9.6a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Z' },
  youtube: { label: 'YouTube', d: 'M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8ZM9.7 15V9l5.8 3-5.8 3Z' },
  linkedin: { label: 'LinkedIn', d: 'M20.4 2H3.6A1.6 1.6 0 0 0 2 3.6v16.8A1.6 1.6 0 0 0 3.6 22h16.8a1.6 1.6 0 0 0 1.6-1.6V3.6A1.6 1.6 0 0 0 20.4 2ZM8 19H5V9.5h3V19ZM6.5 8.2a1.7 1.7 0 1 1 0-3.5 1.7 1.7 0 0 1 0 3.5ZM19 19h-3v-4.6c0-1.1 0-2.5-1.5-2.5S12.8 13 12.8 14.3V19h-3V9.5h2.8v1.3a3.1 3.1 0 0 1 2.8-1.5c3 0 3.6 2 3.6 4.5V19Z' },
  x: { label: 'X', d: 'M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.3L5.3 21H2.2l7.2-8.3L1.9 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z' },
};

/**
 * Zadani sadržaj za instituciju koja nije MTTO (ADR 0037): bez teksta, fotografija, kontakata i resornih sekcija MTTO-a.
 * Naziv institucije dolazi iz /admin/platforma; sve ostalo institucija uređuje u Izgledu portala.
 */
export function neutralDefaults(t: { name: string; shortName?: string }): { home: HomeBlock; header: HeaderBlock; footer: FooterBlock } {
  const name = t.name || 'Institucija';
  const nav: Nav[] = [
    { label: 'Naslovna', href: '/', match: [] },
    { label: 'Vijesti', href: '/vijesti', match: ['/vijesti'] },
    {
      label: 'E-usluge', match: ['/e-usluge', '/registri', '/zivotne-situacije', '/transparentnost'],
      groups: [{ title: 'E-usluge', items: [
        { href: '/zivotne-situacije', label: 'Životne situacije', desc: 'Šta vam treba, korak po korak.', icon: 'compass' },
        { href: '/e-usluge/obrasci', label: 'Elektronski zahtjevi', desc: 'Podnesite zahtjev i pratite status predmeta.', icon: 'edit' },
        { href: '/registri', label: 'Javni registri', desc: 'Pretraga, CSV i otvoreni podaci.', icon: 'database' },
        { href: '/transparentnost', label: 'Transparentnost', desc: 'Budžet, nabavke i pristup informacijama.', icon: 'scales' },
      ] }],
    },
    { label: 'Javni pozivi', href: '/javni-pozivi', match: ['/javni-pozivi'] },
    // resorni modul: vidi se samo kad je 'promet' uključen (lib/features.ts)
    { label: 'Red vožnje', href: '/red-voznje', match: ['/red-voznje'] },
    { label: 'Propisi i obrasci', href: '/propisi', match: ['/propisi'] },
    { label: 'O nama', href: '/o-nama', match: ['/o-nama'] },
    { label: 'Kontakt', href: '/o-nama#kontakt', match: [] },
  ];
  const header: HeaderBlock = { topText: `Službeni portal · ${name}`, showAqi: false, showRisk: false, showClock: true, nav };
  const footer: FooterBlock = {
    newsletterTitle: 'Novosti na e-mail', newsletterText: 'Vijesti i javni pozivi direktno u vaš sandučić.', newsletterBadge: '', showNewsletter: true,
    about: `Službeni portal: ${name}.`, phoneLabel: 'Kontakt', phone: '',
    columns: [
      { title: 'E-usluge', links: [{ label: 'Životne situacije', href: '/zivotne-situacije' }, { label: 'Elektronski zahtjevi', href: '/e-usluge/obrasci' }, { label: 'Status predmeta', href: '/e-usluge/status' }, { label: 'Javni pozivi', href: '/javni-pozivi' }] },
      { title: 'Informacije', links: [{ label: 'Vijesti', href: '/vijesti' }, { label: 'Propisi i obrasci', href: '/propisi' }, { label: 'Transparentnost', href: '/transparentnost' }, { label: 'Obavijesti i RSS', href: '/obavijesti' }, { label: 'O nama', href: '/o-nama' }] },
    ],
    social: [],
    copyright: `${name}. Sva prava zadržana.`,
  };
  const on = new Set<SectionId>(['hero', 'news']);
  const home: HomeBlock = {
    ...DEFAULT_HOME,
    sections: DEFAULT_HOME.sections.map((s) => ({ id: s.id, enabled: on.has(s.id) })),
    hero: {
      ...DEFAULT_HOME.hero,
      badge: t.shortName || 'Portal', badgeText: 'E-usluge i informacije', badgeHref: '/e-usluge/obrasci',
      title: name, titleAccent: '',
      text: 'Vijesti, javni pozivi, propisi i elektronski zahtjevi na jednom mjestu.',
      primaryLabel: 'Elektronski zahtjevi', primaryHref: '/e-usluge/obrasci', primaryIcon: 'edit',
      secondaryLabel: 'Sve vijesti', secondaryHref: '/vijesti', secondaryIcon: 'globe',
      slides: [], overlayColor: '#062343', overlayOpacity: 100,
    },
    destinations: { ...DEFAULT_HOME.destinations, items: [] },
    sectors: { ...DEFAULT_HOME.sectors, title: 'Sektori', text: '', items: [] },
    news: {
      ...DEFAULT_HOME.news, eyebrow: 'Aktualnosti', title: 'Vijesti i saopćenja', text: `Najnovije vijesti i javni pozivi: ${name}.`,
      callsTitle: 'Javni pozivi', archiveLabel: 'Svi javni pozivi', showDemoCalls: false,
      infoTitle: 'Kontakt', infoText: 'Radno vrijeme i adresu institucija unosi u Izgledu portala.', phone: '',
    },
    areas: { ...DEFAULT_HOME.areas, items: [] },
    registers: { ...DEFAULT_HOME.registers, items: [] },
    cta: { ...DEFAULT_HOME.cta, badge: '', primaryLabel: 'Prijava na poziv', secondaryLabel: 'Kriteriji i upute' },
  };
  return { home, header, footer };
}

/** Zadani blokovi za instituciju: MTTO ima svoj sadržaj, ostale neutralan. */
export function defaultsFor(t?: { id?: string; name?: string; shortName?: string } | null) {
  if (!t?.id || t.id === 'mtto') return { home: DEFAULT_HOME, header: DEFAULT_HEADER, footer: DEFAULT_FOOTER };
  return neutralDefaults({ name: t.name ?? t.id, shortName: t.shortName });
}
