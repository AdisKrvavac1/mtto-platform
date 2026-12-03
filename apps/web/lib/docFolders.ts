// Mape i brzi filteri biblioteke dokumenata: podmeni u bočnoj navigaciji CMS-a i filter stranice /admin/dokumenti.
import { DOC_TYPE } from './format';

export const DOC_FOLDERS = ['ZAKON', 'PRAVILNIK', 'OBRAZAC', 'ODLUKA', 'UPUTSTVO', 'IZVJESTAJ', 'OSTALO'] as const;
export const DOC_QUICK: Record<string, string> = { recent: 'Nedavno učitano', public: 'Javno u biblioteci', internal: 'Interni', due: 'Istekao rok čuvanja', archive: 'Arhivirano' };

export type SubLink = { href: string; label: string; key: string; group?: string };
export const DOC_SUBNAV: SubLink[] = [
  { href: '/admin/dokumenti', label: 'Svi dokumenti', key: '' },
  ...DOC_FOLDERS.map((k) => ({ href: `/admin/dokumenti?mapa=${k}`, label: DOC_TYPE[k] ?? k, key: `mapa=${k}` })),
  ...Object.entries(DOC_QUICK).map(([k, l], i) => ({ href: `/admin/dokumenti?filter=${k}`, label: l, key: `filter=${k}`, group: i === 0 ? 'Brzi filteri' : undefined })),
];
