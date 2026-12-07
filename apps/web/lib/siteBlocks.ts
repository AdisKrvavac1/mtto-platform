/* Izgled portala (builder): oblik blokova, zadane vrijednosti i spajanje sa sačuvanim sadržajem iz CMS-a. */

export type Link = { label: string; href: string };
export type Img = { src: string; srcMobile?: string; alt?: string };

export type NavItem = { href: string; label: string; desc?: string; icon?: string; badge?: string };
export type NavGroup = { title: string; items: NavItem[] };
export type NavFeature = { title: string; more?: { href: string; label: string }; cards: { img: string; title: string; text: string; href: string; cta: string }[] };
/** Mega meni (Figma 203:67441): lijevo sivi stupac s običnim linkovima, desno do 3 kategorije s najviše 4 stavke. `feature` (brze kartice) se više ne prikazuje. */
export type NavLinks = { title: string; items: Link[] };
/** Istaknuta kartica u mega meniju (Figma D / Mega meni, desna tamna kartica). */
export type NavSpot = { title: string; text: string; label: string; href: string };
export type Nav = { label: string; href?: string; hidden?: boolean; groups?: NavGroup[]; links?: NavLinks; feature?: NavFeature; spot?: NavSpot; match?: string[] };
export const MEGA_MAX = 4;
/** Apstraktne teksture kartica sektora (stil Figma „Tekstura — izohipse krša“); rezerva kad kartica nema fotografiju. */
export const SECTOR_TEXTURES = ['/portal/sektor-trgovina.svg', '/portal/sektor-turizam.svg', '/portal/sektor-okolis.svg', '/portal/sektor-inspekcija.svg'];
export const TEXTURE_BY_ICON: Record<string, string> = { bag: SECTOR_TEXTURES[0], cart: SECTOR_TEXTURES[0], 'map-fold': SECTOR_TEXTURES[1], sun: SECTOR_TEXTURES[1], leaf: SECTOR_TEXTURES[2], waves: SECTOR_TEXTURES[2], 'shield-check': SECTOR_TEXTURES[3], shield: SECTOR_TEXTURES[3] };

export type HeaderBlock = { topText: string; showAqi: boolean; showRisk: boolean; showClock: boolean; nav: Nav[] };

export type FooterBlock = {
  newsletterTitle: string; newsletterText: string; newsletterBadge: string; showNewsletter: boolean;
  about: string; phoneLabel: string; phone: string;
  columns: { title: string; links: Link[] }[];
  social: { network: string; url: string }[];
  copyright: string;
};

export type SectionId = 'hero' | 'destinations' | 'sectors' | 'news' | 'eko' | 'areas' | 'gis' | 'registers' | 'cta';
export type Card = { img: string; alt: string; title: string; text: string; href: string; kicker?: string };
export type IconCard = { icon: string; title: string; text: string; href: string; cta: string };
export type Head = { eyebrow: string; title: string; text: string; moreLabel?: string; moreHref?: string; secondaryLabel?: string; secondaryHref?: string };
/** Red kontakta (ikona, oznaka, vrijednost, opcionalni link: tel:, mailto: ili adresa). */
export type InfoRow = { icon: string; label: string; value: string; href?: string };
/** Žuti banner „Status predmeta“ ispod eko-monitoringa. */
export type StatusBlock = { show: boolean; icon?: string; title: string; text: string; textShort?: string; placeholder: string; button: string };

