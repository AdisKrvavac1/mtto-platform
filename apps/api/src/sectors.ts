/**
 * F2-22: sektori i opseg uređivanja.
 * Korisnik s dodijeljenim sektorima mijenja, objavljuje i briše samo sadržaj tih sektora; sve ostalo samo čita.
 * Administrator i korisnik bez dodijeljenih sektora rade nad svim sektorima.
 */
import { BadRequestException, Body, Controller, ForbiddenException, Get, NotFoundException, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { Db, id } from './db';
import { AuthGuard } from './auth';
import { AuditService } from './audit';
import { Can } from './rbac';
import { slugify } from './util';

export type Sector = { id: string; key: string; name: string; active: boolean; sort: number };
type U = { role: string; sectors?: string[] };

/** Ima li korisnik pravo na sadržaj sektora (ključ = posts.category). */
export function inScope(u: U, key: string | null | undefined): boolean {
  if (u.role === 'ADMIN' || !u.sectors?.length) return true;
  return !!key && u.sectors.includes(key);
}

export function assertScope(u: U, key: string | null | undefined, what = 'sadržaj') {
  if (!inScope(u, key)) throw new ForbiddenException({ statusCode: 403, code: 'OUT_OF_SECTOR', message: `Možete mijenjati samo ${what} svojih sektora (${(u.sectors ?? []).join(', ')}).` });
}

export async function sectors(db: Db): Promise<Sector[]> {
  return db.q<Sector>(`SELECT "id","key","name","active","sort" FROM sectors ORDER BY "sort","name"`);
}

/** Ključ sektora za naziv iz documents.sector (ili sam ključ). */
export async function keyForName(db: Db, name: string | null | undefined): Promise<string | null> {
  if (!name) return null;
  const r = await db.one<{ key: string }>(`SELECT "key" FROM sectors WHERE "name"=$1 OR "key"=$1 LIMIT 1`, [name]);
  return r?.key ?? name;
}

const PROFILE_COLS = `"id","key","name","active","sort","publicTitle","description","competences","headName","headTitle","phone","email","office","showOnPortal","verified"`;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Resorni odjeli: profil sektora za stranicu O nama. */
export function cleanProfile(b: any) {
  const d: Record<string, any> = {};
  for (const [k, max] of [['publicTitle', 160], ['description', 1200], ['headName', 120], ['headTitle', 120], ['phone', 40], ['email', 160], ['office', 200]] as const)
    if (b[k] !== undefined) d[k] = String(b[k] ?? '').trim().slice(0, max);
  if (d.email && !EMAIL_RE.test(d.email)) throw new BadRequestException('E-mail adresa nije ispravna.');
  if (d.phone && !/^[+\d][\d\s/()-]{5,}$/.test(d.phone)) throw new BadRequestException('Telefon nije ispravan.');
  if (b.competences !== undefined) {
    const c = (Array.isArray(b.competences) ? b.competences : String(b.competences).split(/[\n,]+/)).map((x: unknown) => String(x).trim().slice(0, 80)).filter(Boolean);
    if (c.length > 12) throw new BadRequestException('Najviše 12 stavki djelokruga.');
    d.competences = [...new Set(c)];
  }
  if (b.showOnPortal !== undefined) d.showOnPortal = !!b.showOnPortal;
  return d;
}

@Controller('sectors')
export class PublicSectorsController {
  constructor(private db: Db) {}
  @Get()
  list() {
    return this.db.q(`SELECT "key","publicTitle","name","description","competences","headName","headTitle","phone","email","office","verified" FROM sectors WHERE "active" AND "showOnPortal" ORDER BY "sort","name"`);
  }
}

@Controller('admin/sectors')
@UseGuards(AuthGuard)
export class SectorsController {
  constructor(private db: Db, private audit: AuditService) {}

  @Get()
  @Can('kontrolna', 'read')
  list() { return sectors(this.db); }

  @Post()
  @Can('korisnici', 'write')
  async create(@Body() b: any, @Req() req: any) {
    const name = String(b?.name ?? '').trim();
    if (name.length < 2) throw new BadRequestException('Unesite naziv sektora.');
    const key = String(b?.key ?? '').trim() || name;
    if (await this.db.one(`SELECT 1 FROM sectors WHERE "key"=$1 OR "name"=$2`, [key, name])) throw new BadRequestException('Sektor s tim nazivom već postoji.');
    const max = await this.db.one<{ n: number }>(`SELECT COALESCE(max("sort"),0)+1 n FROM sectors`);
    const s = await this.db.insert('sectors', { id: `${slugify(key) || 'sektor'}-${id().slice(0, 8)}`, key, name, sort: Number(max?.n ?? 1) });
    await this.audit.log(req, { action: 'Dodao/la sektor', entity: 'postavke', entityId: s.id, target: name, after: { key, name } });
    return s;
  }

  @Get('profiles')
  @Can('portal', 'read')
  profiles() { return this.db.q(`SELECT ${PROFILE_COLS} FROM sectors ORDER BY "sort","name"`); }

  /** Profil sektora za portal (urednik portala); potvrdu sadržaja daje administrator. */
  @Patch(':id/profile')
  @Can('portal', 'write')
  async profile(@Param('id') sid: string, @Body() b: any, @Req() req: any) {
    const before = await this.db.one<any>(`SELECT ${PROFILE_COLS} FROM sectors WHERE "id"=$1`, [sid]);
    if (!before) throw new NotFoundException();
    const d = cleanProfile(b ?? {});
    if (b?.verified !== undefined && !!b.verified !== before.verified) {
      if (req.user?.role !== 'ADMIN') throw new ForbiddenException('Podatke sektora potvrđuje administrator.');
      d.verified = !!b.verified;
    }
    if (!Object.keys(d).length) return before;
    const s = await this.db.update<any>('sectors', sid, d);
    await this.audit.log(req, { action: 'Uredio/la profil sektora', entity: 'postavke', entityId: sid, target: s!.publicTitle || s!.name, before, after: s });
    return this.db.one(`SELECT ${PROFILE_COLS} FROM sectors WHERE "id"=$1`, [sid]);
  }

  /** Mijenja se naziv i aktivnost; ključ ostaje (veže objave i korisnike). */
  @Patch(':id')
  @Can('korisnici', 'write')
  async update(@Param('id') sid: string, @Body() b: any, @Req() req: any) {
    const before = await this.db.one<Sector>(`SELECT * FROM sectors WHERE "id"=$1`, [sid]);
    if (!before) throw new NotFoundException();
    const d: any = {};
    if (b.name !== undefined) { const n = String(b.name).trim(); if (n.length < 2) throw new BadRequestException('Unesite naziv sektora.'); d.name = n; }
    if (b.active !== undefined) d.active = !!b.active;
    if (b.sort !== undefined) d.sort = Number(b.sort) || 0;
    const s = await this.db.update<Sector>('sectors', sid, d);
    if (d.name && d.name !== before.name) await this.db.q(`UPDATE documents SET "sector"=$2 WHERE "sector"=$1`, [before.name, d.name]);
    await this.audit.log(req, { action: 'Uredio/la sektor', entity: 'postavke', entityId: sid, target: s!.name, before, after: s });
    return s;
  }
}
