/**
 * Izgled portala (builder): blokovi „home“, „header“ i „footer“ kao JSON.
 * Javno: GET /site-blocks/:key vraća sačuvano ili null (web tada koristi zadane vrijednosti iz koda).
 * CMS: čuvanje s provjerom oblika i adresa, historija verzija i vraćanje, popis slika za odabir.
 */
import { BadRequestException, Body, Controller, Get, NotFoundException, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { Db, id } from './db';
import { AuthGuard } from './auth';
import { Can } from './rbac';
import { AuditService } from './audit';

export const BLOCKS = ['home', 'header', 'footer'] as const;
export type BlockKey = (typeof BLOCKS)[number];
const LABEL: Record<BlockKey, string> = { home: 'naslovnu', header: 'zaglavlje i meni', footer: 'footer' };

const URL_KEYS = /^(href|url|src|srcMobile|img|moreHref|archiveHref|primaryHref|secondaryHref|badgeHref)$/;
const SAFE_URL = /^(\/[^\s<>"]*|https:\/\/[^\s<>"]+|tel:[+\d\s]+|mailto:[^\s<>"]+)$/;
const KEY = /^[a-zA-Z][a-zA-Z0-9_]{0,40}$/;
const MAX_BYTES = 200_000;

/** Čisti JSON bloka: samo obični objekti, nizovi, tekst, brojevi i da/ne; adrese moraju biti relativne ili https. */
export function cleanBlock(v: unknown, path = 'blok', depth = 0): unknown {
  if (depth > 8) throw new BadRequestException(`${path}: previše ugniježđeno`);
  if (v === null || typeof v === 'boolean') return v;
  if (typeof v === 'number') { if (!Number.isFinite(v)) throw new BadRequestException(`${path}: neispravan broj`); return v; }
  if (typeof v === 'string') return v.trim().slice(0, 4000);
  if (Array.isArray(v)) {
    if (v.length > 60) throw new BadRequestException(`${path}: najviše 60 stavki`);
    return v.map((x, i) => cleanBlock(x, `${path}[${i + 1}]`, depth + 1));
  }
  if (typeof v === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
      if (!KEY.test(k)) throw new BadRequestException(`${path}: neispravno polje „${k}“`);
      const c = cleanBlock(x, `${path}.${k}`, depth + 1);
      if (URL_KEYS.test(k) && typeof c === 'string' && c && !SAFE_URL.test(c)) throw new BadRequestException(`${path}.${k}: adresa mora počinjati s /, https://, tel: ili mailto:`);
      out[k] = c;
    }
    return out;
  }
  throw new BadRequestException(`${path}: nedozvoljena vrijednost`);
}

function keyOf(k: string): BlockKey {
  if (!(BLOCKS as readonly string[]).includes(k)) throw new NotFoundException('Nepoznat blok');
  return k as BlockKey;
}

@Controller('site-blocks')
export class PublicSiteBlocksController {
  constructor(private db: Db) {}

  @Get(':key')
  async one(@Param('key') k: string) {
    const r = await this.db.one(`SELECT "data","updatedAt" FROM site_blocks WHERE "key"=$1`, [keyOf(k)]);
    return { key: k, data: r?.data ?? null, updatedAt: r?.updatedAt ?? null };
  }
}

@Controller('admin/site-blocks')
@UseGuards(AuthGuard)
export class SiteBlocksController {
  constructor(private db: Db, private audit: AuditService) {}

  @Get()
  @Can('portal', 'read')
  list() {
    return this.db.q(`SELECT b."key", b."updatedAt", b."updatedBy", (SELECT count(*)::int FROM site_block_history h WHERE h."key"=b."key") "versions" FROM site_blocks b ORDER BY b."key"`);
  }

  @Get('media')
  @Can('portal', 'read')
  async media(@Query('limit') limit = '60') {
    const n = Math.min(Math.max(Number(limit) || 60, 1), 200);
    const rows = await this.db.q<{ id: string; fileName: string; mimeType: string; size: number; createdAt: Date }>(
      `SELECT "id","fileName","mimeType","size","createdAt" FROM media WHERE "mimeType" LIKE 'image/%' ORDER BY "createdAt" DESC LIMIT $1`, [n]);
    return rows.map((r) => ({ ...r, url: `/api/media/${r.id}` }));
  }

  @Get(':key')
  @Can('portal', 'read')
  async one(@Param('key') k: string) {
    const key = keyOf(k);
    const r = await this.db.one(`SELECT "data","updatedAt","updatedBy" FROM site_blocks WHERE "key"=$1`, [key]);
    const history = await this.db.q(`SELECT "id","savedAt","savedBy" FROM site_block_history WHERE "key"=$1 ORDER BY "savedAt" DESC LIMIT 20`, [key]);
    return { key, data: r?.data ?? null, updatedAt: r?.updatedAt ?? null, updatedBy: r?.updatedBy ?? null, history };
  }

  @Put(':key')
  @Can('portal', 'write')
  async save(@Param('key') k: string, @Body() b: any, @Req() req: any) {
    const key = keyOf(k);
    if (!b || typeof b.data !== 'object' || Array.isArray(b.data) || b.data === null) throw new BadRequestException('Nedostaje sadržaj bloka');
    const data = cleanBlock(b.data, LABEL[key]);
    const json = JSON.stringify(data);
    if (Buffer.byteLength(json) > MAX_BYTES) throw new BadRequestException('Sadržaj je prevelik (najviše 200 KB)');
    const who = req.user?.name ?? null;
    const before = await this.db.one(`SELECT "data" FROM site_blocks WHERE "key"=$1`, [key]);
    await this.db.q(
      `INSERT INTO site_blocks ("key","data","updatedBy") VALUES ($1,$2::jsonb,$3)
       ON CONFLICT ("tenantId","key") DO UPDATE SET "data"=EXCLUDED."data","updatedAt"=now(),"updatedBy"=EXCLUDED."updatedBy"`, [key, json, who]);
    await this.db.insert('site_block_history', { id: id(), key, data: json, savedBy: who });
    await this.db.q(`DELETE FROM site_block_history WHERE "key"=$1 AND "id" NOT IN (SELECT "id" FROM site_block_history WHERE "key"=$1 ORDER BY "savedAt" DESC LIMIT 50)`, [key]);
    await this.audit.log(req, { action: `Uredio/la izgled portala: ${LABEL[key]}`, entity: 'portal', entityId: key, target: LABEL[key], before: before?.data ?? null, after: data as Record<string, unknown> });
    return this.one(key);
  }

  @Post(':key/restore/:version')
  @Can('portal', 'write')
  async restore(@Param('key') k: string, @Param('version') v: string, @Req() req: any) {
    const key = keyOf(k);
    const h = await this.db.one(`SELECT "data" FROM site_block_history WHERE "key"=$1 AND "id"=$2`, [key, v]);
    if (!h) throw new NotFoundException('Verzija ne postoji');
    return this.save(key, { data: h.data }, req);
  }

  @Post(':key/reset')
  @Can('portal', 'write')
  async reset(@Param('key') k: string, @Req() req: any) {
    const key = keyOf(k);
    const before = await this.db.one(`SELECT "data" FROM site_blocks WHERE "key"=$1`, [key]);
    await this.db.q(`DELETE FROM site_blocks WHERE "key"=$1`, [key]);
    await this.audit.log(req, { action: `Vratio/la zadani izgled: ${LABEL[key]}`, entity: 'portal', entityId: key, target: LABEL[key], before: before?.data ?? null, after: null });
    return this.one(key);
  }
}