export type HomeBlock = {
  sections: { id: SectionId; enabled: boolean }[];
  hero: { badge: string; badgeText: string; badgeTextShort?: string; textShort?: string; badgeHref: string; title: string; titleAccent: string; text: string; primaryLabel: string; primaryHref: string; primaryIcon: string; secondaryLabel: string; secondaryHref: string; secondaryIcon: string; interval: number; overlayColor: string; overlayOpacity: number; slides: Img[];
    /** @deprecated stara kartica pretrage u heroju (prije Figme 12/2026, hero 448:88431); više se ne prikazuje */
    showSearch?: boolean; searchPlaceholder?: string; searchPlaceholderShort?: string; searchButton?: string; chips?: Link[] };
  destinations: { cta: string; items: Card[] };
  sectors: { eyebrow?: string; icon: string; title: string; text: string; cta: string; moreLabel?: string; moreHref?: string; items: (Omit<IconCard, 'cta'> & { img?: string; alt?: string })[] };
  news: Head & { readLabel?: string; emptyText?: string; callsTitle: string; archiveLabel: string; archiveHref: string; showDemoCalls: boolean; infoTitle: string; infoText: string; phone: string };
  eko: Head & { airTitle?: string; airHref?: string; riverTitle?: string; riverHref?: string; warnTitle?: string; warnHref?: string; showLegend?: boolean; status?: StatusBlock };
  areas: Head & { linkLabel?: string; items: Card[] };
  gis: Head & { img: string; alt: string; tags: string; kicker: string; cardTitle: string; cardText: string; buttonLabel: string; href: string; showMap?: boolean; rows?: InfoRow[] };
  registers: Head & { linkLabel?: string; items: IconCard[] };
  cta: { source: 'call' | 'custom'; badge: string; title: string; text: string; img: string; primaryLabel: string; primaryHref: string; secondaryLabel: string; secondaryHref: string };
};

export const SECTION_LABEL: Record<SectionId, string> = {
  hero: 'Hero (slider fotografija)', destinations: 'Destinacije (stari dizajn)', sectors: 'Sektori', news: 'Vijesti',
  eko: 'Eko-monitoring i Status predmeta', areas: 'Zaštićena područja', gis: 'Kontakt i karta', registers: 'Službeni registri', cta: 'Istaknuti javni poziv',
};

/** Glavni meni 1:1 prema Figmi „Pravac D — Dizajn sistem“ › K04 Navigacija (D / Mega meni, D / Mobilni meni). */
export const DEFAULT_NAV: Nav[] = [
  { label: 'Naslovna', href: '/', match: [] },
  { label: 'Vijesti', href: '/vijesti', match: ['/vijesti'] },
  {
    label: 'E-usluge i registri', match: ['/e-usluge', '/registri', '/zivotne-situacije', '/transparentnost'],
    groups: [
      { title: 'E-usluge', items: [
        { href: '/zivotne-situacije', label: 'Životne situacije' },
        { href: '/e-usluge', label: 'Centar e-usluga' },
        { href: '/e-usluge/obrasci', label: 'Elektronski zahtjevi' },
        { href: '/javni-pozivi', label: 'Javni pozivi' },
      ] },
      { title: 'Registri', items: [
        { href: '/registri', label: 'Svi registri' },
        { href: '/registri/okolisne-dozvole', label: 'Okolišne dozvole' },
        { href: '/registri/ugostiteljski-objekti', label: 'Ugostiteljski objekti' },
        { href: '/turisticki-vodici', label: 'Turistički vodiči' },
      ] },
    ],
    spot: { title: 'Info-desk Ministarstva', text: 'Rad sa strankama radnim danom 08:30–12:00, Braće Fejića bb, Mostar.', label: '+387 36 551 823', href: 'tel:+38736551823' },
  },
  { label: 'Natječaji', href: '/javni-pozivi', match: ['/javni-pozivi'] },
  { label: 'Propisi i obrasci', href: '/propisi', match: ['/propisi'] },
  { label: 'Trgovina', href: '/trgovina', match: ['/trgovina'] },
  {
    label: 'Turizam i baština', match: ['/turizam-i-bastina', '/turisticki-vodici', '/foto-albumi'],
    groups: [
      { title: 'Turizam', items: [
        { href: '/turizam-i-bastina', label: 'Turizam i baština' },
        { href: '/turisticki-vodici', label: 'Turistički vodiči' },
        { href: '/registri/ugostiteljski-objekti', label: 'Ugostiteljski objekti' },
        { href: '/turizam-i-bastina/boravisna-taksa', label: 'Boravišna taksa' },
      ] },
      { title: 'Baština i priroda', items: [
        { href: '/foto-albumi', label: 'Foto albumi' },
        { href: '/zastita-okolisa#podrucja', label: 'Zaštićena područja' },
        { href: '/mapa', label: 'GIS karta' },
      ] },
    ],
    spot: { title: 'Ispiti za turističke vodiče', text: 'Stručni ispit za turističke vodiče, rokovi prijave i registar licenciranih vodiča.', label: 'Prijavi ispit', href: '/turisticki-vodici' },
  },
  {
    label: 'Zaštita okoliša', match: ['/zastita-okolisa', '/eko-rizik', '/mapa'],
    groups: [
      { title: 'Okoliš', items: [
        { href: '/zastita-okolisa', label: 'Zaštita okoliša' },
        { href: '/registri/okolisne-dozvole', label: 'Okolišne dozvole' },
        { href: '/registri/upravljanje-otpadom', label: 'Upravljanje otpadom', badge: 'Faza 2' },
      ] },
      { title: 'Rizici', items: [
        { href: '/eko-rizik', label: 'Eko-rizik HNK' },
        { href: '/zastita-okolisa/kvalitet-zraka', label: 'Kvalitet zraka' },
        { href: '/eko-rizik/prijava', label: 'Prijava incidenta' },
        { href: '/mapa', label: 'GIS karta' },
      ] },
    ],
    spot: { title: 'Eko-monitoring uživo', text: 'Kvalitet zraka (Copernicus CAMS), meteo upozorenja (Meteoalarm) i protok rijeka (GloFAS) za područje kantona.', label: 'Karta rizika', href: '/eko-rizik' },
  },
  { label: 'Kontakt', href: '/kontakt', match: ['/kontakt'] },
];

