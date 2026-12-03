/**
 * Kalendar CMS-a (ADR 0031): događaji, aktivnosti, sastanci, napomene, planirane objave, konkursi i rokovi.
 * - Vlasnik vidi i uređuje svoje; pozvani korisnici vide događaj, a uređuju ga ako im je to dozvoljeno.
 * - JAVNO znači „svi korisnici CMS-a“ (interni kalendar Ministarstva); ništa iz kalendara ne ide na javni portal.
 * - Sistemske stavke (zakazane objave, rokovi javnih poziva, javne konsultacije) se ne spremaju:
 *   čitaju se iz postojećih tabela i u kalendaru su samo za pregled, s linkom na izvor.
 * - Pozvani korisnik dobija e-mail (može se isključiti pri spremanju).
 */
import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, NotFoundException, Param, Patch, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { Db, id } from './db';
import { AuthGuard } from './auth';
import { Can, can } from './rbac';
import { AuditService } from './audit';
import { footer } from './mail';
import { notifyUser } from './notify';

export const EVENT_KINDS = {
  DOGADJAJ: 'Događaj', SASTANAK: 'Sastanak', AKTIVNOST: 'Aktivnost', NAPOMENA: 'Napomena', OBJAVA: 'Objava', KONKURS: 'Konkurs / javni poziv', ROK: 'Rok',
} as const;
export type EventKind = keyof typeof EVENT_KINDS;
const VIS = ['PRIVATNO', 'JAVNO'] as const;
const MAX_RANGE_DAYS = 120;
const site = () => (process.env.PUBLIC_URL || 'https://mtto-platform.onrender.com').replace(/\/$/, '');

type Participant = { userId: string; canEdit: boolean };
export type EventInput = {
  title: string; kind: EventKind; description: string; location: string; startsAt: Date; endsAt: Date; allDay: boolean;
  visibility: (typeof VIS)[number]; sector: string | null; link: string; repeat: Repeat; repeatUntil: Date | null;
};
export const REPEAT = { NE: 'Ne ponavlja se', DNEVNO: 'Svaki dan', RADNI_DANI: 'Radnim danima', SEDMICNO: 'Svake sedmice', MJESECNO: 'Svakog mjeseca' } as const;
export type Repeat = keyof typeof REPEAT;
const TZ = 'Europe/Sarajevo';

/** Dijelovi datuma po lokalnom vremenu (Sarajevo). */
function parts(d: Date) {
  const f = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, weekday: 'short' }).formatToParts(d);
  const g = (t: string) => f.find((x) => x.type === t)!.value;
  return { y: +g('year'), m: +g('month'), d: +g('day'), h: +g('hour') % 24, mi: +g('minute'), wd: g('weekday') };
}
/** Lokalno vrijeme (Sarajevo) → UTC, ispravno i preko pomjeranja sata. */
export function zoned(y: number, m: number, d: number, h: number, mi: number) {
  let t = Date.UTC(y, m - 1, d, h, mi);
  for (let i = 0; i < 2; i++) { const p = parts(new Date(t)); t -= Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi) - Date.UTC(y, m - 1, d, h, mi); }
  return new Date(t);
}

/**
 * Pojave ponavljajućeg događaja u rasponu [from, to): isti sat po lokalnom vremenu, i preko promjene ljetnog vremena.
 * Mjesečno: isti dan u mjesecu (preskače mjesece koji ga nemaju). Najviše 400 pojava.
 */
