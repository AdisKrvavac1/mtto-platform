/**
 * Upravljanje institucijama i katalogom modula (ADR 0037). Samo administrator platforme (PlatformGuard).
 * Radi preko svih institucija (Db.system), a svaku izmjenu upisuje u dnevnik institucije administratora.
 * Isključivanje modula ne briše podatke; brisanje institucije ne postoji (samo deaktivacija).
 */
import { BadRequestException, Body, Controller, Delete, Get, Injectable, NotFoundException, OnModuleInit, Param, Patch, Post, Put, Req, UseGuards } from '@nestjs/common';
import { DEFAULT_TENANT, Db, SYSTEM_TENANT, currentTenant, id, withTenant } from './db';
import { PlatformGuard } from './auth';
import { AuditService } from './audit';
import { FEATURES, changeProblem, effectiveFeatures, featureDef, forgetFeatures } from './catalog';
import { forgetTenants } from './tenant';
import { logJson } from './observability';
import { sendInvite } from './users.controller';
import { randomBytes } from 'node:crypto';
import * as bcrypt from 'bcryptjs';

const ACCENTS = ['navy', 'indigo', 'cijan', 'eko', 'zlatna', 'tamnoplava', 'plava', 'zelena', 'ljubicasta'];
const ID_RE = /^[a-z0-9-]{2,40}$/;
const HOST_RE = /^(localhost|(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63})$/;

type TenantRow = { id: string; name: string; shortName: string; domains: string[]; theme: Record<string, any>; active: boolean; demo: boolean; maintenance?: boolean; createdAt: string };