export const DEFAULT_HEADER: HeaderBlock = { topText: 'Službeni portal Ministarstva trgovine, turizma i zaštite okoliša HNK', showAqi: true, showRisk: true, showClock: true, nav: DEFAULT_NAV };

export const DEFAULT_FOOTER: FooterBlock = {
  newsletterTitle: 'Novosti Ministarstva na e-mail', newsletterText: 'Vijesti, javni pozivi i upozorenja direktno u vaš sandučić.', newsletterBadge: '', showNewsletter: true,
  about: 'Službeni portal Ministarstva nadležnog za unutarnju trgovinu, razvoj održivog turizma i očuvanje prirodne baštine sliva Neretve i jadranskog primorja.',
  phoneLabel: 'Info-desk', phone: '+387 36 551 823',
  columns: [
    { title: 'Resori', links: [{ label: 'Unutarnja trgovina', href: '/trgovina' }, { label: 'Turizam i baština', href: '/turizam-i-bastina' }, { label: 'Zaštita okoliša', href: '/zastita-okolisa' }, { label: 'Inspekcija', href: '/inspekcija' }, { label: 'O Ministarstvu', href: '/o-nama' }] },
    { title: 'E-usluge', links: [{ label: 'Životne situacije', href: '/zivotne-situacije' }, { label: 'Elektronski zahtjevi', href: '/e-usluge/obrasci' }, { label: 'Status predmeta', href: '/e-usluge/status' }, { label: 'Javni pozivi', href: '/javni-pozivi' }, { label: 'Propisi i obrasci', href: '/propisi' }] },
    { title: 'Registri', links: [{ label: 'Svi registri', href: '/registri' }, { label: 'Okolišne dozvole', href: '/registri/okolisne-dozvole' }, { label: 'Ugostiteljski objekti', href: '/registri/ugostiteljski-objekti' }, { label: 'Turistički vodiči', href: '/turisticki-vodici' }, { label: 'GIS karta', href: '/mapa' }] },
    { title: 'Okoliš uživo', links: [{ label: 'Eko-rizik HNK', href: '/eko-rizik' }, { label: 'Kvalitet zraka', href: '/zastita-okolisa/kvalitet-zraka' }, { label: 'Prijava incidenta', href: '/eko-rizik/prijava' }, { label: 'Krizni prikaz', href: '/eko-rizik/krizni' }, { label: 'Neradni dani', href: '/trgovina/neradni-dani' }] },
    { title: 'Informacije', links: [{ label: 'Vijesti', href: '/vijesti' }, { label: 'Transparentnost', href: '/transparentnost' }, { label: 'Pristup informacijama', href: '/kontakt#upit' }, { label: 'Kontakt', href: '/kontakt' }, { label: 'Prijava na portal', href: '/admin/prijava' }, { label: 'Obavijesti i RSS', href: '/obavijesti' }, { label: 'Otvoreni podaci', href: '/otvoreni-podaci' }, { label: 'Zaštita podataka', href: '/zastita-podataka' }, { label: 'Prijava sigurnosnog propusta', href: '/sigurnost' }, { label: 'Javne konsultacije', href: '/javne-konsultacije' }] },
  ],
  social: [{ network: 'facebook', url: '' }, { network: 'instagram', url: '' }],
  copyright: 'Ministarstvo trgovine, turizma i zaštite okoliša HNK. Sva prava zadržana.',
};

