/**
 * Katalog modula po instituciji (ADR 0037, scenarij D).
 * Tri nivoa: platforma (koji moduli postoje) → institucija (tenant_features) → korisnik (users.modules, ADR 0033).
 * Modul kataloga pokriva jedan ili više modula prava (rbac.ts); resorni moduli mogu živjeti i unutar zajedničkog
 * modula prava (npr. trgovina koristi pravo 'registri') i tada se rute označavaju s @Feature('trgovina').
 * Isključivanje nikad ne briše podatke: rute vraćaju 403/404, meni ih skriva, podaci ostaju u bazi.
 */
import { CanActivate, ExecutionContext, Injectable, NotFoundException, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Db, SYSTEM_TENANT, currentTenant, withTenant } from './db';
import { CAN_KEY, type Module } from './rbac';
import { logJson } from './observability';

export type FeatureKind = 'jezgro' | 'zajednicki' | 'resorni' | 'konektor';
export type FeatureDef = {
  key: string;
  label: string;
  kind: FeatureKind;
  /** Moduli prava (rbac) koje modul pokriva. */
  modules: Module[];
  /** Moduli kataloga koji moraju biti uključeni. */
  requires: string[];
  description: string;
  /** Zadano uključen za novu instituciju. Jezgro je uvijek uključeno. */
  default: boolean;
  /** Za resorne: ministarstvo za koje je napravljen. */
  owner?: string;
};

export const FEATURES: FeatureDef[] = [
  { key: 'jezgro', label: 'Jezgro', kind: 'jezgro', modules: ['kontrolna', 'korisnici', 'dnevnik', 'zastita', 'kalendar', 'zaposleni'], requires: [], default: true,
    description: 'Prijava, korisnici i uloge, dnevnik, zaštita podataka, kalendar, zaposleni i obavijesti. Uvijek uključeno.' },
  { key: 'objave', label: 'Objave i vijesti', kind: 'zajednicki', modules: ['objave'], requires: [], default: true,
    description: 'Vijesti i saopćenja, javne konsultacije, životne situacije.' },
  { key: 'dokumenti', label: 'Dokumenti i propisi', kind: 'zajednicki', modules: ['dokumenti'], requires: [], default: true,
    description: 'Zakoni, pravilnici, obrasci, rokovi čuvanja i izlučivanje.' },
  { key: 'mediji', label: 'Multimedija', kind: 'zajednicki', modules: ['mediji'], requires: [], default: true,
    description: 'Albumi, biblioteka slika i datoteka.' },
  { key: 'portal', label: 'Izgled portala', kind: 'zajednicki', modules: ['portal'], requires: [], default: true,
    description: 'Naslovna, zaglavlje, footer i resorni odjeli.' },
  { key: 'registri', label: 'Javni registri', kind: 'zajednicki', modules: ['registri'], requires: [], default: true,
    description: 'Konfigurabilni registri s uvozom CSV-a i kartom.' },
  { key: 'predmeti', label: 'E-pisarnica', kind: 'zajednicki', modules: ['predmeti'], requires: [], default: true,
    description: 'Zahtjevi građana, rokovi, dopune i rješenja.' },
  { key: 'pozivi', label: 'Javni pozivi', kind: 'zajednicki', modules: ['pozivi'], requires: [], default: true,
    description: 'Pozivi, prijave i raspodjela sredstava.' },
  { key: 'pretplate', label: 'Pretplate i obavještenja', kind: 'zajednicki', modules: ['pretplate'], requires: ['objave'], default: true,
    description: 'Pretplata građana na objave (e-pošta, RSS).' },
  { key: 'uvoz', label: 'Uvoz sa starog sajta', kind: 'zajednicki', modules: ['uvoz'], requires: ['objave', 'dokumenti'], default: false,
    description: 'Prenos objava i dokumenata sa starog portala institucije.' },
  { key: 'okolis', label: 'Okoliš i eko-rizik', kind: 'resorni', modules: ['eko'], requires: ['registri'], default: false, owner: 'MTTO',
    description: 'Prijave građana, klizišta, kvalitet zraka, zaštićena područja.' },
  { key: 'trgovina', label: 'Trgovina', kind: 'resorni', modules: [], requires: ['registri'], default: false, owner: 'MTTO',
    description: 'Kontrolne liste za samoprocjenu i cijene (potrošačka korpa).' },
  { key: 'inspekcija', label: 'Inspekcija i kategorizacija', kind: 'resorni', modules: [], requires: ['predmeti'], default: false, owner: 'MTTO',
    description: 'Kategorizacija objekata i javni rezultati inspekcije.' },
  { key: 'promet', label: 'Red vožnje', kind: 'resorni', modules: [], requires: ['registri'], default: false, owner: 'Ministarstvo prometa i veza',
    description: 'Linije javnog prijevoza, stanice i polasci; pretraga od–do za građane. Pilot, demo podaci.' },
  { key: 'firms', label: 'NASA FIRMS (požari)', kind: 'konektor', modules: [], requires: ['okolis'], default: false,
    description: 'Aktivni požari na karti eko-rizika. Ključ je u Render env.' },
];

