/* Opis polja za builder „Izgled portala“: iz ovoga CMS crta formu za svaku sekciju, zaglavlje i footer. */
import type { SectionId } from './siteBlocks';

export type Field =
  | { k: string; label: string; t: 'text' | 'textarea' | 'url' | 'image' | 'icon' | 'bool' | 'number' | 'color'; hint?: string; wide?: boolean }
  | { k: string; label: string; t: 'range'; min: number; max: number; step?: number; unit?: string; hint?: string; wide?: boolean }
  | { k: string; label: string; t: 'select'; options: [string, string][]; hint?: string }
  | { k: string; label: string; t: 'list'; item: Field[]; itemTitle: string; add: string; max?: number; hint?: string; empty?: Record<string, unknown> }
  | { k: string; label: string; t: 'group'; fields: Field[] };

const head = (more = true): Field[] => [
  { k: 'eyebrow', label: 'Nadnaslov', t: 'text' },
  { k: 'title', label: 'Naslov', t: 'text', wide: true },
  { k: 'text', label: 'Podnaslov', t: 'textarea', wide: true },
  ...(more ? [{ k: 'moreLabel', label: 'Link desno: tekst', t: 'text' }, { k: 'moreHref', label: 'Link desno: adresa', t: 'url' }] as Field[] : []),
];
const card: Field[] = [
  { k: 'img', label: 'Fotografija', t: 'image', wide: true },
  { k: 'alt', label: 'Opis fotografije (za čitače ekrana)', t: 'text', wide: true },
  { k: 'title', label: 'Naslov', t: 'text' },
  { k: 'href', label: 'Adresa linka', t: 'url' },
  { k: 'text', label: 'Tekst', t: 'textarea', wide: true },
];

