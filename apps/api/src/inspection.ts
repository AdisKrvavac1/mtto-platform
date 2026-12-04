/**
 * F4-10: zbirni rezultati inspekcijskog nadzora.
 * Izvor je registar „izvjestaj-nadzora“ (i „plan-nadzora“ za poređenje). Objavljuju se samo zbirni brojevi po godini,
 * području i inspekciji, nikad nazivi subjekata (pravni osnov za objavu naziva: provjeriti s Ministarstvom, pitanje B6).
 * Mali brojevi se ne prikazuju: ako je u grupi manje od MIN_GROUP nadzora, broj nepravilnosti, naloga i kazni ostaje skriven,
 * da se iz zbira ne bi mogao prepoznati pojedinačni subjekt.
 */
import { Controller, Get, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { Db } from './db';
import { Feature } from './catalog';

export const MIN_GROUP = 3;
export type ReportRow = { godina: number; period?: string; podrucje: string; inspekcija: string; nadzora?: number | null; subjekataNepravilnosti?: number | null; prekrsajnihNaloga?: number | null; iznosKazni?: number | null };
export type PlanRow = { godina: number; podrucje: string; inspekcija: string; planirano: number };

export type Group = {
  key: string; nadzora: number | null; planirano: number | null; nepravilnosti: number | null; nalozi: number | null; kazne: number | null;
  stopa: number | null; izvrsenje: number | null; suppressed: boolean;
};

const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const sum = (xs: (number | null)[]) => (xs.some((x) => x != null) ? xs.reduce<number>((a, x) => a + (x ?? 0), 0) : null);

/** Zbir po ključu, s prikrivanjem malih grupa. */
export function aggregate(rows: ReportRow[], plan: PlanRow[], keyOf: (r: { podrucje: string; inspekcija: string; godina: number }) => string): Group[] {
  const keys = [...new Set([...rows.map(keyOf), ...plan.map(keyOf)])];
  return keys.map((key) => {
    const rs = rows.filter((r) => keyOf(r) === key), ps = plan.filter((p) => keyOf(p) === key);
    const nadzora = sum(rs.map((r) => n(r.nadzora)));
    const planirano = sum(ps.map((p) => n(p.planirano)));
    const suppressed = nadzora != null && nadzora < MIN_GROUP;
    const nepravilnosti = suppressed ? null : sum(rs.map((r) => n(r.subjekataNepravilnosti)));
    return {
      key, nadzora, planirano, nepravilnosti,
      nalozi: suppressed ? null : sum(rs.map((r) => n(r.prekrsajnihNaloga))),
      kazne: suppressed ? null : sum(rs.map((r) => n(r.iznosKazni))),
      stopa: nadzora && nepravilnosti != null ? Math.round((1000 * nepravilnosti) / nadzora) / 10 : null,
      izvrsenje: planirano && nadzora != null ? Math.round((100 * nadzora) / planirano) : null,
      suppressed,
    };
  }).sort((a, b) => (b.nadzora ?? -1) - (a.nadzora ?? -1) || a.key.localeCompare(b.key, 'bs'));
}

@Feature('inspekcija')
@Controller('inspection')
export class InspectionResultsController {
  constructor(private db: Db) {}

  private async load() {
    const q = (slug: string) => this.db.q<{ data: any }>(`SELECT e."data" FROM registry_entries e JOIN registries r ON r."id"=e."registryId" WHERE r."slug"=$1 AND r."public" AND e."status"='AKTIVAN'`, [slug]);
    const [rep, pl] = await Promise.all([q('izvjestaj-nadzora'), q('plan-nadzora')]);
    const demo = await this.db.one<{ d: boolean }>(`SELECT bool_or(e."isDemo" OR r."isDemo") d FROM registry_entries e JOIN registries r ON r."id"=e."registryId" WHERE r."slug" IN ('izvjestaj-nadzora','plan-nadzora') AND e."status"='AKTIVAN'`);
    return { rows: rep.map((r) => r.data as ReportRow).filter((r) => r.godina), plan: pl.map((r) => r.data as PlanRow).filter((r) => r.godina), demo: !!demo?.d };
  }

  /** Zbirni rezultati za godinu (zadana: zadnja s izvještajem) i kretanje po godinama. */
  @Get('results')
  async results(@Query('godina') g?: string) {
    const { rows, plan, demo } = await this.load();
    const years = [...new Set([...rows.map((r) => r.godina), ...plan.map((p) => p.godina)])].sort((a, b) => b - a);
    const year = years.includes(Number(g)) ? Number(g) : (rows.length ? Math.max(...rows.map((r) => r.godina)) : years[0] ?? new Date().getFullYear());
    const yr = rows.filter((r) => r.godina === year), yp = plan.filter((p) => p.godina === year);
    return {
      year, years, demo, minGroup: MIN_GROUP,
      total: aggregate(yr, yp, () => 'ukupno')[0] ?? null,
      byArea: aggregate(yr, yp, (r) => r.podrucje),
      byInspection: aggregate(yr, yp, (r) => r.inspekcija),
      trend: aggregate(rows, plan, (r) => String(r.godina)).sort((a, b) => a.key.localeCompare(b.key)),
    };
  }

  @Get('results.csv')
  async csv(@Res() res: Response) {
    const { rows, plan } = await this.load();
    const years = [...new Set(rows.map((r) => r.godina))].sort();
    const lines = [['Godina', 'Područje', 'Planirano nadzora', 'Izvršeno nadzora', 'Subjekata s nepravilnostima', 'Prekršajnih naloga', 'Iznos kazni (KM)', 'Napomena']];
    for (const y of years) for (const a of aggregate(rows.filter((r) => r.godina === y), plan.filter((p) => p.godina === y), (r) => r.podrucje))
      lines.push([String(y), a.key, String(a.planirano ?? ''), String(a.nadzora ?? ''), String(a.nepravilnosti ?? ''), String(a.nalozi ?? ''), String(a.kazne ?? ''), a.suppressed ? `Manje od ${MIN_GROUP} nadzora: detalji nisu objavljeni` : '']);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="rezultati-nadzora.csv"');
    res.send('﻿' + lines.map((l) => l.map((c) => (/[;"\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(';')).join('\r\n'));
  }
}