export function occurrences(e: { startsAt: Date | string; endsAt: Date | string; repeat?: string; repeatUntil?: Date | string | null }, from: Date, to: Date): { startsAt: Date; endsAt: Date }[] {
  const s0 = new Date(e.startsAt), dur = +new Date(e.endsAt) - +s0;
  if (!e.repeat || e.repeat === 'NE') return s0 < to && +s0 + dur >= +from ? [{ startsAt: s0, endsAt: new Date(+s0 + dur) }] : [];
  const until = e.repeatUntil ? new Date(e.repeatUntil) : null;
  const p = parts(s0); const out: { startsAt: Date; endsAt: Date }[] = [];
  for (let i = 0; i < 2000 && out.length < 400; i++) {
    let s: Date;
    if (e.repeat === 'MJESECNO') { const mm = p.m - 1 + i; const y = p.y + Math.floor(mm / 12), m = (mm % 12) + 1; if (new Date(Date.UTC(y, m, 0)).getUTCDate() < p.d) continue; s = zoned(y, m, p.d, p.h, p.mi); }
    else s = zoned(p.y, p.m, p.d + i * (e.repeat === 'SEDMICNO' ? 7 : 1), p.h, p.mi);
    if (s >= to || (until && s > until)) break;
    if (e.repeat === 'RADNI_DANI' && ['Sat', 'Sun'].includes(parts(s).wd)) continue;
    if (+s + dur >= +from) out.push({ startsAt: s, endsAt: new Date(+s + dur) });
  }
  return out;
}

const toDate = (v: unknown, label: string) => {
  const d = new Date(String(v ?? ''));
  if (Number.isNaN(d.getTime())) throw new BadRequestException(`${label}: neispravan datum.`);
  return d;
};

/** Provjera i čišćenje unosa događaja. */
export function cleanEvent(b: any, partial = false): Partial<EventInput> {
  const out: Partial<EventInput> = {};
  if (!partial || b.title !== undefined) {
    const t = String(b.title ?? '').trim().slice(0, 200);
    if (t.length < 2) throw new BadRequestException('Upišite naziv.');
    out.title = t;
  }
  if (!partial || b.kind !== undefined) {
    const k = String(b.kind ?? 'DOGADJAJ') as EventKind;
    if (!(k in EVENT_KINDS)) throw new BadRequestException('Nepoznata vrsta.');
    out.kind = k;
  }
  for (const [k, max] of [['description', 4000], ['location', 200]] as const) if (!partial || b[k] !== undefined) out[k] = String(b[k] ?? '').trim().slice(0, max);
  if (!partial || b.link !== undefined) {
    const l = String(b.link ?? '').trim().slice(0, 500);
    if (l && !/^(\/[^\s]*|https:\/\/[^\s]+)$/.test(l)) throw new BadRequestException('Link mora početi s / ili https://');
    out.link = l;
  }
  if (!partial || b.visibility !== undefined) {
    const v = String(b.visibility ?? 'PRIVATNO');
    if (!VIS.includes(v as any)) throw new BadRequestException('Nepoznata vidljivost.');
    out.visibility = v as any;
  }
  if (!partial || b.sector !== undefined) out.sector = b.sector ? String(b.sector).slice(0, 80) : null;
  if (!partial || b.allDay !== undefined) out.allDay = !!b.allDay;
  if (!partial || b.repeat !== undefined) {
    const r = String(b.repeat ?? 'NE') as Repeat;
    if (!(r in REPEAT)) throw new BadRequestException('Nepoznato ponavljanje.');
    out.repeat = r;
  }
  if (!partial || b.repeatUntil !== undefined) out.repeatUntil = b.repeatUntil ? toDate(b.repeatUntil, 'Ponavlja se do') : null;
  if (!partial || b.startsAt !== undefined || b.endsAt !== undefined) {
    // Cjelodnevne događaje preglednik šalje od ponoći do kraja dana po lokalnom vremenu (server je u UTC-u).
    const s = toDate(b.startsAt, 'Početak');
    const e = b.endsAt ? toDate(b.endsAt, 'Kraj') : new Date(s.getTime() + 60 * 60 * 1000);
    if (e < s) throw new BadRequestException('Kraj ne može biti prije početka.');
    if (e.getTime() - s.getTime() > 366 * 864e5) throw new BadRequestException('Događaj može trajati najviše godinu dana.');
    out.startsAt = s; out.endsAt = e;
  }
  return out;
}

