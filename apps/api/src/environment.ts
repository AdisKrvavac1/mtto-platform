/**
 * Sprint 16, Okoliš.
 * F4-08: zaštićena područja kao GIS sloj. Zapisi su u registru „zasticena-podrucja“; granice (GeoJSON poligon)
 *   učitava referent iz službenog izvora. Javni sloj je GeoJSON FeatureCollection (poligon ili tačka).
 * F4-06: okolišnim dozvolama kojima je prošao rok važenja status se svako jutro mijenja u „Istekla“.
 */
import { BadRequestException, Body, Controller, Delete, Get, Injectable, NotFoundException, OnModuleInit, Param, Post, Req, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { Db } from './db';
import { AuthGuard } from './auth';
import { Can } from './rbac';
import { AuditService } from './audit';
import { logJson } from './observability';
import { Feature } from './catalog';

export const PROTECTED_REGISTRY = 'zasticena-podrucja';
/** Okvir šire regije (BiH i granični pojas): granice izvan njega su gotovo sigurno pogrešna projekcija. */
const BBOX = { minLng: 15.5, maxLng: 19.8, minLat: 42.4, maxLat: 45.4 };
const MAX_VERTICES = 60_000;

type Polygon = { type: 'Polygon'; coordinates: number[][][] };
type MultiPolygon = { type: 'MultiPolygon'; coordinates: number[][][][] };

/** Prima Polygon, MultiPolygon, Feature ili FeatureCollection s poligonima; vraća jednu geometriju u WGS84. */
export function cleanBoundary(input: unknown): { geometry: Polygon | MultiPolygon; vertices: number } {
  let g: any = typeof input === 'string' ? (() => { try { return JSON.parse(input); } catch { throw new BadRequestException('Datoteka nije ispravan GeoJSON.'); } })() : input;
  if (g?.type === 'FeatureCollection') {
    const polys = (g.features ?? []).map((f: any) => f?.geometry).filter((x: any) => x && (x.type === 'Polygon' || x.type === 'MultiPolygon'));
    if (!polys.length) throw new BadRequestException('GeoJSON ne sadrži poligon.');
    g = polys.length === 1 ? polys[0] : { type: 'MultiPolygon', coordinates: polys.flatMap((p: any) => (p.type === 'Polygon' ? [p.coordinates] : p.coordinates)) };
  } else if (g?.type === 'Feature') g = g.geometry;
  if (!g || (g.type !== 'Polygon' && g.type !== 'MultiPolygon')) throw new BadRequestException('Granica mora biti poligon (Polygon ili MultiPolygon).');
  const polys: number[][][][] = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  if (!Array.isArray(polys) || !polys.length) throw new BadRequestException('Poligon je prazan.');
  let vertices = 0;
  for (const poly of polys) {
    if (!Array.isArray(poly) || !poly.length) throw new BadRequestException('Poligon je prazan.');
    for (const ring of poly) {
      if (!Array.isArray(ring) || ring.length < 4) throw new BadRequestException('Svaki prsten poligona treba najmanje 4 tačke.');
      for (const pt of ring) {
        if (!Array.isArray(pt) || pt.length < 2 || !Number.isFinite(pt[0]) || !Number.isFinite(pt[1])) throw new BadRequestException('Koordinate nisu brojevi.');
        if (pt[0] < BBOX.minLng || pt[0] > BBOX.maxLng || pt[1] < BBOX.minLat || pt[1] > BBOX.maxLat)
          throw new BadRequestException('Koordinate su izvan Bosne i Hercegovine. Granica mora biti u WGS84 (EPSG:4326, dužina pa širina).');
        vertices++;
      }
      const [a, b] = [ring[0], ring[ring.length - 1]];
      if (a[0] !== b[0] || a[1] !== b[1]) throw new BadRequestException('Prsten poligona nije zatvoren (prva i zadnja tačka se razlikuju).');
    }
  }
  if (vertices > MAX_VERTICES) throw new BadRequestException(`Granica ima ${vertices} tačaka; najviše ${MAX_VERTICES}. Pojednostavite geometriju.`);
  const round = (pt: number[]) => [Math.round(pt[0] * 1e6) / 1e6, Math.round(pt[1] * 1e6) / 1e6];
  const geometry = g.type === 'Polygon'
    ? { type: 'Polygon' as const, coordinates: (g.coordinates as number[][][]).map((r) => r.map(round)) }
    : { type: 'MultiPolygon' as const, coordinates: (g.coordinates as number[][][][]).map((p) => p.map((r) => r.map(round))) };
  return { geometry, vertices };
}

type Row = { id: string; data: Record<string, any>; lat: number | null; lng: number | null; geojson: any | null };

@Feature('okolis')
@Controller()
export class ProtectedAreasController {
  constructor(private db: Db) {}

  /** Javni GIS sloj: poligon kad postoji granica, inače tačka. */
  @Get('protected-areas.geojson')
  async geojson(@Res() res: Response) {
    const rows = await this.db.q<Row>(`SELECT e."id",e."data",e."lat",e."lng",b."geojson" FROM registry_entries e JOIN registries r ON r."id"=e."registryId"
      LEFT JOIN registry_boundaries b ON b."entryId"=e."id" WHERE r."slug"=$1 AND r."public" AND e."status"='AKTIVAN'`, [PROTECTED_REGISTRY]);
    const features = rows.filter((r) => r.geojson || (r.lat != null && r.lng != null)).map((r) => ({
      type: 'Feature', id: r.id,
      geometry: r.geojson ?? { type: 'Point', coordinates: [r.lng, r.lat] },
      properties: { id: r.id, naziv: r.data.naziv, kategorija: r.data.kategorija ?? null, medjunarodno: r.data.medjunarodno ?? null, potvrdjeno: !!r.data.potvrdjeno, granica: !!r.geojson, link: `/registri/${PROTECTED_REGISTRY}/${r.id}` },
    }));
    res.setHeader('Content-Type', 'application/geo+json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.send(JSON.stringify({ type: 'FeatureCollection', name: 'Zaštićena područja HNK', features }));
  }
}

@Feature('okolis')
@Controller('admin/protected-areas')
@UseGuards(AuthGuard)
export class ProtectedAreasAdminController {
  constructor(private db: Db, private audit: AuditService) {}

  @Get()
  @Can('registri', 'read')
  list() {
    return this.db.q(`SELECT e."id",e."data"->>'naziv' "naziv",e."data"->>'kategorija' "kategorija",e."lat",e."lng",e."status",r."id" "registryId",
      b."vertices",b."source",b."updatedAt" "boundaryUpdatedAt" FROM registry_entries e JOIN registries r ON r."id"=e."registryId"
      LEFT JOIN registry_boundaries b ON b."entryId"=e."id" WHERE r."slug"=$1 ORDER BY e."data"->>'naziv'`, [PROTECTED_REGISTRY]);
  }

  @Post(':id/boundary')
  @Can('registri', 'write')
  async setBoundary(@Param('id') eid: string, @Body() b: any, @Req() req: any) {
    const e = await this.entry(eid);
    const source = String(b?.source ?? '').trim().slice(0, 300);
    if (source.length < 3) throw new BadRequestException('Navedite izvor granice (npr. prostorni plan, akt o proglašenju).');
    const { geometry, vertices } = cleanBoundary(b?.geojson);
    await this.db.q(`INSERT INTO registry_boundaries ("entryId","geojson","source","vertices","updatedBy","updatedAt") VALUES ($1,$2,$3,$4,$5,now())
      ON CONFLICT ("entryId") DO UPDATE SET "geojson"=EXCLUDED."geojson","source"=EXCLUDED."source","vertices"=EXCLUDED."vertices","updatedBy"=EXCLUDED."updatedBy","updatedAt"=now()`,
      [eid, JSON.stringify(geometry), source, vertices, req.user.sub]);
    await this.audit.log(req, { action: 'Učitao/la granicu zaštićenog područja', entity: 'registri', entityId: eid, target: `${e.naziv} (${vertices} tačaka, izvor: ${source})` });
    return { ok: true, vertices };
  }

  @Delete(':id/boundary')
  @Can('registri', 'delete')
  async removeBoundary(@Param('id') eid: string, @Req() req: any) {
    const e = await this.entry(eid);
    await this.db.q(`DELETE FROM registry_boundaries WHERE "entryId"=$1`, [eid]);
    await this.audit.log(req, { action: 'Uklonio/la granicu zaštićenog područja', entity: 'registri', entityId: eid, target: e.naziv });
    return { ok: true };
  }

  private async entry(eid: string) {
    const e = await this.db.one<{ naziv: string }>(`SELECT e."data"->>'naziv' "naziv" FROM registry_entries e JOIN registries r ON r."id"=e."registryId" WHERE e."id"=$1 AND r."slug"=$2`, [eid, PROTECTED_REGISTRY]);
    if (!e) throw new NotFoundException('Zaštićeno područje nije pronađeno.');
    return e;
  }
}

@Injectable()
export class PermitExpiryScheduler implements OnModuleInit {
  constructor(private db: Db) {}
  onModuleInit() {
    if (process.env.NODE_ENV === 'test') return;
    setInterval(() => {
      const hm = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Europe/Sarajevo' }).format(new Date());
      if (hm.startsWith('05:')) this.run().catch((e) => logJson('error', 'Označavanje isteklih dozvola nije uspjelo', { error: e?.message }));
    }, 10 * 60_000).unref();
  }
  /** Važeće dozvole s prošlim rokom → Istekla. Dozvole „u obnovi“ ostaju u obnovi dok referent ne odluči. */
  async run(today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Sarajevo' })) {
    let n = 0;
    await this.db.system(() => this.db.withLock(727060, async () => {
      const r = await this.db.q(`UPDATE permits SET "status"='ISTEKLA',"updatedAt"=now() WHERE "status"='VAZECA' AND "validUntil" < $1::date RETURNING "id"`, [today]);
      n = r.length;
    }));
    if (n) logJson('info', 'Okolišne dozvole označene kao istekle', { count: n });
    return n;
  }
}
