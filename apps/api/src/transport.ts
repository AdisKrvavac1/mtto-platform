/**
 * Pilot resornog modula (ADR 0038): red vožnje javnog prijevoza za Ministarstvo prometa i veza.
 * Modul kataloga 'promet' (resorni, zadano isključen); prava preko modula 'registri'.
 * Vrsta dana: R radni dan (pon–pet), S subota, N nedjelja i praznik. Praznici se još ne računaju
 * (kalendar praznika HNK: provjeriti s Ministarstvom), pa praznik radnim danom vrijedi kao R.
 */
import { BadRequestException, Body, Controller, Delete, Get, NotFoundException, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { Db, id } from './db';
import { AuthGuard } from './auth';
import { Can } from './rbac';
import { AuditService } from './audit';
import { Feature } from './catalog';

export type Stop = { name: string; min: number };
export type Departure = { time: string; days: string };
export type Line = {
  id: string; code: string; name: string; carrier: string; kind: string; stops: Stop[]; departures: Departure[];
  validFrom: string | null; validTo: string | null; note: string; published: boolean; demo: boolean; updatedAt?: string;
};

export const KINDS = ['gradski', 'prigradski', 'medjugradski'];
const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function cleanStops(v: unknown): Stop[] {
  if (!Array.isArray(v) || v.length < 2 || v.length > 60) throw new BadRequestException('Linija treba od 2 do 60 stanica.');
  let prev = -1;
  return v.map((s: any, i) => {
    const name = String(s?.name ?? '').trim().slice(0, 120);
    const min = Number(s?.min);
    if (!name) throw new BadRequestException(`Stanica ${i + 1}: naziv je obavezan.`);
    if (!Number.isInteger(min) || min < 0 || min > 1440) throw new BadRequestException(`Stanica „${name}“: minute od polaska moraju biti cijeli broj 0–1440.`);
    if (i === 0 && min !== 0) throw new BadRequestException('Prva stanica ima 0 minuta (polazak).');
    if (min < prev) throw new BadRequestException(`Stanica „${name}“: minute ne smiju biti manje od prethodne stanice.`);
    prev = min;
    return { name, min };
  });
}

export function cleanDepartures(v: unknown): Departure[] {
  if (!Array.isArray(v) || v.length > 200) throw new BadRequestException('Najviše 200 polazaka.');
  const out = v.map((d: any) => {
    const time = String(d?.time ?? '').trim();
    const days = [...new Set(String(d?.days ?? '').toUpperCase().replace(/[^RSN]/g, '').split(''))].sort((a, b) => 'RSN'.indexOf(a) - 'RSN'.indexOf(b)).join('');
    if (!TIME.test(time)) throw new BadRequestException(`Polazak „${time}“: vrijeme u obliku SS:MM (npr. 06:30).`);
    if (!days) throw new BadRequestException(`Polazak ${time}: izaberite dane (R, S, N).`);
    return { time, days };
  });
  return out.sort((a, b) => a.time.localeCompare(b.time));
}

/** Vrsta dana za datum (YYYY-MM-DD): R, S ili N. */
export function dayType(date: string): 'R' | 'S' | 'N' {
  const d = new Date(`${date}T12:00:00Z`).getUTCDay();
  return d === 0 ? 'N' : d === 6 ? 'S' : 'R';
}

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase().trim();
const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const fmt = (m: number) => `${String(Math.floor((m % 1440) / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

export type Trip = { lineId: string; code: string; name: string; carrier: string; kind: string; from: string; to: string; departs: string; arrives: string; minutes: number; nextDay: boolean; demo: boolean };

/**
 * Polasci od stanice do stanice na dan: linija mora važiti tog dana, imati obje stanice redom
 * (polazna prije dolazne) i polazak za tu vrstu dana. Poredano po vremenu polaska sa polazne stanice.
 */
export function searchTrips(lines: Line[], from: string, to: string, date: string): Trip[] {
  const f = norm(from), t = norm(to), dt = dayType(date);
  if (!f || !t) return [];
  const out: Trip[] = [];
  for (const l of lines) {
    if (!l.published) continue;
    if (l.validFrom && date < l.validFrom) continue;
    if (l.validTo && date > l.validTo) continue;
    const i = l.stops.findIndex((s) => norm(s.name).includes(f));
    if (i < 0) continue;
    const j = l.stops.findIndex((s, k) => k > i && norm(s.name).includes(t));
    if (j < 0) continue;
    for (const d of l.departures) {
      if (!d.days.includes(dt)) continue;
      const a = toMin(d.time) + l.stops[i].min, b = toMin(d.time) + l.stops[j].min;
      out.push({ lineId: l.id, code: l.code, name: l.name, carrier: l.carrier, kind: l.kind, from: l.stops[i].name, to: l.stops[j].name,
        departs: fmt(a), arrives: fmt(b), minutes: b - a, nextDay: Math.floor(b / 1440) > 0, demo: l.demo });
    }
  }
  return out.sort((x, y) => x.departs.localeCompare(y.departs) || x.minutes - y.minutes);
}

const PUBLIC_COLS = `"id","code","name","carrier","kind","stops","departures","validFrom"::text "validFrom","validTo"::text "validTo","note","published","demo","updatedAt"`;

@Feature('promet')
@Controller('transport')
export class PublicTransportController {
  constructor(private db: Db) {}

  private lines() { return this.db.q<Line>(`SELECT ${PUBLIC_COLS} FROM transport_lines WHERE "published" ORDER BY "code","name"`); }

  @Get('lines')
  async list() { return this.lines(); }

  /** Nazivi stanica za pretragu (autodopuna). */
  @Get('stops')
  async stops() {
    const r = await this.db.q<{ name: string }>(`SELECT DISTINCT s->>'name' "name" FROM transport_lines, jsonb_array_elements("stops") s WHERE "published" ORDER BY 1`);
    return r.map((x) => x.name);
  }

  @Get('search')
  async search(@Query('from') from = '', @Query('to') to = '', @Query('date') date = '') {
    const day = DATE.test(date) ? date : new Date().toISOString().slice(0, 10);
    if (String(from).length > 120 || String(to).length > 120) throw new BadRequestException('Predug naziv stanice.');
    return { date: day, dayType: dayType(day), trips: searchTrips(await this.lines(), String(from), String(to), day).slice(0, 200) };
  }
}

@Feature('promet')
@Controller('admin/transport')
@UseGuards(AuthGuard)
export class TransportController {
  constructor(private db: Db, private audit: AuditService) {}

  private data(b: any, req: any) {
    const code = String(b?.code ?? '').trim().slice(0, 20);
    const name = String(b?.name ?? '').trim().slice(0, 200);
    if (!code || !name) throw new BadRequestException('Broj i naziv linije su obavezni.');
    const kind = KINDS.includes(b?.kind) ? b.kind : 'medjugradski';
    const validFrom = b?.validFrom ? String(b.validFrom) : null;
    const validTo = b?.validTo ? String(b.validTo) : null;
    if ((validFrom && !DATE.test(validFrom)) || (validTo && !DATE.test(validTo))) throw new BadRequestException('Datumi važenja u obliku GGGG-MM-DD.');
    if (validFrom && validTo && validTo < validFrom) throw new BadRequestException('Kraj važenja je prije početka.');
    return {
      code, name, kind, validFrom, validTo,
      carrier: String(b?.carrier ?? '').trim().slice(0, 200),
      stops: JSON.stringify(cleanStops(b?.stops)),
      departures: JSON.stringify(cleanDepartures(b?.departures ?? [])),
      note: String(b?.note ?? '').trim().slice(0, 1000),
      published: !!b?.published, demo: !!b?.demo, updatedBy: req.user?.name ?? null,
    };
  }

  @Get()
  @Can('registri', 'read')
  list() { return this.db.q(`SELECT ${PUBLIC_COLS} FROM transport_lines ORDER BY "code","name"`); }

  @Post()
  @Can('registri', 'write')
  async create(@Body() b: any, @Req() req: any) {
    const d = this.data(b, req);
    const l = await this.db.insert<Line>('transport_lines', { id: id(), ...d });
    await this.audit.log(req, { action: 'Kreirao/la liniju', entity: 'promet', entityId: l.id, target: `${d.code} ${d.name}` });
    return l;
  }

  @Patch(':id')
  @Can('registri', 'write')
  async update(@Param('id') lid: string, @Body() b: any, @Req() req: any) {
    const before = await this.db.one<Line>(`SELECT ${PUBLIC_COLS} FROM transport_lines WHERE "id"=$1`, [lid]);
    if (!before) throw new NotFoundException('Linija ne postoji.');
    const d = this.data(b, req);
    await this.db.q(`UPDATE transport_lines SET "code"=$2,"name"=$3,"carrier"=$4,"kind"=$5,"stops"=$6,"departures"=$7,"validFrom"=$8,"validTo"=$9,"note"=$10,"published"=$11,"demo"=$12,"updatedBy"=$13,"updatedAt"=now() WHERE "id"=$1`,
      [lid, d.code, d.name, d.carrier, d.kind, d.stops, d.departures, d.validFrom, d.validTo, d.note, d.published, d.demo, d.updatedBy]);
    await this.audit.log(req, { action: before.published !== d.published ? (d.published ? 'Objavio/la liniju' : 'Povukao/la liniju') : 'Izmijenio/la liniju', entity: 'promet', entityId: lid, target: `${d.code} ${d.name}` });
    return this.db.one(`SELECT ${PUBLIC_COLS} FROM transport_lines WHERE "id"=$1`, [lid]);
  }

  @Delete(':id')
  @Can('registri', 'delete')
  async remove(@Param('id') lid: string, @Req() req: any) {
    const l = await this.db.one<Line>(`SELECT "code","name" FROM transport_lines WHERE "id"=$1`, [lid]);
    if (!l) throw new NotFoundException('Linija ne postoji.');
    await this.db.q(`DELETE FROM transport_lines WHERE "id"=$1`, [lid]);
    await this.audit.log(req, { action: 'Obrisao/la liniju', entity: 'promet', entityId: lid, target: `${l.code} ${l.name}` });
    return { ok: true };
  }
}