export function cleanParticipants(v: unknown, ownerId: string): Participant[] {
  if (!Array.isArray(v)) return [];
  const seen = new Set<string>();
  return v.slice(0, 50).map((p: any) => ({ userId: String(p?.userId ?? ''), canEdit: !!p?.canEdit }))
    .filter((p) => p.userId && p.userId !== ownerId && !seen.has(p.userId) && seen.add(p.userId));
}

export function inviteMail(e: { title: string; startsAt: Date; endsAt: Date; allDay: boolean; location: string; ownerName: string }, canEdit: boolean) {
  const fmt = (d: Date) => d.toLocaleString('bs-BA', { timeZone: 'Europe/Sarajevo', dateStyle: 'full', ...(e.allDay ? {} : { timeStyle: 'short' }) });
  return {
    subject: `Kalendar: ${e.title}`,
    text: [
      `${e.ownerName || 'Kolega'} vas je dodao/la u kalendar CMS-a:`,
      '',
      e.title,
      `Kada: ${fmt(e.startsAt)}${e.allDay ? '' : ` do ${e.endsAt.toLocaleTimeString('bs-BA', { timeZone: 'Europe/Sarajevo', timeStyle: 'short' })}`}`,
      ...(e.location ? [`Gdje: ${e.location}`] : []),
      canEdit ? 'Možete i uređivati ovaj događaj.' : '',
      '',
      `Pregled: ${site()}/admin/kalendar`,
      ...footer(),
    ].join('\n'),
  };
}