export const HOME_SCHEMA: Record<SectionId, Field[]> = {
  hero: [
    { k: 'slides', label: 'Fotografije (izmjena svakih nekoliko sekundi)', t: 'list', itemTitle: 'alt', add: 'Dodaj fotografiju', max: 8, hint: 'Preporuka: 4–5 fotografija, najmanje 2000 px širine.', empty: { src: '', srcMobile: '', alt: '' },
      item: [{ k: 'src', label: 'Fotografija (desktop)', t: 'image', wide: true }, { k: 'srcMobile', label: 'Fotografija za mobilni (opcionalno, uspravnija)', t: 'image', wide: true }, { k: 'alt', label: 'Opis fotografije', t: 'text', wide: true }] },
    { k: 'interval', label: 'Trajanje jedne fotografije (sekunde)', t: 'number' },
    { k: 'overlayColor', label: 'Boja preklopa preko fotografije', t: 'color', hint: 'Tamnija boja daje bolju čitljivost bijelog teksta.' },
    { k: 'overlayOpacity', label: 'Prozirnost preklopa', t: 'range', min: 0, max: 90, step: 5, unit: '%', hint: 'Ispod 40 % tekst na svijetlim fotografijama postaje teško čitljiv.' },
    { k: 'badge', label: 'Značka', t: 'text' },
    { k: 'badgeText', label: 'Tekst uz značku', t: 'text' },
    { k: 'badgeHref', label: 'Značka vodi na', t: 'url' },
    { k: 'title', label: 'Naslov (bijeli dio)', t: 'textarea', wide: true },
    { k: 'titleAccent', label: 'Naslov (zeleni nastavak)', t: 'text', wide: true },
    { k: 'text', label: 'Tekst ispod naslova', t: 'textarea', wide: true },
    { k: 'primaryLabel', label: 'Glavno dugme: tekst', t: 'text' }, { k: 'primaryHref', label: 'Glavno dugme: adresa', t: 'url' }, { k: 'primaryIcon', label: 'Glavno dugme: ikona', t: 'icon' },
    { k: 'secondaryLabel', label: 'Drugo dugme: tekst', t: 'text' }, { k: 'secondaryHref', label: 'Drugo dugme: adresa', t: 'url' }, { k: 'secondaryIcon', label: 'Drugo dugme: ikona', t: 'icon' },
  ],
  destinations: [
    { k: 'cta', label: 'Tekst linka na karticama', t: 'text' },
    { k: 'items', label: 'Kartice', t: 'list', itemTitle: 'title', add: 'Dodaj karticu', max: 3, hint: 'Prikazuju se tri kartice.', empty: { img: '', alt: '', title: '', text: '', href: '' }, item: card },
  ],
  sectors: [
    { k: 'icon', label: 'Ikona iznad naslova', t: 'icon' },
    { k: 'title', label: 'Naslov', t: 'text', wide: true },
    { k: 'text', label: 'Tekst', t: 'textarea', wide: true },
    { k: 'cta', label: 'Tekst linka na karticama', t: 'text' },
    { k: 'items', label: 'Sektori', t: 'list', itemTitle: 'title', add: 'Dodaj sektor', max: 8, empty: { icon: 'file', title: '', text: '', href: '' },
      item: [{ k: 'icon', label: 'Ikona', t: 'icon' }, { k: 'href', label: 'Adresa', t: 'url' }, { k: 'title', label: 'Naziv', t: 'text', wide: true }, { k: 'text', label: 'Opis', t: 'textarea', wide: true }] },
  ],
  news: [
    ...head(),
    { k: 'callsTitle', label: 'Naslov kartice s konkursima', t: 'text' },
    { k: 'showDemoCalls', label: 'Prikaži demo konkurse dok nema dovoljno stvarnih', t: 'bool' },
    { k: 'archiveLabel', label: 'Dugme arhive: tekst', t: 'text' }, { k: 'archiveHref', label: 'Dugme arhive: adresa', t: 'url' },
    { k: 'infoTitle', label: 'Info-desk: naslov', t: 'text' }, { k: 'phone', label: 'Info-desk: telefon', t: 'text' },
    { k: 'infoText', label: 'Info-desk: tekst', t: 'textarea', wide: true },
  ],
  eko: head(false),
  areas: [
    ...head(),
    { k: 'items', label: 'Kartice područja', t: 'list', itemTitle: 'title', add: 'Dodaj područje', max: 12, empty: { img: '', alt: '', title: '', text: '', href: '' }, item: card },
  ],
  gis: [
    ...head(false),
    { k: 'img', label: 'Fotografija kartice', t: 'image', wide: true }, { k: 'alt', label: 'Opis fotografije', t: 'text', wide: true },
    { k: 'tags', label: 'Oznake na fotografiji (odvojene zarezom)', t: 'text', wide: true },
    { k: 'kicker', label: 'Nadnaslov kartice', t: 'text' }, { k: 'cardTitle', label: 'Naslov kartice', t: 'text' },
    { k: 'cardText', label: 'Tekst kartice', t: 'textarea', wide: true },
    { k: 'buttonLabel', label: 'Dugme: tekst', t: 'text' }, { k: 'href', label: 'Dugme: adresa', t: 'url' },
  ],
  registers: [
    ...head(),
    { k: 'items', label: 'Kartice registara', t: 'list', itemTitle: 'title', add: 'Dodaj registar', max: 6, hint: 'U tekstu možete koristiti {objekti}, {dozvole} i {lokacije}: zamijene se stvarnim brojem.', empty: { icon: 'database', title: '', text: '', href: '', cta: 'Otvori registar' },
      item: [{ k: 'icon', label: 'Ikona', t: 'icon' }, { k: 'href', label: 'Adresa', t: 'url' }, { k: 'title', label: 'Naziv', t: 'text', wide: true }, { k: 'text', label: 'Opis', t: 'textarea', wide: true }, { k: 'cta', label: 'Tekst linka', t: 'text' }] },
  ],
  cta: [
    { k: 'source', label: 'Sadržaj', t: 'select', options: [['call', 'Zadnji javni poziv iz CMS-a (automatski)'], ['custom', 'Vlastiti tekst']] },
    { k: 'badge', label: 'Značka', t: 'text' },
    { k: 'title', label: 'Naslov (samo za vlastiti tekst)', t: 'textarea', wide: true },
    { k: 'text', label: 'Tekst (samo za vlastiti tekst)', t: 'textarea', wide: true },
    { k: 'img', label: 'Fotografija 1:1 (prazno = naslovna slika poziva)', t: 'image', wide: true },
    { k: 'primaryLabel', label: 'Glavno dugme: tekst', t: 'text' }, { k: 'primaryHref', label: 'Glavno dugme: adresa (prazno = prijava na poziv)', t: 'url' },
    { k: 'secondaryLabel', label: 'Drugo dugme: tekst', t: 'text' }, { k: 'secondaryHref', label: 'Drugo dugme: adresa (prazno = dokumenti poziva)', t: 'url' },
  ],
};