export const DEFAULT_HOME: HomeBlock = {
  // redoslijed sekcija po Figmi 241:64609 (žuti banner Status predmeta ide odmah iza eko-monitoringa)
  sections: (['hero', 'sectors', 'news', 'registers', 'eko', 'areas', 'gis', 'cta', 'destinations'] as SectionId[]).map((id) => ({ id, enabled: id !== 'destinations' })),
  hero: {
    badge: '', badgeText: 'HNK · od Makljena do Jadrana', badgeTextShort: '', badgeHref: '',
    title: 'Prirodna baština, održivi turizam i', titleAccent: 'transparentna uprava.',
    text: 'Ravnoteža turističkog rasta, očuvanja kraških krajolika i smaragdnog kanjona Neretve — uz europske standarde zaštite prirode i otvorenu, digitalnu upravu.',
    textShort: '',
    primaryLabel: 'Centar e-usluga', primaryHref: '/e-usluge', primaryIcon: '',
    secondaryLabel: 'Najnovije vijesti', secondaryHref: '/vijesti', secondaryIcon: '',
    interval: 6,
    overlayColor: '#171717',
    overlayOpacity: 60,
    slides: [
      { src: '/hero/blagaj.jpg', srcMobile: '/hero/blagaj-m.jpg', alt: 'Vrelo Bune, Blagaj' },
      { src: '/hero/neretva.jpg', srcMobile: '/hero/neretva-m.jpg', alt: 'Kanjon Neretve' },
      { src: '/fig/pa-blidinje.jpg', alt: 'Park prirode Blidinje' },
      { src: '/hero/pocitelj.jpg', srcMobile: '/hero/pocitelj-m.jpg', alt: 'Počitelj' },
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
    eyebrow: 'Resori ministarstva', icon: '', title: 'Četiri temeljna sektora ministarstva', text: 'Svaki resor djeluje kroz specijalizirane odjele s jasno definiranim zakonskim nadležnostima.', cta: 'Nadležnosti', moreLabel: 'Organizacija ministarstva', moreHref: '/o-nama',
    items: [
      { icon: 'bag', img: '/portal/sektor-trgovina.svg', alt: '', title: 'Unutarnja trgovina', text: 'Radno vrijeme, zaštita potrošača i samoprocjena trgovaca.', href: '/trgovina' },
      { icon: 'map-fold', img: '/portal/sektor-turizam.svg', alt: '', title: 'Turizam i ugostiteljstvo', text: 'Kategorizacija objekata, turistički vodiči i turističke zajednice.', href: '/turizam-i-bastina' },
      { icon: 'leaf', img: '/portal/sektor-okolis.svg', alt: '', title: 'Zaštita okoliša', text: 'Okolišne dozvole, otpad, zaštićena područja i kvalitet zraka.', href: '/zastita-okolisa' },
      { icon: 'shield-check', img: '/portal/sektor-inspekcija.svg', alt: '', title: 'Inspekcija', text: 'Nadzor i prijava nepravilnosti ili okolišnog incidenta.', href: '/inspekcija' },
    ],
  },
  news: {
    eyebrow: 'Informativni bilten', title: 'Aktualnosti i vijesti resora', text: 'Najnovije vijesti, saopćenja i javni pozivi Ministarstva.', moreLabel: 'Sve vijesti', moreHref: '/vijesti',
    secondaryLabel: 'Pretplata na e-bilten', secondaryHref: '/obavijesti', readLabel: 'Pročitaj objavu', emptyText: 'Još nema objavljenih vijesti.',
    callsTitle: 'Konkursi i javni uvidi', archiveLabel: 'Arhiva natječaja i odluka', archiveHref: '/javni-pozivi', showDemoCalls: true,
    infoTitle: 'Info-desk Ministarstva', infoText: 'Rad sa strankama radnim danom 08:30–12:00, Braće Fejića bb, Mostar.', phone: '+387 36 551 823',
  },
  eko: {
    eyebrow: 'Mreža mjernih podataka', title: 'Eko-monitoring uživo', text: 'Kvalitet zraka (Copernicus CAMS), meteo upozorenja (Meteoalarm) i protok rijeka (GloFAS) za područje kantona.',
    secondaryLabel: 'Metodologija i izvori', secondaryHref: '/zastita-okolisa/kvalitet-zraka', moreLabel: 'Otvori kartu okoliša', moreHref: '/eko-rizik',
    airTitle: 'Zrak · Mostar', airHref: '/zastita-okolisa/kvalitet-zraka', riverTitle: 'Neretva · {rijeka}', riverHref: '/eko-rizik', warnTitle: 'Meteo upozorenja · HNK', warnHref: '/eko-rizik', showLegend: true,
    status: { show: true, icon: 'file', title: 'Status predmeta', text: 'Unesite broj predmeta i pogledajte u kojoj je fazi vaš zahtjev — bez poziva i dolaska na šalter.', textShort: 'Unesite broj predmeta i pogledajte u kojoj je fazi vaš zahtjev.', placeholder: 'Broj predmeta', button: 'Provjeri status' },
  },
  areas: {
    eyebrow: 'Resor zaštite okoliša i prirode', title: 'Zaštićena područja i prirodni rezervati', text: 'Čuvarske službe, valorizacija kraških fenomena i planovi upravljanja zaštićenim krajolicima.', moreLabel: 'Sva područja', moreHref: '/zastita-okolisa', secondaryLabel: 'Karta područja', secondaryHref: '/mapa', linkLabel: 'Istraži',
    items: [
      { kicker: 'Park prirode', title: 'Blidinje i Čvrsnica', text: 'Planinski plato i nekropola stećaka.', img: '/fig/pa-blidinje.jpg', alt: 'Park prirode Blidinje', href: '/zastita-okolisa' },
      { kicker: 'Park prirode', title: 'Hutovo blato', text: 'Submediteranska močvara i stanište ptica.', img: '/fig/tile-hutovo.jpg', alt: 'Park prirode Hutovo blato', href: '/foto-albumi/hutovo-blato' },
      { kicker: 'Spomenik prirode', title: 'Vrelo Bune, Blagaj', text: 'Krško vrelo i tekija pod liticom.', img: '/hero/blagaj-m.jpg', alt: 'Vrelo Bune i tekija u Blagaju', href: '/turizam-i-bastina' },
      { kicker: 'Riječni koridor', title: 'Kanjon Neretve', text: 'Riječni koridor od Konjica do Čapljine.', img: '/hero/neretva-m.jpg', alt: 'Kanjon Neretve', href: '/zastita-okolisa' },
    ],
  },
  gis: {
    eyebrow: 'Kontakt i lokacija', title: 'GIS registar i kontakt ministarstva', text: 'Dozvole, ugostiteljski objekti, zaštićena područja i projekti na jednoj karti.',
    img: '', alt: '', tags: '', kicker: '', cardTitle: 'Info-desk Ministarstva',
    cardText: '', buttonLabel: 'Upute do nas', href: 'https://www.google.com/maps/search/?api=1&query=Bra%C4%87e+Fej%C4%87a+bb%2C+Mostar',
    secondaryLabel: 'Kontakt obrazac', secondaryHref: '/kontakt#upit', showMap: true,
    rows: [
      { icon: 'pin', label: 'Adresa', value: 'Braće Fejića bb, Mostar' },
      { icon: 'clock', label: 'Rad sa strankama', value: 'Radnim danom 08:30–12:00' },
      { icon: 'phone', label: 'Telefon', value: '036 551 823', href: 'tel:+38736551823' },
      { icon: 'mail', label: 'E-mail', value: 'info@mtto.gov.ba', href: 'mailto:info@mtto.gov.ba' },
    ],
  },
  registers: {
    eyebrow: 'Administrativne baze podataka', title: 'Službeni registri i e-evidencije', text: 'Javno dostupni registri ministarstva s pretragom, filtrima i preuzimanjem podataka.', moreLabel: 'Svi registri', moreHref: '/registri', secondaryLabel: 'Otvoreni podaci', secondaryHref: '/otvoreni-podaci', linkLabel: 'Pretraži',
    items: [
      { icon: 'database', title: 'Ugostiteljski objekti', text: 'Rješenja i kategorizacija ugostiteljskih objekata na području kantona.', href: '/registri/ugostiteljski-objekti', cta: '{objekti} zapisa' },
      { icon: 'database', title: 'Zaštićena područja', text: 'Proglašena i predložena zaštićena područja s granicama i planovima upravljanja.', href: '/mapa', cta: '{podrucja} zapisa' },
      { icon: 'database', title: 'Okolišne dozvole', text: 'Izdate okolišne dozvole, javni uvidi i rokovi važenja.', href: '/registri/okolisne-dozvole', cta: '{dozvole} zapisa' },
    ],
  },
  cta: {
    source: 'call', badge: 'Javni poziv', title: '', text: '', img: '',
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
const OLD_ORDER = 'hero,destinations,sectors,news,eko,areas,gis,registers,cta';
export function sectionsOf(h: HomeBlock) {
  // sačuvan stari zadani redoslijed (prije Figma izmjene 12/2026) prelazi na novi; ručno promijenjen redoslijed ostaje
  if (h.sections.map((s) => s.id).join(',') === OLD_ORDER) {
    const on = new Map(h.sections.map((s) => [s.id, s.enabled]));
    return DEFAULT_HOME.sections.map((s) => ({ id: s.id, enabled: on.get(s.id) ?? true }));
  }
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
    { label: 'Kontakt', href: '/kontakt', match: [] },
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
    sectors: { ...DEFAULT_HOME.sectors, eyebrow: '', title: 'Sektori', text: '', moreLabel: 'O nama', items: [] },
    eko: { ...DEFAULT_HOME.eko, status: { ...DEFAULT_HOME.eko.status!, show: false } },
    gis: { ...DEFAULT_HOME.gis, eyebrow: 'Kontakt', title: 'Kontakt i lokacija', text: '', cardTitle: 'Kontakt', href: '/kontakt', rows: [] },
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