const icsText = (t: string) => t.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const fold = (line: string) => { const out: string[] = []; let l = line; while (Buffer.byteLength(l) > 74) { let n = 74; while (Buffer.byteLength(l.slice(0, n)) > 74) n--; out.push(l.slice(0, n)); l = ' ' + l.slice(n); } out.push(l); return out.join('\r\n'); };
const pad = (n: number) => String(n).padStart(2, '0');
const localStamp = (d: Date) => { const p = parts(d); return `${p.y}${pad(p.m)}${pad(p.d)}T${pad(p.h)}${pad(p.mi)}00`; };
const dateStamp = (d: Date) => { const p = parts(d); return `${p.y}${pad(p.m)}${pad(p.d)}`; };
const utcStamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
const RRULE: Record<string, string> = { DNEVNO: 'FREQ=DAILY', RADNI_DANI: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', SEDMICNO: 'FREQ=WEEKLY', MJESECNO: 'FREQ=MONTHLY' };

/** iCalendar (RFC 5545) za uvoz u Google, Outlook ili Apple kalendar. */
export function toIcs(list: any[], name = 'MTTO kalendar') {
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MTTO HNK//CMS kalendar//BS', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${icsText(name)}`, 'X-WR-TIMEZONE:Europe/Sarajevo'];
  for (const e of list) {
    const s = new Date(e.startsAt), en = new Date(e.endsAt);
    L.push('BEGIN:VEVENT', `UID:${e.id}@mtto.gov.ba`, `DTSTAMP:${utcStamp(new Date(e.updatedAt ?? Date.now()))}`);
    if (e.allDay) { L.push(`DTSTART;VALUE=DATE:${dateStamp(s)}`, `DTEND;VALUE=DATE:${dateStamp(new Date(+en + 60e3))}`); }
    else L.push(`DTSTART;TZID=Europe/Sarajevo:${localStamp(s)}`, `DTEND;TZID=Europe/Sarajevo:${localStamp(+en === +s ? new Date(+s + 30 * 60e3) : en)}`);
    if (e.repeat && e.repeat !== 'NE') L.push(`RRULE:${RRULE[e.repeat]}${e.repeatUntil ? `;UNTIL=${utcStamp(new Date(e.repeatUntil))}` : ''}`);
    L.push(`SUMMARY:${icsText(e.title)}`);
    if (e.description) L.push(`DESCRIPTION:${icsText(e.description)}`);
    if (e.location) L.push(`LOCATION:${icsText(e.location)}`);
    L.push(`CATEGORIES:${icsText(EVENT_KINDS[e.kind as EventKind] ?? e.kind)}`, 'END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.map(fold).join('\r\n') + '\r\n';
}

const COLS = `e."id",e."title",e."kind",e."description",e."location",e."startsAt",e."endsAt",e."allDay",e."visibility",e."ownerId",e."ownerName",e."sector",e."link",e."archived",e."repeat",e."repeatUntil",e."createdAt",e."updatedAt"`;

@Controller('admin/calendar')
@UseGuards(AuthGuard)
export class CalendarController {
  constructor(private db: Db, private audit: AuditService) {}

  /** Uloga korisnika na događaju: vlasnik, urednik (pozvan s pravom uređivanja), gost (pozvan) ili samo javni pregled. */
  private async access(eid: string, user: any) {
    const e = await this.db.one<any>(`SELECT ${COLS} FROM calendar_events e WHERE e."id"=$1`, [eid]);
    if (!e) throw new NotFoundException('Događaj nije pronađen.');
    const p = await this.db.one<{ canEdit: boolean }>(`SELECT "canEdit" FROM calendar_event_users WHERE "eventId"=$1 AND "userId"=$2`, [eid, user.sub]);
    const owner = e.ownerId === user.sub;
    if (!owner && !p && e.visibility !== 'JAVNO') throw new NotFoundException('Događaj nije pronađen.');
    const admin = user.role === 'ADMIN';
    return { e, owner, guest: !!p, canEdit: owner || !!p?.canEdit || (admin && e.visibility === 'JAVNO'), canDelete: owner || (admin && e.visibility === 'JAVNO') };
  }

  private async participants(eid: string) {
    return this.db.q(`SELECT p."userId",p."canEdit",u."name",u."email" FROM calendar_event_users p LEFT JOIN users u ON u."id"=p."userId" WHERE p."eventId"=$1 ORDER BY u."name"`, [eid]);
  }

  private async full(eid: string, user: any) {
    const a = await this.access(eid, user);
    return { ...a.e, participants: await this.participants(eid), my: { owner: a.owner, canEdit: a.canEdit, canDelete: a.canDelete, guest: a.guest } };
  }

  /** Spremanje pozvanih; novi pozvani dobijaju e-mail (ako notify nije isključen). */
  private async saveParticipants(e: any, list: Participant[], notify: boolean) {
    if (list.length) {
      const known = await this.db.q<{ id: string }>(`SELECT "id" FROM users WHERE "active" AND "id" = ANY($1)`, [list.map((p) => p.userId)]);
      const ok = new Set(known.map((k) => k.id));
      list = list.filter((p) => ok.has(p.userId));
    }
    const before = await this.db.q<{ userId: string }>(`SELECT "userId" FROM calendar_event_users WHERE "eventId"=$1`, [e.id]);
    const had = new Set(before.map((b) => b.userId));
    await this.db.q(`DELETE FROM calendar_event_users WHERE "eventId"=$1 AND NOT ("userId" = ANY($2))`, [e.id, list.map((p) => p.userId)]);
    for (const p of list) {
      await this.db.q(`INSERT INTO calendar_event_users ("eventId","userId","canEdit") VALUES ($1,$2,$3) ON CONFLICT ("eventId","userId") DO UPDATE SET "canEdit"=EXCLUDED."canEdit"`, [e.id, p.userId, p.canEdit]);
      if (notify && !had.has(p.userId)) {
        const ev = { ...e, startsAt: new Date(e.startsAt), endsAt: new Date(e.endsAt) };
        await notifyUser(this.db, p.userId, 'kalendar', { title: `${e.ownerName || 'Kolega'} vas je dodao/la: ${e.title}`, body: [ev.startsAt.toLocaleString('bs-BA', { timeZone: 'Europe/Sarajevo', dateStyle: 'medium', ...(e.allDay ? {} : { timeStyle: 'short' }) }), e.location].filter(Boolean).join(' · '), url: '/admin/kalendar', mail: inviteMail(ev, p.canEdit) });
      }
    }
  }

  @Get('people')
  @Can('kalendar', 'read')
  people() {
    return this.db.q(`SELECT "id","name","email","role" FROM users WHERE "active" ORDER BY "name"`);
  }

  /**
   * Stavke u rasponu [from, to). tab: svi | moji | dijeljeni (pozvan sam) | javni | arhiva.
   * system=1 dodaje zakazane objave, rokove javnih poziva i konsultacije (samo za pregled).
   */
  @Get('events')
  @Can('kalendar', 'read')
  async list(@Query() q: any, @Req() req: any) {
    const from = toDate(q.from, 'Od'); const to = toDate(q.to, 'Do');
    if (to <= from || to.getTime() - from.getTime() > MAX_RANGE_DAYS * 864e5) throw new BadRequestException('Neispravan raspon datuma.');
    const uid = req.user.sub;
    const tab = String(q.tab ?? 'svi');
    const conds = [`e."startsAt" < $2`, `(e."endsAt" >= $1 OR (e."repeat"<>'NE' AND (e."repeatUntil" IS NULL OR e."repeatUntil" >= $1)))`];
    const params: any[] = [from, to, uid];
    const mine = `(e."ownerId"=$3 OR EXISTS (SELECT 1 FROM calendar_event_users p WHERE p."eventId"=e."id" AND p."userId"=$3))`;
    if (tab === 'arhiva') conds.push(`e."archived"`, mine);
    else {
      conds.push(`NOT e."archived"`);
      if (tab === 'moji') conds.push(`e."ownerId"=$3`);
      else if (tab === 'dijeljeni') conds.push(`EXISTS (SELECT 1 FROM calendar_event_users p WHERE p."eventId"=e."id" AND p."userId"=$3)`);
      else if (tab === 'javni') conds.push(`e."visibility"='JAVNO'`);
      else conds.push(`(${mine} OR e."visibility"='JAVNO')`);
    }
    if (q.kind && q.kind in EVENT_KINDS) { params.push(q.kind); conds.push(`e."kind"=$${params.length}`); }
    if (q.q) { params.push(`%${String(q.q).slice(0, 100)}%`); conds.push(`(e."title" ILIKE $${params.length} OR e."description" ILIKE $${params.length} OR e."location" ILIKE $${params.length})`); }
    const base = await this.db.q(`SELECT ${COLS},
        (SELECT count(*)::int FROM calendar_event_users p WHERE p."eventId"=e."id") "participantCount",
        (SELECT p."canEdit" FROM calendar_event_users p WHERE p."eventId"=e."id" AND p."userId"=$3) "myCanEdit"
      FROM calendar_events e WHERE ${conds.join(' AND ')} ORDER BY e."startsAt" LIMIT 1000`, params) as any[];
    // ponavljajući događaji: svaka pojava kao zasebna stavka (id serije@početak), uređuje se cijela serija
    const events = base.flatMap((e) => e.repeat === 'NE' ? [e] : occurrences(e, from, to).map((o) => ({ ...e, id: `${e.id}@${o.startsAt.toISOString()}`, seriesId: e.id, startsAt: o.startsAt, endsAt: o.endsAt })));

    let system: any[] = [];
    if (q.system !== '0' && tab !== 'arhiva' && tab !== 'dijeljeni' && tab !== 'moji') {
      const role = req.user.role;
      const qq = q.q ? `%${String(q.q).slice(0, 100)}%` : null;
      const like = (col: string) => (qq ? ` AND ${col} ILIKE $3` : '');
      const p2 = qq ? [from, to, qq] : [from, to];
      if (can(role, 'objave', 'read')) {
        system.push(...(await this.db.q(`SELECT 'post:'||"id" "id","title",'OBJAVA' "kind","publishedAt" "startsAt","publishedAt" "endsAt",false "allDay",'/admin/objave/'||"id" "link",'Zakazana objava' "source"
          FROM posts WHERE "status"='ZAKAZANO' AND "publishedAt" >= $1 AND "publishedAt" < $2${like('"title"')}`, p2)));
        system.push(...(await this.db.q(`SELECT 'deadline:'||"id" "id","title",'ROK' "kind","deadline" "startsAt","deadline" "endsAt",false "allDay",'/admin/objave/'||"id" "link",'Rok iz objave' "source"
          FROM posts WHERE "deadline" IS NOT NULL AND "status" IN ('OBJAVLJENO','ZAKAZANO') AND "deadline" >= $1 AND "deadline" < $2${like('"title"')}`, p2)));
      }
      if (can(role, 'pozivi', 'read')) {
        system.push(...(await this.db.q(`SELECT 'call:'||"id" "id","title",'KONKURS' "kind","closesAt" "startsAt","closesAt" "endsAt",false "allDay",'/admin/pozivi/'||"id" "link",'Rok javnog poziva' "source"
          FROM calls WHERE "published" AND "closesAt" >= $1 AND "closesAt" < $2${like('"title"')}`, p2)));
      }
      if (can(role, 'objave', 'read') || can(role, 'eko', 'read')) {
        system.push(...(await this.db.q(`SELECT 'consult:'||"id" "id","title",'ROK' "kind","closesAt" "startsAt","closesAt" "endsAt",false "allDay",'/admin/konsultacije/'||"id" "link",'Kraj javnih konsultacija' "source"
          FROM consultations WHERE "closesAt" >= $1 AND "closesAt" < $2${like('"title"')}`, p2).catch(() => [])));
      }
      if (q.kind) system = system.filter((s) => s.kind === q.kind);
    }
    return { events, system, kinds: EVENT_KINDS };
  }

  /** Moji događaji (vlastiti, pozvan, za sve) od prije mjesec dana do godinu unaprijed, kao .ics. */
  @Get('feed.ics')
  @Can('kalendar', 'read')
  async feed(@Req() req: any, @Res() res: Response) {
    const rows = await this.db.q(`SELECT ${COLS} FROM calendar_events e WHERE NOT e."archived"
      AND (e."endsAt" >= now() - interval '31 days' OR (e."repeat"<>'NE' AND (e."repeatUntil" IS NULL OR e."repeatUntil" >= now())))
      AND e."startsAt" < now() + interval '366 days'
      AND (e."ownerId"=$1 OR e."visibility"='JAVNO' OR EXISTS (SELECT 1 FROM calendar_event_users p WHERE p."eventId"=e."id" AND p."userId"=$1)) ORDER BY e."startsAt"`, [req.user.sub]);
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="mtto-kalendar.ics"');
    res.send(toIcs(rows));
  }

  @Get('events/:id.ics')
  @Can('kalendar', 'read')
  async ics(@Param('id') eid: string, @Req() req: any, @Res() res: Response) {
    const { e } = await this.access(eid, req.user);
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="dogadjaj.ics"`);
    res.send(toIcs([e], e.title));
  }

  @Get('events/:id')
  @Can('kalendar', 'read')
  one(@Param('id') eid: string, @Req() req: any) {
    return this.full(eid, req.user);
  }

  @Post('events')
  @Can('kalendar', 'write')
  async create(@Body() b: any, @Req() req: any) {
    const d = cleanEvent(b) as EventInput;
    const e = await this.db.insert('calendar_events', { id: id(), ...d, ownerId: req.user.sub, ownerName: req.user.name ?? '' });
    await this.saveParticipants(e, cleanParticipants(b.participants, req.user.sub), b.notify !== false);
    await this.audit.log(req, { action: `Dodao/la u kalendar: ${EVENT_KINDS[d.kind]}`, entity: 'kalendar', entityId: e.id, target: d.title });
    return this.full(e.id, req.user);
  }

  @Patch('events/:id')
  @Can('kalendar', 'write')
  async update(@Param('id') eid: string, @Body() b: any, @Req() req: any) {
    const a = await this.access(eid, req.user);
    if (!a.canEdit) throw new ForbiddenException('Ovaj događaj možete samo pregledati.');
    const d = cleanEvent({ allDay: a.e.allDay, startsAt: a.e.startsAt, endsAt: a.e.endsAt, ...b }, true);
    // vidljivost i pozvane mijenja samo vlasnik (ili administrator za javne)
    if (!a.owner && !(req.user.role === 'ADMIN' && a.e.visibility === 'JAVNO')) { delete d.visibility; delete b.participants; }
    const after = await this.db.update('calendar_events', eid, d, true);
    if (b.participants !== undefined) await this.saveParticipants(after, cleanParticipants(b.participants, a.e.ownerId), b.notify !== false);
    await this.audit.log(req, { action: 'Uredio/la stavku kalendara', entity: 'kalendar', entityId: eid, target: after.title });
    return this.full(eid, req.user);
  }

  @Post('events/:id/archive')
  @Can('kalendar', 'write')
  async archive(@Param('id') eid: string, @Body() b: any, @Req() req: any) {
    const a = await this.access(eid, req.user);
    if (!a.canEdit) throw new ForbiddenException('Ovaj događaj možete samo pregledati.');
    await this.db.update('calendar_events', eid, { archived: b?.archived !== false }, true);
    await this.audit.log(req, { action: b?.archived === false ? 'Vratio/la stavku kalendara iz arhive' : 'Arhivirao/la stavku kalendara', entity: 'kalendar', entityId: eid, target: a.e.title });
    return this.full(eid, req.user);
  }

  /** Kopija događaja (npr. sedmični sastanak): isti podaci i pozvani, novi termin. */
  @Post('events/:id/duplicate')
  @Can('kalendar', 'write')
  async duplicate(@Param('id') eid: string, @Body() b: any, @Req() req: any) {
    const { e } = await this.access(eid, req.user);
    const shift = b?.startsAt ? toDate(b.startsAt, 'Početak').getTime() - new Date(e.startsAt).getTime() : 7 * 864e5;
    const copy = await this.db.insert('calendar_events', {
      id: id(), title: e.title, kind: e.kind, description: e.description, location: e.location, allDay: e.allDay, visibility: e.visibility, sector: e.sector, link: e.link,
      startsAt: new Date(new Date(e.startsAt).getTime() + shift), endsAt: new Date(new Date(e.endsAt).getTime() + shift), ownerId: req.user.sub, ownerName: req.user.name ?? '',
    });
    const parts = (await this.participants(eid)).map((p: any) => ({ userId: p.userId, canEdit: p.canEdit }));
    if (e.ownerId !== req.user.sub) parts.push({ userId: e.ownerId, canEdit: true });
    await this.saveParticipants(copy, cleanParticipants(parts, req.user.sub), b?.notify !== false);
    await this.audit.log(req, { action: 'Kopirao/la stavku kalendara', entity: 'kalendar', entityId: copy.id, target: copy.title });
    return this.full(copy.id, req.user);
  }

  /** Pozvani korisnik se sam uklanja s događaja. */
  @Post('events/:id/leave')
  @Can('kalendar', 'read')
  async leave(@Param('id') eid: string, @Req() req: any) {
    const a = await this.access(eid, req.user);
    if (a.owner) throw new BadRequestException('Vlasnik ne može napustiti svoj događaj; može ga obrisati ili arhivirati.');
    await this.db.q(`DELETE FROM calendar_event_users WHERE "eventId"=$1 AND "userId"=$2`, [eid, req.user.sub]);
    await this.audit.log(req, { action: 'Napustio/la stavku kalendara', entity: 'kalendar', entityId: eid, target: a.e.title });
    return { ok: true };
  }

  @Delete('events/:id')
  @Can('kalendar', 'write')
  async remove(@Param('id') eid: string, @Req() req: any) {
    const a = await this.access(eid, req.user);
    if (!a.canDelete) throw new ForbiddenException('Briše samo vlasnik događaja.');
    await this.db.q(`DELETE FROM calendar_events WHERE "id"=$1`, [eid]);
    await this.audit.log(req, { action: 'Obrisao/la stavku kalendara', entity: 'kalendar', entityId: eid, target: a.e.title, before: a.e });
    return { ok: true };
  }
}