const navItem: Field[] = [
  { k: 'label', label: 'Naziv', t: 'text' }, { k: 'href', label: 'Adresa', t: 'url' }, { k: 'icon', label: 'Ikona', t: 'icon' }, { k: 'badge', label: 'Značka (npr. Faza 2)', t: 'text' },
  { k: 'desc', label: 'Kratak opis', t: 'text', wide: true },
];

export const HEADER_SCHEMA: Field[] = [
  { k: 'topText', label: 'Tekst u gornjoj traci', t: 'text', wide: true },
  { k: 'showAqi', label: 'Prikaži kvalitet zraka u gornjoj traci', t: 'bool' },
  { k: 'showRisk', label: 'Prikaži stanje Eko-rizika', t: 'bool' },
  { k: 'showClock', label: 'Prikaži sat (Mostar)', t: 'bool' },
  { k: 'nav', label: 'Glavni meni', t: 'list', itemTitle: 'label', add: 'Dodaj stavku menija', max: 14, hint: 'Stavka s grupama otvara padajući meni; tada adresa nije potrebna.', empty: { label: '', href: '' },
    item: [
      { k: 'label', label: 'Naziv', t: 'text' }, { k: 'href', label: 'Adresa (ako nema padajućeg menija)', t: 'url' },
      { k: 'hidden', label: 'Sakrij iz menija', t: 'bool' },
      { k: 'groups', label: 'Grupe padajućeg menija', t: 'list', itemTitle: 'title', add: 'Dodaj grupu', max: 3, empty: { title: '', items: [] },
        item: [{ k: 'title', label: 'Naslov grupe', t: 'text', wide: true }, { k: 'items', label: 'Linkovi', t: 'list', itemTitle: 'label', add: 'Dodaj link', max: 10, empty: { label: '', href: '', desc: '', icon: 'file' }, item: navItem }] },
      { k: 'feature', label: 'Istaknuto u padajućem meniju', t: 'group', fields: [
        { k: 'title', label: 'Naslov', t: 'text' },
        { k: 'cards', label: 'Kartice', t: 'list', itemTitle: 'title', add: 'Dodaj karticu', max: 2, empty: { img: '', title: '', text: '', href: '', cta: 'Saznaj više' },
          item: [{ k: 'img', label: 'Fotografija', t: 'image', wide: true }, { k: 'title', label: 'Naslov', t: 'text' }, { k: 'href', label: 'Adresa', t: 'url' }, { k: 'text', label: 'Tekst', t: 'textarea', wide: true }, { k: 'cta', label: 'Tekst linka', t: 'text' }] },
      ] },
    ] },
];

export const FOOTER_SCHEMA: Field[] = [
  { k: 'showNewsletter', label: 'Prikaži traku za obavijesti', t: 'bool' },
  { k: 'newsletterTitle', label: 'Obavijesti: naslov', t: 'text' }, { k: 'newsletterBadge', label: 'Obavijesti: značka', t: 'text' },
  { k: 'newsletterText', label: 'Obavijesti: tekst', t: 'textarea', wide: true },
  { k: 'about', label: 'Opis ispod loga', t: 'textarea', wide: true },
  { k: 'phoneLabel', label: 'Dugme telefona: oznaka', t: 'text' }, { k: 'phone', label: 'Telefon', t: 'text' },
  { k: 'columns', label: 'Kolone linkova', t: 'list', itemTitle: 'title', add: 'Dodaj kolonu', max: 6, empty: { title: '', links: [] },
    item: [{ k: 'title', label: 'Naslov kolone', t: 'text', wide: true }, { k: 'links', label: 'Linkovi', t: 'list', itemTitle: 'label', add: 'Dodaj link', max: 10, empty: { label: '', href: '' }, item: [{ k: 'label', label: 'Naziv', t: 'text' }, { k: 'href', label: 'Adresa', t: 'url' }] }] },
  { k: 'social', label: 'Društvene mreže', t: 'list', itemTitle: 'network', add: 'Dodaj mrežu', max: 5, hint: 'Ikona se prikazuje tek kad je upisana adresa profila.', empty: { network: 'facebook', url: '' },
    item: [{ k: 'network', label: 'Mreža', t: 'select', options: [['facebook', 'Facebook'], ['instagram', 'Instagram'], ['youtube', 'YouTube'], ['linkedin', 'LinkedIn'], ['x', 'X']] }, { k: 'url', label: 'Adresa profila (https://…)', t: 'url' }] },
  { k: 'copyright', label: 'Tekst autorskih prava (godina se dodaje sama)', t: 'text', wide: true },
];