export const FEATURE_KEYS = FEATURES.map((f) => f.key);
const byKey = new Map(FEATURES.map((f) => [f.key, f]));
export const featureDef = (k: string) => byKey.get(k);

/** Modul kataloga kojem pripada modul prava. */
export function featureOfModule(m: Module): string {
  return FEATURES.find((f) => f.modules.includes(m))?.key ?? 'jezgro';
}

/**
 * Stvarno uključeni moduli: zapis institucije (ili zadano), jezgro uvijek, a modul čija zavisnost nije uključena
 * se ne računa kao uključen (npr. trgovina bez registara).
 */
export function effectiveFeatures(rows: { feature: string; enabled: boolean }[]): Set<string> {
  const set = new Map(FEATURES.map((f) => [f.key, f.kind === 'jezgro' || f.default]));
  for (const r of rows) if (byKey.has(r.feature) && byKey.get(r.feature)!.kind !== 'jezgro') set.set(r.feature, !!r.enabled);
  const out = new Set<string>();
  const ok = (k: string, seen: Set<string>): boolean => {
    if (seen.has(k)) return false;
    const f = byKey.get(k);
    if (!f || !set.get(k)) return false;
    return f.requires.every((d) => ok(d, new Set([...seen, k])));
  };
  for (const f of FEATURES) if (ok(f.key, new Set())) out.add(f.key);
  return out;
}

/** Provjera izmjene: šta treba uključiti prije, ili šta zavisi od modula koji se isključuje. */
export function changeProblem(current: Set<string>, feature: string, enabled: boolean): string | null {
  const f = byKey.get(feature);
  if (!f) return 'Nepoznat modul.';
  if (f.kind === 'jezgro') return 'Jezgro se ne može isključiti.';
  if (enabled) {
    const missing = f.requires.filter((d) => !current.has(d));
    return missing.length ? `Prvo uključite: ${missing.map((d) => byKey.get(d)?.label ?? d).join(', ')}.` : null;
  }
  const deps = FEATURES.filter((x) => x.requires.includes(feature) && current.has(x.key));
  return deps.length ? `Prvo isključite module koji ga koriste: ${deps.map((d) => d.label).join(', ')}.` : null;
}

const cache = new Map<string, { at: number; set: Set<string> }>();
const TTL = 30_000;
export const forgetFeatures = (tenant?: string) => (tenant ? cache.delete(tenant) : cache.clear());

/** Uključeni moduli institucije (keš 30 s; izmjena iz CMS-a ga briše). */
export async function tenantFeatures(db: Db, tenant: string = currentTenant()): Promise<Set<string>> {
  const hit = cache.get(tenant);
  if (hit && Date.now() - hit.at < TTL) return hit.set;
  try {
    const rows = await withTenant(SYSTEM_TENANT, () => db.q<{ feature: string; enabled: boolean }>(`SELECT "feature","enabled" FROM tenant_features WHERE "tenantId"=$1`, [tenant]));
    const set = effectiveFeatures(rows);
    cache.set(tenant, { at: Date.now(), set });
    return set;
  } catch (e: any) {
    // tabela još ne postoji (prije migracije) ili baza nije dostupna: ništa se ne sakriva (zadano bi institucijama
    // poput MTTO na trenutak oduzelo resorne module); prava i dalje provjerava RBAC, a keš se ne puni
    logJson('warn', 'Moduli institucije nisu učitani', { tenant, error: e?.message });
    return new Set(FEATURE_KEYS);
  }
}

export const FEATURE_KEY = 'mtto:feature';
/** Ruta pripada modulu kataloga (resorni modul unutar zajedničkog prava, ili javna ruta modula). */
export const Feature = (key: string) => SetMetadata(FEATURE_KEY, key);

/**
 * Globalni čuvar za javne rute označene s @Feature: kad modul nije uključen za instituciju, ruta ne postoji (404).
 * Admin rute provjerava AuthGuard (403 MODULE_OFF), pa ih ovaj čuvar preskače.
 */
@Injectable()
export class FeatureGuard implements CanActivate {
  constructor(private db: Db, private reflector: Reflector) {}
  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    if (ctx.getType() !== 'http') return true;
    const key = this.reflector.getAllAndOverride<string>(FEATURE_KEY, [ctx.getHandler(), ctx.getClass()]);
    if (!key || this.reflector.getAllAndOverride(CAN_KEY, [ctx.getHandler(), ctx.getClass()])) return true;
    if (!(await tenantFeatures(this.db)).has(key)) throw new NotFoundException('Stranica ne postoji.');
    return true;
  }
}
