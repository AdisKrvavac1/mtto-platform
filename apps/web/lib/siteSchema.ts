/* Opis polja za builder „Izgled portala“: iz ovoga CMS crta formu za svaku sekciju, zaglavlje i footer. */
import type { SectionId } from './siteBlocks';

export type Field =
  | { k: string; label: string; t: 'text' | 'textarea' | 'url' | 'image' | 'icon' | 'bool' | 'number' | 'color'; hint?: string; wide?: boolean }
  | { k: string; label: string; t: 'range'; min: number; max: number; step?: number; unit?: string; hint?: string; wide?: boolean }
  | { k: string; label: string; t: 'select'; options: [string, string][]; hint?: string }
  | { k: string; label: string; t: 'list'; item: Field[]; itemTitle: string; add: string; max?: number; hint?: string; empty?: Record<string, unknown> }
  | { k: string; label: string; t: 'group'; fields: Field[] };

const head = (more = true, second = true): Field[] => [
  { k: 'eyebrow', label: 'Nadnaslov', t: 'text' },
  { k: 'title', label: 'Naslov', t: 'text', wide: true },
  { k: 'text', label: 'Podnaslov', t: 'textarea', wide: true },
  ...(more ? [{ k: 'moreLabel', label: 'Glavno dugme: tekst', t: 'text' }, { k: 'moreHref', label: 'Glavno dugme: adresa', t: 'url' }] as Field[] : []),
  ...(second ? [{ k: 'secondaryLabel', label: 'Drugo dugme: tekst (prazno = bez dugmeta)', t: 'text' }, { k: 'secondaryHref', label: 'Drugo dugme: adresa', t: 'url' }] as Field[] : []),
];
const card: Field[] = [
  { k: 'img', label: 'Fotografija', t: 'image', wide: true },
  { k: 'alt', label: 'Opis fotografije (za čitače ekrana)', t: 'text', wide: true },
  { k: 'kicker', label: 'Oznaka iznad naslova (npr. Park prirode)', t: 'text' },
  { k: 'title', label: 'Naslov', t: 'text' },
  { k: 'href', label: 'Adresa linka', t: 'url' },
  { k: 'text', label: 'Tekst', t: 'textarea', wide: true },
];
const link: Field[] = [{ k: 'label', label: 'Naziv', t: 'text' }, { k: 'href', label: 'Adresa', t: 'url' }];

