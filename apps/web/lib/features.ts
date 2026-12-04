/**
 * Katalog modula na portalu (ADR 0037): koja stranica pripada kojem modulu institucije.
 * Isključen modul: stavke menija, footera i naslovne nestaju, a stranica vraća 404 (features.server.ts).
 */
const PATHS: [string, string][] = [
  ['/eko-rizik', 'okolis'], ['/zastita-okolisa', 'okolis'], ['/e-usluge/eko-prijava', 'okolis'],
  ['/trgovina', 'trgovina'], ['/inspekcija', 'inspekcija'], ['/e-usluge/prijava-inspekciji', 'inspekcija'],
  ['/javni-pozivi', 'pozivi'], ['/obavijesti', 'pretplate'], ['/foto-albumi', 'mediji'],
  ['/registri', 'registri'], ['/turisticki-vodici', 'registri'], ['/mapa', 'registri'],
  ['/e-usluge', 'predmeti'], ['/vijesti', 'objave'], ['/javne-konsultacije', 'objave'], ['/zivotne-situacije', 'objave'],
  ['/propisi', 'dokumenti'], ['/red-voznje', 'promet'],
];

/** Modul kojem pripada adresa na portalu (najduži odgovarajući prefiks), ili null. */
export function featureForPath(href: string): string | null {
  if (!href || !href.startsWith('/')) return null;
  const path = href.replace(/[?#].*$/, '').replace(/^\/(en|hr|bs)(?=\/|$)/, '') || '/';
  let best: [string, string] | null = null;
  for (const p of PATHS) if ((path === p[0] || path.startsWith(`${p[0]}/`)) && (!best || p[0].length > best[0].length)) best = p;
  return best?.[1] ?? null;
}

/** Link je vidljiv ako ne pripada modulu ili je modul uključen. Bez liste modula (stari API) sve je vidljivo. */
export function linkAllowed(href: string | undefined, features?: string[] | null): boolean {
  if (!features || !href) return true;
  const f = featureForPath(href);
  return !f || features.includes(f);
}

/**
 * Uklanja iz bloka (zaglavlje, footer, naslovna) svaku stavku niza čiji href vodi na isključen modul,
 * a grupu koja ostane bez linkova sakriva. Ostala polja ostaju ista.
 */
export function filterByFeatures<T>(block: T, features?: string[] | null): T {
  if (!features) return block;
  // grupa / meni bez vlastitog linka kojem su ostale samo prazne liste (links, items, groups) nestaje
  const LISTS = ['links', 'items', 'groups'];
  const emptied = (x: any) => !!x && typeof x === 'object' && !Array.isArray(x) && !x.href
    && LISTS.some((k) => Array.isArray(x[k])) && LISTS.every((k) => !Array.isArray(x[k]) || x[k].length === 0);
  const walk = (v: any): any => {
    if (Array.isArray(v)) {
      return v.filter((x) => !(x && typeof x === 'object' && 'href' in x && !linkAllowed(x.href, features))).map(walk).filter((x) => !emptied(x));
    }
    if (v && typeof v === 'object') {
      const o: any = {};
      for (const [k, x] of Object.entries(v)) o[k] = x && typeof x === 'object' && !Array.isArray(x) && 'href' in x && !linkAllowed((x as any).href, features) ? undefined : walk(x);
      return o;
    }
    return v;
  };
  return walk(block);
}