export function cleanDomains(v: unknown): string[] {
  if (v == null) return [];
  if (!Array.isArray(v)) throw new BadRequestException('Domene moraju biti lista.');
  const out = [...new Set(v.map((d) => String(d ?? '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '')).filter(Boolean))];
  if (out.length > 10) throw new BadRequestException('Najviše 10 domena po instituciji.');
  const bad = out.filter((d) => !HOST_RE.test(d));
  if (bad.length) throw new BadRequestException(`Neispravna domena: ${bad.join(', ')}.`);
  return out;
}

export function cleanTheme(v: any, prev: Record<string, any> = {}): Record<string, any> {
  const t = { ...prev };
  if (v == null || typeof v !== 'object') return t;
  if ('logo' in v) {
    const logo = String(v.logo ?? '').trim();
    if (logo && !(/^\/[\w\-./]{1,300}$/.test(logo) || /^https:\/\/[\w\-.]+(\/[\w\-./%]*)?$/.test(logo))) throw new BadRequestException('Logo mora biti putanja na portalu (/…) ili https adresa.');
    if (logo) t.logo = logo; else delete t.logo;
  }
  if ('cmsAccent' in v) {
    if (v.cmsAccent && !ACCENTS.includes(v.cmsAccent)) throw new BadRequestException('Nepoznata boja CMS-a.');
    if (v.cmsAccent) t.cmsAccent = v.cmsAccent; else delete t.cmsAccent;
  }
  return t;
}

function cleanText(v: unknown, label: string, min: number, max: number) {
  const s = String(v ?? '').trim();
  if (s.length < min || s.length > max) throw new BadRequestException(`${label}: od ${min} do ${max} znakova.`);
  return s;
}

@Controller('admin/platform')
@UseGuards(PlatformGuard)
export class PlatformController {
  constructor(private db: Db, private audit: AuditService) {}

  private sys<T>(fn: () => Promise<T>) { return withTenant(SYSTEM_TENANT, fn); }

  private async domainClash(domains: string[], except?: string) {
    if (!domains.length) return;
    const rows = await this.sys(() => this.db.q<{ id: string; d: string }>(`SELECT t."id", d FROM tenants t, unnest(t."domains") d WHERE d = ANY($1::text[]) AND t."id" <> COALESCE($2,'')`, [domains, except ?? null]));
    if (rows.length) throw new BadRequestException(`Domena ${rows[0].d} već pripada instituciji ${rows[0].id}.`);
  }

  private async withFeatures(t: TenantRow) {
    const rows = await this.sys(() => this.db.q<{ feature: string; enabled: boolean; updatedAt: string; updatedBy: string | null }>(`SELECT "feature","enabled","updatedAt","updatedBy" FROM tenant_features WHERE "tenantId"=$1`, [t.id]));
    const counts = await this.sys(() => this.db.one<{ users: number; posts: number }>(`SELECT (SELECT count(*) FROM users WHERE "tenantId"=$1)::int "users", (SELECT count(*) FROM posts WHERE "tenantId"=$1)::int "posts"`, [t.id]));
    return { ...t, features: [...effectiveFeatures(rows)], featureLog: rows, counts };
  }

  @Get('catalog')
  catalog() { return FEATURES; }

  @Get('tenants')
  async list() {
    const list = await this.sys(() => this.db.q<TenantRow>(`SELECT "id","name","shortName","domains","theme","active","demo","maintenance","createdAt" FROM tenants WHERE "deletedAt" IS NULL ORDER BY "demo", "createdAt"`));
    return Promise.all(list.map((t) => this.withFeatures(t)));
  }

  @Post('tenants')
  async create(@Body() b: any, @Req() req: any) {
    const tid = String(b?.id ?? '').trim().toLowerCase();
    if (!ID_RE.test(tid)) throw new BadRequestException('Oznaka: 2–40 malih slova, brojeva ili crtica (npr. mpsv).');
    const exists = await this.sys(() => this.db.one<{ deletedAt: string | null }>(`SELECT "deletedAt" FROM tenants WHERE "id"=$1`, [tid]));
    if (exists) throw new BadRequestException(exists.deletedAt ? 'Oznaka je pripadala obrisanoj instituciji (čuva se zbog dnevnika). Izaberite drugu.' : 'Institucija s tom oznakom već postoji.');
    const name = cleanText(b?.name, 'Naziv', 3, 200);
    const shortName = cleanText(b?.shortName, 'Kratki naziv', 2, 40);
    const domains = cleanDomains(b?.domains);
    await this.domainClash(domains);
    const theme = cleanTheme(b?.theme, { portalBrand: 'blue' });
    const demo = !!b?.demo;
    await this.sys(() => this.db.q(`INSERT INTO tenants ("id","name","shortName","domains","theme","demo") VALUES ($1,$2,$3,$4,$5,$6)`, [tid, name, shortName, domains, JSON.stringify(theme), demo]));
    forgetTenants();
    await this.audit.log(req, { action: demo ? 'Demo institucija kreirana' : 'Institucija kreirana', entity: 'institucija', entityId: tid, target: name, after: { name, shortName, domains, demo } });
    const row = await this.sys(() => this.db.one<TenantRow>(`SELECT "id","name","shortName","domains","theme","active","demo","maintenance","createdAt" FROM tenants WHERE "id"=$1`, [tid]));
    return this.withFeatures(row!);
  }

  @Patch('tenants/:id')
  async update(@Param('id') tid: string, @Body() b: any, @Req() req: any) {
    const before = await this.sys(() => this.db.one<TenantRow>(`SELECT "id","name","shortName","domains","theme","active","demo","maintenance","createdAt" FROM tenants WHERE "id"=$1`, [tid]));
    if (!before) throw new NotFoundException('Institucija ne postoji.');
    const next = {
      name: b?.name !== undefined ? cleanText(b.name, 'Naziv', 3, 200) : before.name,
      shortName: b?.shortName !== undefined ? cleanText(b.shortName, 'Kratki naziv', 2, 40) : before.shortName,
      domains: b?.domains !== undefined ? cleanDomains(b.domains) : before.domains,
      theme: b?.theme !== undefined ? cleanTheme(b.theme, before.theme) : before.theme,
      active: b?.active !== undefined ? !!b.active : before.active,
      demo: b?.demo !== undefined ? !!b.demo : before.demo,
      maintenance: b?.maintenance !== undefined ? !!b.maintenance : !!before.maintenance,
    };
    if (!next.active && (tid === currentTenant() || tid === req.user.tenantId)) throw new BadRequestException('Ne možete deaktivirati instituciju preko koje ste prijavljeni.');
    if (b?.domains !== undefined) await this.domainClash(next.domains, tid);
    await this.sys(() => this.db.q(`UPDATE tenants SET "name"=$2,"shortName"=$3,"domains"=$4,"theme"=$5,"active"=$6,"demo"=$7,"maintenance"=$8 WHERE "id"=$1`, [tid, next.name, next.shortName, next.domains, JSON.stringify(next.theme), next.active, next.demo, next.maintenance]));
    forgetTenants();
    if (!!before.maintenance !== next.maintenance) await this.audit.log(req, { action: next.maintenance ? 'Uključen režim „U izradi“' : 'Isključen režim „U izradi“', entity: 'institucija', entityId: tid, target: next.name });
    await this.audit.log(req, { action: 'Institucija izmijenjena', entity: 'institucija', entityId: tid, target: next.name, before, after: next });
    return this.withFeatures({ ...before, ...next });
  }

  /**
   * Brisanje demo institucije: svi njeni podaci i nalozi se brišu u jednoj transakciji; zapis institucije ostaje
   * kao „obrisana“ (bez domena, neaktivna) jer se dnevnik ne briše. MTTO i stvarne institucije se samo deaktiviraju.
   */
  @Delete('tenants/:id')
  async remove(@Param('id') tid: string, @Body() b: any, @Req() req: any) {
    const t = await this.sys(() => this.db.one<TenantRow & { deletedAt: string | null }>(`SELECT "id","name","demo","deletedAt" FROM tenants WHERE "id"=$1`, [tid]));
    if (!t || t.deletedAt) throw new NotFoundException('Institucija ne postoji.');
    if (tid === DEFAULT_TENANT) throw new BadRequestException('MTTO je zadana institucija i ne briše se.');
    if (!t.demo) throw new BadRequestException('Brišu se samo demo institucije. Stvarnu instituciju deaktivirajte (podaci ostaju).');
    if (tid === currentTenant() || tid === req.user.tenantId) throw new BadRequestException('Ne možete obrisati instituciju preko koje ste prijavljeni.');
    if (String(b?.confirm ?? '') !== tid) throw new BadRequestException(`Za potvrdu upišite oznaku institucije: ${tid}`);
    const counts = await deleteTenantData(this.db, tid, req.user.name);
    forgetTenants(); forgetFeatures(tid);
    await this.audit.log(req, { action: 'Demo institucija obrisana', entity: 'institucija', entityId: tid, target: t.name, after: { obrisanoRedova: counts } });
    return { ok: true, deleted: counts };
  }

  @Put('tenants/:id/features/:feature')
  async setFeature(@Param('id') tid: string, @Param('feature') feature: string, @Body() b: any, @Req() req: any) {
    const t = await this.sys(() => this.db.one<{ name: string }>(`SELECT "name" FROM tenants WHERE "id"=$1`, [tid]));
    if (!t) throw new NotFoundException('Institucija ne postoji.');
    const def = featureDef(feature);
    if (!def) throw new BadRequestException('Nepoznat modul.');
    const enabled = !!b?.enabled;
    const rows = await this.sys(() => this.db.q<{ feature: string; enabled: boolean }>(`SELECT "feature","enabled" FROM tenant_features WHERE "tenantId"=$1`, [tid]));
    const current = effectiveFeatures(rows);
    if (current.has(feature) === enabled) return { ok: true, features: [...current] };
    const problem = changeProblem(current, feature, enabled);
    if (problem) throw new BadRequestException(problem);
    await this.sys(() => this.db.q(`INSERT INTO tenant_features ("tenantId","feature","enabled","updatedBy","updatedAt") VALUES ($1,$2,$3,$4,now())
      ON CONFLICT ("tenantId","feature") DO UPDATE SET "enabled"=EXCLUDED."enabled","updatedBy"=EXCLUDED."updatedBy","updatedAt"=now()`, [tid, feature, enabled, req.user.name]));
    forgetFeatures(tid);
    await this.audit.log(req, { action: enabled ? 'Modul uključen' : 'Modul isključen', entity: 'institucija', entityId: tid, target: `${t.name}: ${def.label}` });
    const after = await this.sys(() => this.db.q<{ feature: string; enabled: boolean }>(`SELECT "feature","enabled" FROM tenant_features WHERE "tenantId"=$1`, [tid]));
    return { ok: true, features: [...effectiveFeatures(after)] };
  }
}

/** E-mail u logu: samo prvo slovo i domena. */
const mask = (e: string) => e.replace(/^(.).*@/, '$1***@');

/** E-mailovi iz env varijable PLATFORM_ADMIN_EMAILS (odvojeni zarezom), mala slova, bez praznih. */
export function platformAdminEmails(v = process.env.PLATFORM_ADMIN_EMAILS): string[] {
  return [...new Set(String(v ?? '').split(/[,;\s]+/).map((e) => e.trim().toLowerCase()).filter((e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)))];
}

/**
 * Dodjela administratora platforme bez Render Shella: pri pokretanju se uloga daje nalozima iz
 * PLATFORM_ADMIN_EMAILS (Render env, ne repozitorij). Samo dodjeljuje; oduzimanje ide skriptom platform-admin revoke.
 */
@Injectable()
export class PlatformAdminBootstrap implements OnModuleInit {
  constructor(private db: Db) {}
  async onModuleInit() {
    const emails = platformAdminEmails();
    if (!emails.length) return;
    try {
      const rows = await this.db.system(() => this.db.q<{ email: string; tenantId: string; mfaEnabled: boolean; was: boolean }>(
        `UPDATE users u SET "platformAdmin"=true FROM (SELECT "id", "platformAdmin" AS was FROM users WHERE lower("email") = ANY($1::text[])) o
         WHERE u."id"=o."id" RETURNING u."email", u."tenantId", u."mfaEnabled", o.was`, [emails]));
      for (const r of rows) logJson('info', 'Administrator platforme', { email: mask(r.email), tenant: r.tenantId, mfa: !!r.mfaEnabled, novo: !r.was });
      const missing = emails.filter((e) => !rows.some((r) => r.email.toLowerCase() === e));
      // nalog ne postoji ni u jednoj instituciji: otvara se administrator u zadanoj instituciji (MTTO), bez lozinke;
      // lozinku i drugi faktor korisnik postavlja sam preko linka za aktivaciju poslanog e-mailom
      for (const email of missing) {
        const uid = id();
        const name = 'Administrator platforme';
        await withTenant(DEFAULT_TENANT, async () => {
          await this.db.insert('users', { id: uid, email, name, role: 'ADMIN', active: true, platformAdmin: true, passwordHash: await bcrypt.hash(randomBytes(32).toString('base64'), 10) });
          await this.db.insert('audit_log', { id: id(), userName: 'Sistem (PLATFORM_ADMIN_EMAILS)', action: 'Kreiran administrator platforme', entity: 'korisnik', entityId: uid, target: email });
          const r = await sendInvite(this.db, uid, { email, name });
          logJson('info', 'Administrator platforme: nalog kreiran, poslan link za aktivaciju', { email: mask(email), tenant: DEFAULT_TENANT, mailed: r.mailed });
        });
      }
    } catch (e: any) {
      logJson('error', 'Administrator platforme nije dodijeljen', { error: e?.message });
    }
  }
}

/** Tabele s podacima institucije, bez dnevnika (nepromjenjiv) i same institucije. */
async function tenantTables(db: Db): Promise<string[]> {
  const r = await db.system(() => db.q<{ t: string }>(`SELECT table_name t FROM information_schema.columns WHERE table_schema='public' AND column_name='tenantId' AND table_name NOT IN ('audit_log','tenants') ORDER BY 1`));
  return r.map((x) => x.t);
}

/**
 * Briše sve redove institucije u jednoj transakciji. Redoslijed zbog stranih ključeva nije poznat unaprijed,
 * pa se tabele brišu u prolazima (svaka u svojoj tački vraćanja) dok sve ne prođu ili prolaz ne napreduje.
 */
export async function deleteTenantData(db: Db, tid: string, by: string): Promise<Record<string, number>> {
  const tables = await tenantTables(db);
  return db.tx(async (c) => {
    await c.query(`SELECT set_config('app.tenant', '*', true)`);
    const counts: Record<string, number> = {};
    let left = [...tables];
    for (let pass = 0; left.length && pass < tables.length + 1; pass++) {
      const failed: string[] = [];
      for (const t of left) {
        await c.query('SAVEPOINT d');
        try {
          const r = await c.query(`DELETE FROM "${t}" WHERE "tenantId"=$1`, [tid]);
          counts[t] = (counts[t] ?? 0) + (r.rowCount ?? 0);
          await c.query('RELEASE SAVEPOINT d');
        } catch (e: any) {
          await c.query('ROLLBACK TO SAVEPOINT d');
          if (e?.code !== '23503') throw e; // samo strani ključ čeka sljedeći prolaz
          failed.push(t);
        }
      }
      if (failed.length === left.length) throw new BadRequestException(`Brisanje nije završeno (veze među tabelama: ${failed.join(', ')}).`);
      left = failed;
    }
    await c.query(`UPDATE tenants SET "deletedAt"=now(), "deletedBy"=$2, "active"=false, "domains"='{}' WHERE "id"=$1`, [tid, by]);
    return Object.fromEntries(Object.entries(counts).filter(([, n]) => n > 0));
  });
}
