/**
 * F1-04: uloge i prava po modulu CMS-a.
 * Svaka admin ruta mora imati @Can(modul, radnja); test rbac.test.ts to provjerava, pa nova ruta bez prava ne prolazi CI.
 * Prava po sektoru (npr. urednik samo za turizam) čekaju organizacionu šemu Ministarstva (provjeriti s Ministarstvom).
 */
import { SetMetadata } from '@nestjs/common';

export const ROLES = ['ADMIN', 'UREDNIK', 'SARADNIK', 'REFERENT', 'PREGLED'] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: 'Administrator',
  UREDNIK: 'Urednik',
  SARADNIK: 'Saradnik (autor)',
  REFERENT: 'Referent registra',
  PREGLED: 'Samo pregled',
};

export const MODULES = ['kontrolna', 'objave', 'dokumenti', 'mediji', 'registri', 'eko', 'uvoz', 'korisnici', 'dnevnik', 'predmeti', 'pozivi', 'portal', 'pretplate', 'zastita', 'kalendar', 'zaposleni'] as const;
export type Module = (typeof MODULES)[number];
export type Action = 'read' | 'write' | 'delete' | 'publish';

const R: Action[] = ['read'];
const RW: Action[] = ['read', 'write'];
const RWD: Action[] = ['read', 'write', 'delete'];
const ALL: Action[] = ['read', 'write', 'delete', 'publish'];

/** Matrica prava. Šta nije navedeno, nije dozvoljeno. */
export const PERMISSIONS: Record<Role, Partial<Record<Module, Action[]>>> = {
  ADMIN: Object.fromEntries(MODULES.map((m) => [m, ALL])) as Record<Module, Action[]>,
  UREDNIK: { kontrolna: R, portal: RW, pretplate: R, objave: ALL, dokumenti: RWD, mediji: RW, uvoz: RW, registri: R, eko: R, predmeti: R, pozivi: ALL, kalendar: RWD, zaposleni: RW },
  SARADNIK: { kontrolna: R, objave: RW, dokumenti: RW, mediji: RW, kalendar: RWD, zaposleni: RW },
  REFERENT: { kontrolna: R, registri: RWD, eko: RWD, dokumenti: RW, mediji: RW, objave: R, predmeti: RW, pozivi: RW, kalendar: RWD, zaposleni: RW },
  PREGLED: { kontrolna: R, portal: R, pretplate: R, objave: R, dokumenti: R, registri: R, eko: R, predmeti: R, pozivi: R, kalendar: R, zaposleni: R },
};

export function can(role: string | undefined, module: Module, action: Action): boolean {
  const p = PERMISSIONS[role as Role];
  return !!p?.[module]?.includes(action);
}

/** Moduli koje administrator ne može sakriti (svaki korisnik ima kontrolnu ploču, kalendar i postavke). */
export const ALWAYS: Module[] = ['kontrolna', 'kalendar', 'zaposleni'];

/**
 * Suženje po korisniku: administrator može ograničiti korisnika na dio modula (npr. samo objave i dokumenti).
 * Prazna lista = sve što uloga dozvoljava. Administratora se ne sužava.
 */
export function allowedModule(role: string | undefined, modules: string[] | undefined, module: Module): boolean {
  if (role === 'ADMIN' || !modules?.length || ALWAYS.includes(module)) return true;
  return modules.includes(module);
}

/** Prava za prikaz u sučelju: { objave: ['read','write',...], ... } */
export function permissionsFor(role: string, modules?: string[], features?: Set<string>, featureOf?: (m: Module) => string): Partial<Record<Module, Action[]>> {
  const p = PERMISSIONS[role as Role] ?? {};
  const fo = featureOf ?? featureOfModuleLazy;
  return Object.fromEntries(Object.entries(p).filter(([m]) => allowedModule(role, modules, m as Module) && (!features || features.has(fo(m as Module))))) as Partial<Record<Module, Action[]>>;
}
// katalog (catalog.ts) uvozi rbac, pa se veza čita tek pri pozivu
// eslint-disable-next-line @typescript-eslint/no-require-imports
const featureOfModuleLazy = (m: Module): string => require('./catalog').featureOfModule(m);

export const CAN_KEY = 'mtto:can';
export const Can = (module: Module, action: Action) => SetMetadata(CAN_KEY, { module, action });
