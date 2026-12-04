/**
 * Sprint 15, Trgovina.
 * F4-03: kontrolne liste za samoprocjenu. Portal prikazuje liste; odgovori trgovca ostaju u pregledniku i ne šalju se.
 * F4-04: pregled cijena i opskrbljenosti iz registra „pracenje-cijena“ (zapise unose referenti ili CSV uvozom).
 */
import { BadRequestException, Body, Controller, Delete, Get, NotFoundException, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { Db, id } from './db';
import { AuthGuard } from './auth';
import { Can, can } from './rbac';
import { AuditService } from './audit';
import { slugify } from './util';
import { Feature } from './catalog';

export const PRICE_REGISTRY = 'pracenje-cijena';

/* ───────── F4-03 kontrolne liste ───────── */

export type ChecklistItem = { id: string; text: string; hint?: string; legal?: string; link?: string };
export type ChecklistSection = { title: string; items: ChecklistItem[] };
const URL_OK = /^(\/[^\s]*|https:\/\/[^\s]+)$/;

export function cleanSections(v: unknown): ChecklistSection[] {
  if (!Array.isArray(v) || !v.length || v.length > 20) throw new BadRequestException('Lista treba imati od 1 do 20 cjelina.');
  const seen = new Set<string>();
  return v.map((s: any, si) => {
    const title = String(s?.title ?? '').trim().slice(0, 150);
    if (!title) throw new BadRequestException(`Cjelina ${si + 1}: naslov je obavezan.`);
    if (!Array.isArray(s?.items) || !s.items.length || s.items.length > 40) throw new BadRequestException(`Cjelina „${title}“: od 1 do 40 pitanja.`);
    const items = s.items.map((it: any, ii: number) => {
      const text = String(it?.text ?? '').trim().slice(0, 500);
      if (text.length < 5) throw new BadRequestException(`Cjelina „${title}“, pitanje ${ii + 1}: tekst je prekratak.`);
      let iid = slugify(String(it?.id || text).slice(0, 60)) || `p-${si + 1}-${ii + 1}`;
      while (seen.has(iid)) iid = `${iid}-${ii + 1}`;
      seen.add(iid);
      const link = String(it?.link ?? '').trim().slice(0, 300);
      if (link && !URL_OK.test(link)) throw new BadRequestException(`Pitanje „${text.slice(0, 40)}…“: link počinje s / ili https://`);
      const out: ChecklistItem = { id: iid, text };
      const hint = String(it?.hint ?? '').trim().slice(0, 500); if (hint) out.hint = hint;
      const legal = String(it?.legal ?? '').trim().slice(0, 300); if (legal) out.legal = legal;
      if (link) out.link = link;
      return out;
    });
    return { title, items };
  });
}

/** F4-09: namjena liste – samoprocjena (trgovci, ugostitelji) i/ili javna lista inspekcije. */
export function cleanUsage(v: unknown): string[] {
  const u = [...new Set((Array.isArray(v) ? v : []).map(String))].filter((x) => x === 'SAMOPROCJENA' || x === 'INSPEKCIJA');
  if (!u.length) throw new BadRequestException('Odaberite gdje se lista koristi: samoprocjena, inspekcija ili oboje.');
  return u;
}

@Feature('trgovina')
@Controller('checklists')
export class PublicChecklistsController {
  constructor(private db: Db) {}
  /** ?usage=SAMOPROCJENA | INSPEKCIJA (F4-09); bez parametra sve objavljene liste. */
  @Get()
  list(@Query('usage') usage?: string) {
    const u = usage === 'INSPEKCIJA' || usage === 'SAMOPROCJENA' ? usage : null;
    return this.db.q(`SELECT "slug","title","description","sector","audience","verified","usage","inspection",
      (SELECT sum(jsonb_array_length(s->'items'))::int FROM jsonb_array_elements("sections") s) "itemCount", "updatedAt"
      FROM checklists WHERE "published" AND ($1::text IS NULL OR $1 = ANY("usage")) ORDER BY "title"`, [u]);
  }
  @Get(':slug')
  async one(@Param('slug') slug: string) {
    const c = await this.db.one(`SELECT "slug","title","description","sector","audience","sections","legalNote","verified","usage","inspection","updatedAt" FROM checklists WHERE "slug"=$1 AND "published"`, [slug]);
    if (!c) throw new NotFoundException('Kontrolna lista nije pronađena.');
    return c;
  }
}

@Feature('trgovina')
@Controller('admin/checklists')
@UseGuards(AuthGuard)
export class ChecklistsController {
  constructor(private db: Db, private audit: AuditService) {}

  @Get()
  @Can('registri', 'read')
  list() {
    return this.db.q(`SELECT "id","slug","title","sector","audience","published","verified","usage","inspection","updatedAt",
      (SELECT sum(jsonb_array_length(s->'items'))::int FROM jsonb_array_elements("sections") s) "itemCount" FROM checklists ORDER BY "title"`);
  }

  @Get(':id')
  @Can('registri', 'read')
  async one(@Param('id') cid: string) { return this.get(cid); }

  @Post()
  @Can('registri', 'write')
  async create(@Body() b: any, @Req() req: any) {
    const title = String(b?.title ?? '').trim().slice(0, 200);
    if (title.length < 3) throw new BadRequestException('Naslov je obavezan.');
    let slug = slugify(b?.slug || title);
    if (await this.db.one(`SELECT 1 FROM checklists WHERE "slug"=$1`, [slug])) slug = `${slug}-${Date.now().toString(36)}`;
    const sections = b?.sections ? cleanSections(b.sections) : [{ title: 'Opšte', items: [{ id: 'prvo-pitanje', text: 'Prvo pitanje (uredite tekst).' }] }];
    const c = await this.db.insert('checklists', { id: id(), slug, title, sector: b?.sector || null, sections: JSON.stringify(sections), published: false });
    await this.audit.log(req, { action: 'Kreirao/la kontrolnu listu', entity: 'registri', entityId: c.id, target: title });
    return c;
  }

  @Patch(':id')
  @Can('registri', 'write')
  async update(@Param('id') cid: string, @Body() b: any, @Req() req: any) {
    const before = await this.get(cid);
    const d: Record<string, any> = {};
    for (const [k, max] of [['title', 200], ['description', 600], ['audience', 80], ['legalNote', 600]] as const) if (b[k] !== undefined) d[k] = String(b[k] ?? '').trim().slice(0, max);
    if (d.title !== undefined && d.title.length < 3) throw new BadRequestException('Naslov je obavezan.');
    if (b.sector !== undefined) d.sector = b.sector ? String(b.sector).slice(0, 80) : null;
    if (b.sections !== undefined) d.sections = JSON.stringify(cleanSections(b.sections));
    if (b.published !== undefined) d.published = !!b.published;
    if (b.usage !== undefined) d.usage = cleanUsage(b.usage);
    if (b.inspection !== undefined) d.inspection = b.inspection ? String(b.inspection).slice(0, 80) : null;
    if (b.verified !== undefined && !!b.verified !== before.verified) {
      if (!can(req.user?.role, 'registri', 'publish')) throw new BadRequestException('Sadržaj potvrđuje administrator.');
      d.verified = !!b.verified;
    }
    const after = await this.db.update('checklists', cid, d, true);
    await this.audit.log(req, { action: d.verified && !before.verified ? 'Potvrdio/la sadržaj kontrolne liste' : 'Uredio/la kontrolnu listu', entity: 'registri', entityId: cid, target: after!.title, before, after });
    return after;
  }

  @Delete(':id')
  @Can('registri', 'delete')
  async remove(@Param('id') cid: string, @Req() req: any) {
    const c = await this.get(cid);
    await this.db.q(`DELETE FROM checklists WHERE "id"=$1`, [cid]);
    await this.audit.log(req, { action: 'Obrisao/la kontrolnu listu', entity: 'registri', entityId: cid, target: c.title, before: c });
    return { ok: true };
  }

  private async get(cid: string) {
    const c = await this.db.one<any>(`SELECT * FROM checklists WHERE "id"=$1`, [cid]);
    if (!c) throw new NotFoundException('Kontrolna lista nije pronađena.');
    return c;
  }
}

/* ───────── F4-04 cijene i opskrbljenost ───────── */

export type PriceRow = { datum: string; proizvod: string; jedinica: string; kategorija?: string; opcina: string; cijena?: number | null; dostupno: boolean };
export type ProductSummary = {
  proizvod: string; jedinica: string; kategorija: string | null;
  avg: number | null; min: number | null; max: number | null; n: number; dostupnost: number;
  prevAvg: number | null; change: number | null; history: { datum: string; avg: number | null }[];
};

const round2 = (x: number) => Math.round(x * 100) / 100;
const key = (r: PriceRow) => `${r.proizvod.trim().toLowerCase()}|${r.jedinica.trim().toLowerCase()}`;

/** Zbirni pregled po proizvodu: zadnje praćenje, poređenje s prethodnim, historija prosjeka. */
export function summarize(rows: PriceRow[], opts: { opcina?: string; history?: number } = {}) {
  const data = rows.filter((r) => r.datum && r.proizvod && r.jedinica && (!opts.opcina || r.opcina === opts.opcina));
  const dates = [...new Set(data.map((r) => r.datum))].sort();
  const groups = new Map<string, PriceRow[]>();
  for (const r of data) (groups.get(key(r)) ?? groups.set(key(r), []).get(key(r))!).push(r);
  const products: ProductSummary[] = [];
  for (const g of groups.values()) {
    const byDate = new Map<string, PriceRow[]>();
    for (const r of g) (byDate.get(r.datum) ?? byDate.set(r.datum, []).get(r.datum)!).push(r);
    const ds = [...byDate.keys()].sort();
    const stat = (list: PriceRow[]) => {
      const p = list.filter((r) => r.dostupno && typeof r.cijena === 'number' && r.cijena > 0).map((r) => r.cijena as number);
      return { avg: p.length ? round2(p.reduce((a, b) => a + b, 0) / p.length) : null, min: p.length ? Math.min(...p) : null, max: p.length ? Math.max(...p) : null, n: list.length, dostupnost: list.length ? Math.round((100 * list.filter((r) => r.dostupno).length) / list.length) : 0 };
    };
    const last = stat(byDate.get(ds[ds.length - 1])!);
    const prev = ds.length > 1 ? stat(byDate.get(ds[ds.length - 2])!) : null;
    const change = last.avg != null && prev?.avg ? round2((100 * (last.avg - prev.avg)) / prev.avg) : null;
    products.push({
      proizvod: g[g.length - 1].proizvod.trim(), jedinica: g[g.length - 1].jedinica.trim(), kategorija: g[g.length - 1].kategorija ?? null,
      ...last, prevAvg: prev?.avg ?? null, change,
      history: ds.slice(-(opts.history ?? 12)).map((d) => ({ datum: d, avg: stat(byDate.get(d)!).avg })),
    });
  }
  products.sort((a, b) => (a.kategorija ?? '').localeCompare(b.kategorija ?? '', 'bs') || a.proizvod.localeCompare(b.proizvod, 'bs'));
  // korpa: zbir prosjeka po datumu, samo proizvodi koji imaju cijenu u svakom od zadnjih datuma
  const recent = dates.slice(-(opts.history ?? 12));
  const inAll = products.filter((p) => recent.every((d) => p.history.find((h) => h.datum === d)?.avg != null));
  const basket = inAll.length ? recent.map((d) => ({ datum: d, total: round2(inAll.reduce((a, p) => a + (p.history.find((h) => h.datum === d)!.avg as number), 0)) })) : [];
  return { lastDate: dates[dates.length - 1] ?? null, dates: recent, products, basket: { products: inAll.map((p) => p.proizvod), series: basket } };
}

@Feature('trgovina')
@Controller('market')
export class MarketController {
  constructor(private db: Db) {}

  @Get('prices')
  async prices(@Query('opcina') opcina?: string) {
    const reg = await this.db.one<{ id: string; name: string; isDemo: boolean }>(`SELECT "id","name","isDemo" FROM registries WHERE "slug"=$1 AND "public"`, [PRICE_REGISTRY]);
    if (!reg) return { registry: null, lastDate: null, dates: [], products: [], basket: { products: [], series: [] }, opcine: [] };
    const rows = await this.db.q<{ data: PriceRow; isDemo: boolean }>(`SELECT "data","isDemo" FROM registry_entries WHERE "registryId"=$1 AND "status"='AKTIVAN' ORDER BY "data"->>'datum'`, [reg.id]);
    const all = rows.map((r) => r.data);
    return {
      registry: { slug: PRICE_REGISTRY, name: reg.name }, demo: reg.isDemo || rows.some((r) => r.isDemo),
      opcine: [...new Set(all.map((r) => r.opcina).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'bs')),
      ...summarize(all, { opcina: opcina || undefined }),
    };
  }
}