/** Svaki vidljivi element naslovne (Figma 241:64609 / 251:65191) ima polje ovdje; podaci uživo (vijesti, mjerenja, karta) dolaze iz CMS-a i API-ja. */
export const HOME_SCHEMA: Record<SectionId, Field[]> = {
  hero: [
    { k: 'slides', label: 'Slider fotografija (preko cijele širine heroja)', t: 'list', itemTitle: 'alt', add: 'Dodaj fotografiju', max: 8, hint: 'Preporuka: 4 fotografije, najmanje 2000 px širine. Opis se prikazuje dolje lijevo kao potpis fotografije.', empty: { src: '', srcMobile: '', alt: '' },
      item: [{ k: 'src', label: 'Fotografija (desktop)', t: 'image', wide: true }, { k: 'srcMobile', label: 'Fotografija za mobilni (opcionalno, uspravnija)', t: 'image', wide: true }, { k: 'alt', label: 'Potpis i opis fotografije', t: 'text', wide: true }] },
    { k: 'interval', label: 'Trajanje jedne fotografije (sekunde)', t: 'number', hint: 'Najmanje 3 sekunde.' },
    { k: 'overlayColor', label: 'Boja preklopa preko fotografija', t: 'color', hint: 'Tamnija boja daje bolju čitljivost bijelog teksta.' },
    { k: 'overlayOpacity', label: 'Prozirnost preklopa', t: 'range', min: 0, max: 90, step: 5, unit: '%', hint: 'Ispod 40 % tekst na svijetlim fotografijama postaje teško čitljiv.' },
    { k: 'badgeText', label: 'Nadnaslov uz zlatnu crtu', t: 'text', wide: true },
    { k: 'badgeTextShort', label: 'Nadnaslov za mobilni (prazno = isti)', t: 'text', wide: true },
    { k: 'title', label: 'Naslov (bijeli dio)', t: 'textarea', wide: true },
    { k: 'titleAccent', label: 'Naslov (cijan nastavak)', t: 'text', wide: true },
    { k: 'text', label: 'Tekst ispod naslova', t: 'textarea', wide: true },
    { k: 'textShort', label: 'Tekst za mobilni (prazno = isti)', t: 'textarea', wide: true },
    { k: 'primaryLabel', label: 'Zlatno dugme: tekst', t: 'text' }, { k: 'primaryHref', label: 'Zlatno dugme: adresa', t: 'url' },
    { k: 'secondaryLabel', label: 'Obrubljeno dugme: tekst', t: 'text' }, { k: 'secondaryHref', label: 'Obrubljeno dugme: adresa', t: 'url' },
  ],
  destinations: [
    { k: 'cta', label: 'Tekst linka na karticama', t: 'text' },
    { k: 'items', label: 'Kartice', t: 'list', itemTitle: 'title', add: 'Dodaj karticu', max: 3, hint: 'Prikazuju se tri kartice.', empty: { img: '', alt: '', title: '', text: '', href: '' }, item: card },
  ],
  sectors: [
    { k: 'eyebrow', label: 'Nadnaslov', t: 'text' },
    { k: 'title', label: 'Naslov', t: 'text', wide: true },
    { k: 'text', label: 'Podnaslov', t: 'textarea', wide: true },
    { k: 'moreLabel', label: 'Dugme: tekst (prazno = bez dugmeta)', t: 'text' }, { k: 'moreHref', label: 'Dugme: adresa', t: 'url' },
    { k: 'cta', label: 'Tekst linka na karticama', t: 'text' },
    { k: 'items', label: 'Kartice sektora', t: 'list', itemTitle: 'title', add: 'Dodaj sektor', max: 8, empty: { icon: 'file', img: '', alt: '', title: '', text: '', href: '' },
      item: [{ k: 'icon', label: 'Ikona', t: 'icon' }, { k: 'href', label: 'Adresa', t: 'url' }, { k: 'img', label: 'Pozadina na vrhu kartice (fotografija ili tekstura; prazno = tekstura sektora)', t: 'image', wide: true }, { k: 'alt', label: 'Opis fotografije', t: 'text', wide: true }, { k: 'title', label: 'Naziv', t: 'text', wide: true }, { k: 'text', label: 'Opis', t: 'textarea', wide: true }] },
  ],
  news: [
    ...head(),
    { k: 'readLabel', label: 'Link na istaknutoj vijesti', t: 'text' },
    { k: 'emptyText', label: 'Tekst kad nema vijesti', t: 'text', wide: true },
  ],
  eko: [
    ...head(),
    { k: 'airTitle', label: 'Kartica zraka: naslov', t: 'text' }, { k: 'airHref', label: 'Kartica zraka: adresa', t: 'url' },
    { k: 'riverTitle', label: 'Kartica rijeke: naslov ({rijeka} = naziv stanice)', t: 'text' }, { k: 'riverHref', label: 'Kartica rijeke: adresa', t: 'url' },
    { k: 'warnTitle', label: 'Kartica upozorenja: naslov', t: 'text' }, { k: 'warnHref', label: 'Kartica upozorenja: adresa', t: 'url' },
    { k: 'showLegend', label: 'Prikaži legendu EAQI razreda', t: 'bool' },
    { k: 'status', label: 'Žuti banner „Status predmeta“', t: 'group', fields: [
      { k: 'show', label: 'Prikaži banner', t: 'bool' },
      { k: 'icon', label: 'Ikona', t: 'icon' },
      { k: 'title', label: 'Naslov', t: 'text', wide: true },
      { k: 'text', label: 'Tekst (desktop)', t: 'textarea', wide: true },
      { k: 'textShort', label: 'Tekst (mobilni)', t: 'textarea', wide: true },
      { k: 'placeholder', label: 'Tekst u polju', t: 'text' }, { k: 'button', label: 'Dugme', t: 'text' },
    ] },
  ],
  areas: [
    ...head(),
    { k: 'linkLabel', label: 'Oznaka na fotografiji pri prelasku mišem', t: 'text' },
    { k: 'items', label: 'Kartice područja', t: 'list', itemTitle: 'title', add: 'Dodaj područje', max: 4, hint: 'Prikazuju se četiri kartice.', empty: { img: '', alt: '', kicker: '', title: '', text: '', href: '' }, item: card },
  ],
  gis: [
    ...head(false, false),
    { k: 'showMap', label: 'Prikaži kartu (lokacije se uređuju u „Lokacije na karti“)', t: 'bool' },
    { k: 'cardTitle', label: 'Kartica: naslov (na mobilnom i naslov sekcije)', t: 'text', wide: true },
    { k: 'rows', label: 'Kartica: redovi kontakta', t: 'list', itemTitle: 'label', add: 'Dodaj red', max: 6, hint: 'Adresa linka: tel:+387…, mailto:… ili prazno.', empty: { icon: 'pin', label: '', value: '', href: '' },
      item: [{ k: 'icon', label: 'Ikona', t: 'icon' }, { k: 'label', label: 'Oznaka', t: 'text' }, { k: 'value', label: 'Vrijednost', t: 'text', wide: true }, { k: 'href', label: 'Link (opcionalno)', t: 'url', wide: true }] },
    { k: 'buttonLabel', label: 'Glavno dugme: tekst', t: 'text' }, { k: 'href', label: 'Glavno dugme: adresa', t: 'url' },
    { k: 'secondaryLabel', label: 'Drugo dugme: tekst (prazno = bez dugmeta)', t: 'text' }, { k: 'secondaryHref', label: 'Drugo dugme: adresa', t: 'url' },
  ],
  registers: [
    ...head(),
    { k: 'linkLabel', label: 'Link na karticama', t: 'text' },
    { k: 'items', label: 'Kartice registara', t: 'list', itemTitle: 'title', add: 'Dodaj registar', max: 6, hint: 'U tekstu možete koristiti {objekti}, {dozvole}, {podrucja} i {lokacije}: zamijene se stvarnim brojem.', empty: { icon: 'database', title: '', text: '', href: '', cta: '' },
      item: [{ k: 'icon', label: 'Ikona', t: 'icon' }, { k: 'href', label: 'Adresa', t: 'url' }, { k: 'title', label: 'Naziv', t: 'text', wide: true }, { k: 'text', label: 'Opis', t: 'textarea', wide: true }, { k: 'cta', label: 'Tekst u dnu kartice (npr. {objekti} zapisa)', t: 'text' }] },
  ],
  cta: [
    { k: 'source', label: 'Sadržaj', t: 'select', options: [['call', 'Zadnji javni poziv iz CMS-a (automatski)'], ['custom', 'Vlastiti tekst']] },
    { k: 'badge', label: 'Značka', t: 'text' },
    { k: 'title', label: 'Naslov (samo za vlastiti tekst)', t: 'textarea', wide: true },
    { k: 'text', label: 'Tekst (samo za vlastiti tekst)', t: 'textarea', wide: true },
    { k: 'img', label: 'Fotografija desno (prazno = naslovna slika poziva)', t: 'image', wide: true },
    { k: 'primaryLabel', label: 'Zlatno dugme: tekst', t: 'text' }, { k: 'primaryHref', label: 'Zlatno dugme: adresa (prazno = prijava na poziv)', t: 'url' },
    { k: 'secondaryLabel', label: 'Obrubljeno dugme: tekst', t: 'text' }, { k: 'secondaryHref', label: 'Obrubljeno dugme: adresa (prazno = dokumenti poziva)', t: 'url' },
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
      { k: 'groups', label: 'Grupe padajućeg menija', t: 'list', itemTitle: 'title', add: 'Dodaj grupu', max: 3, hint: 'Najviše 4 linka po grupi, da meni ostane pregledan.', empty: { title: '', items: [] },
        item: [{ k: 'title', label: 'Naslov grupe', t: 'text', wide: true }, { k: 'items', label: 'Linkovi', t: 'list', itemTitle: 'label', add: 'Dodaj link', max: 4, empty: { label: '', href: '', desc: '', icon: 'file' }, item: navItem }] },
      { k: 'links', label: 'Lijevi stupac padajućeg menija (obični linkovi)', t: 'group', fields: [
        { k: 'title', label: 'Naslov', t: 'text' },
        { k: 'items', label: 'Linkovi', t: 'list', itemTitle: 'label', add: 'Dodaj link', max: 8, empty: { label: '', href: '' }, item: [{ k: 'label', label: 'Naziv', t: 'text' }, { k: 'href', label: 'Adresa', t: 'url' }] },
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
