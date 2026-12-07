/**
 * F3-05: sigurnosni incidenti i prijave propusta (ADR 0041, runbook docs/runbook/incidenti.md).
 *
 * - Javna prijava propusta (/sigurnost, security.txt): ALTCHA, ograničenje zahtjeva, kontakt nije obavezan.
 *   Prijava odmah obavještava sve aktivne administratore institucije (CMS, e-mail, push).
 * - Evidencija je pod modulom „zastita“ (samo administrator): prijave izvana i interni incidenti, vremenska linija,
 *   procjena težine i povrede ličnih podataka.
 * - Povreda ličnih podataka (čl. 35 i 36 Zakona o zaštiti ličnih podataka BiH, „Sl. glasnik BiH“ 12/25):
 *   Agenciji najkasnije 72 sata od saznanja, osim ako povreda vjerovatno ne ugrožava prava osoba (razlog se upisuje).
 *   Svaka povreda se evidentira (činjenice, posljedice, mjere). Podsjetnik ide administratorima 24 sata prije isteka roka.
 * - BiH nema operativni CERT za institucije FBiH; kome se incident još prijavljuje: provjeriti s Ministarstvom.
 */
import { BadRequestException, Body, Controller, Get, Injectable, NotFoundException, OnModuleInit, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Db, id, withTenant } from './db';
import { AuthGuard } from './auth';
import { Can } from './rbac';
import { AuditService } from './audit';
import { THROTTLE_PUBLIC_FORM, verifyAltcha } from './security';
import { footer, queueMail } from './mail';
import { notifyUser } from './notify';
import { logJson } from './observability';
import { maskEmail } from './subscriptions';

export const CATEGORIES = {
  RANJIVOST: 'Prijavljen sigurnosni propust',
  NEOVLASTEN_PRISTUP: 'Neovlašten pristup ili preuzet nalog',
  CURENJE_PODATAKA: 'Otkrivanje ili gubitak podataka',
  DOSTUPNOST: 'Nedostupnost (DDoS, kvar, preopterećenje)',
  IZMJENA_SADRZAJA: 'Neovlaštena izmjena sadržaja portala',
  ZLONAMJERNI_KOD: 'Zlonamjerni kod ili ranjiva zavisnost',
  KLJUCEVI: 'Procurio ključ, lozinka ili token',
  OSTALO: 'Ostalo',
} as const;
export const SEVERITY = {
  KRITICNO: 'Kritično: podaci građana izloženi ili sistem preuzet',
  VISOKO: 'Visoko: iskoristiv propust ili dio sistema nedostupan',
  SREDNJE: 'Srednje: propust uz posebne uslove',
  NISKO: 'Nisko: bez stvarnog rizika ili samo informativno',
} as const;
export const STATUS = { NOVO: 'Novo', ANALIZA: 'U analizi', OBUZDANO: 'Obuzdano', RIJESENO: 'Riješeno', ZATVORENO: 'Zatvoreno', ODBACENO: 'Odbačeno' } as const;
const CLOSED = ['ZATVORENO', 'ODBACENO'];
export const AGENCY_HOURS = 72;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const site = () => (process.env.PUBLIC_URL || 'https://mtto-platform.onrender.com').replace(/\/$/, '');
const pick = <T extends Record<string, string>>(m: T, v: unknown, fallback: keyof T | null): keyof T | null => (typeof v === 'string' && v in m ? (v as keyof T) : fallback);

type Ev = { at: string; by: string; text: string };
type Row = {
  id: string; number: string; source: string; title: string; description: string; category: string; severity: string | null; status: string;
  affectedUrl: string; reporterName: string | null; reporterEmail: string | null; assigneeId: string | null; detectedAt: string | Date;
  personalData: boolean; affectedSubjects: number | null; affectedRecords: number | null; consequences: string; measures: string;
  agencyNotifiedAt: string | Date | null; agencyNotRequired: string | null; subjectsNotifiedAt: string | Date | null; agencyReminderAt: string | Date | null;
  lessons: string; timeline: Ev[]; closedAt: string | Date | null; createdAt: string | Date; updatedAt: string | Date;
};

/** Rok za obavještenje Agencije; null kad nije povreda ličnih podataka ili je pitanje riješeno. */
export function agencyDeadline(r: Pick<Row, 'personalData' | 'detectedAt' | 'agencyNotifiedAt' | 'agencyNotRequired'>, now = new Date()) {
  if (!r.personalData || r.agencyNotifiedAt || r.agencyNotRequired) return null;
  const due = new Date(new Date(r.detectedAt).getTime() + AGENCY_HOURS * 3600_000);
  return { due: due.toISOString(), hoursLeft: Math.round((due.getTime() - now.getTime()) / 360_000) / 10, overdue: due < now };
}

/** Provjera javne prijave propusta. */
export function cleanReport(b: any) {
  const description = String(b?.description ?? '').trim().slice(0, 8000);
  if (description.length < 30) throw new BadRequestException('Opišite propust (najmanje 30 znakova): gdje je, kako se ponavlja i šta se njime može postići.');
  const email = String(b?.email ?? '').trim().toLowerCase().slice(0, 200);
  if (email && !EMAIL_RE.test(email)) throw new BadRequestException('E-mail adresa nije ispravna.');
  const url = String(b?.url ?? '').trim().slice(0, 500);
  if (url && !/^https?:\/\/\S+$/.test(url) && !/^\/\S*$/.test(url)) throw new BadRequestException('Adresa stranice nije ispravna.');
  const name = String(b?.name ?? '').trim().slice(0, 120);
  const title = String(b?.title ?? '').trim().slice(0, 160) || description.split('\n')[0].slice(0, 120);
  if ((name || email) && b?.consent !== true && b?.consent !== 'true') throw new BadRequestException('Za slanje imena ili e-maila potrebna je saglasnost za obradu podataka.');
  return { title, description, affectedUrl: url, reporterName: name || null, reporterEmail: email || null };
}

/** Nacrt obavještenja Agenciji za zaštitu ličnih podataka sa sadržajem iz čl. 35 st. 3. Popunjava se iz evidencije; nedostajuće stoji u [zagradama]. */
export function agencyNotice(r: Row, institution: string, dpo: string) {
  const d = (v: string | Date | null) => (v ? new Date(v).toLocaleString('bs-BA', { timeZone: 'Europe/Sarajevo', dateStyle: 'long', timeStyle: 'short' }) : '[datum]');
  const n = (v: number | null, what: string) => (v == null ? `[približan broj ${what}]` : `oko ${v}`);
  return [
    'Agencija za zaštitu ličnih podataka u Bosni i Hercegovini',
    `Predmet: Izvještaj o povredi ličnih podataka (čl. 35 Zakona o zaštiti ličnih podataka), evidencija ${r.number}`,
    '',
    `Kontrolor podataka: ${institution}`,
    `Saznanje o povredi: ${d(r.detectedAt)}`,
    '',
    'a) Priroda povrede',
    r.description.trim() || '[opis: šta se dogodilo, koji sistem, koje vrste podataka]',
    `Kategorija: ${CATEGORIES[r.category as keyof typeof CATEGORIES] ?? r.category}. Pogođene osobe: ${n(r.affectedSubjects, 'osoba')}. Pogođeni zapisi: ${n(r.affectedRecords, 'zapisa')}.`,
    '',
    'b) Kontakt za dodatne informacije',
    dpo || '[službenik za zaštitu ličnih podataka: ime i kontakt (provjeriti s Ministarstvom, P0-11)]',
    '',
    'c) Vjerovatne posljedice',
    r.consequences.trim() || '[posljedice za osobe čiji su podaci pogođeni]',
    '',
    'd) Poduzete i predložene mjere',
    r.measures.trim() || '[mjere za rješavanje povrede i ublažavanje štetnih posljedica]',
    '',
    ...(agencyDeadline(r)?.overdue ? ['Razlog kašnjenja (čl. 35 st. 1):', '[obavezno navesti razlog zbog kojeg izvještaj nije dostavljen u roku od 72 sata]', ''] : []),
    'Informacije koje još nisu poznate dostavit ćemo naknadno, bez nepotrebnog odgađanja (čl. 35 st. 4).',
  ].join('\n');
}

async function nextNumber(db: Db): Promise<string> {
  const y = new Date().getFullYear();
  const n = await db.count(`SELECT count(*) n FROM security_incidents WHERE "number" LIKE $1`, [`INC-${y}-%`]);
  return `INC-${y}-${String(n + 1).padStart(3, '0')}`;
}

/** Upis s brojem; kod istovremenog upisa (isti broj) pokušava ponovo. */
async function insertIncident(db: Db, data: Record<string, any>) {
  for (let i = 0; i < 5; i++) {
    try { return await db.insert<Row>('security_incidents', { id: id(), number: await nextNumber(db), ...data }); }
    catch (e: any) { if (e?.code !== '23505') throw e; }
  }
  throw new Error('Broj incidenta nije dodijeljen.');
}

async function notifyAdmins(db: Db, title: string, body: string, url: string, ref: string) {
  const admins = await db.q<{ id: string }>(`SELECT "id" FROM users WHERE "active" AND "role"='ADMIN'`);
  for (const a of admins) await notifyUser(db, a.id, 'sigurnost', { title, body, url, ref: `${ref}:${a.id}` }).catch((e) => logJson('error', 'Obavještenje o incidentu nije poslano', { error: e?.message }));
  return admins.length;
}

@Controller('security-reports')
export class PublicSecurityReportsController {
  constructor(private db: Db) {}

  @Post()
  @Throttle(THROTTLE_PUBLIC_FORM)
  async report(@Body() b: any) {
    if (b?.website) return { ok: true }; // zamka za botove
    if (!(await verifyAltcha(b?.altcha))) throw new BadRequestException('Provjera da niste robot nije uspjela. Osvježite stranicu i pokušajte ponovo.');
    const d = cleanReport(b);
    const r = await insertIncident(this.db, {
      ...d, source: 'PRIJAVA', category: 'RANJIVOST', status: 'NOVO',
      timeline: JSON.stringify([{ at: new Date().toISOString(), by: 'Portal', text: 'Prijava propusta primljena preko obrasca /sigurnost.' }]),
    });
    const n = await notifyAdmins(this.db, `Nova prijava sigurnosnog propusta ${r.number}`, d.title, `/admin/incidenti/${r.id}`, `incident:${r.id}`);
    if (!n) logJson('error', 'Prijava propusta nema primaoca: nijedan aktivan administrator', { number: r.number });
    if (d.reporterEmail) await queueMail(this.db, {
      to: d.reporterEmail, ref: `incident-potvrda:${r.id}`, subject: `Primljena prijava sigurnosnog propusta ${r.number}`,
      text: ['Poštovani,', '', `zahvaljujemo na prijavi. Zavedena je pod brojem ${r.number} i proslijeđena administratorima platforme.`,
        'Molimo da detalje propusta ne objavljujete dok ga ne otklonimo. Javit ćemo vam se kad prijavu pregledamo.', '',
        `Pravila prijave: ${site()}/sigurnost`, footer()].join('\n'),
    });
    return { ok: true, number: r.number };
  }
}

const EDITABLE = ['title', 'description', 'category', 'severity', 'status', 'affectedUrl', 'assigneeId', 'detectedAt', 'personalData', 'affectedSubjects', 'affectedRecords',
  'consequences', 'measures', 'agencyNotifiedAt', 'agencyNotRequired', 'subjectsNotifiedAt', 'lessons'] as const;

export function cleanPatch(b: any, before: Pick<Row, 'status'> | null) {
  const out: Record<string, any> = {};
  const txt = (v: any, max: number) => String(v ?? '').trim().slice(0, max);
  const date = (v: any) => { if (v === null || v === '') return null; const t = new Date(v); if (Number.isNaN(t.getTime())) throw new BadRequestException('Datum nije ispravan.'); if (t.getTime() > Date.now() + 5 * 60_000) throw new BadRequestException('Datum ne može biti u budućnosti.'); return t.toISOString(); };
  const int = (v: any) => { if (v === null || v === '') return null; const x = Number(v); if (!Number.isInteger(x) || x < 0) throw new BadRequestException('Broj mora biti cijeli i pozitivan.'); return x; };
  for (const k of EDITABLE) {
    if (!(k in (b ?? {}))) continue;
    const v = b[k];
    if (k === 'title') { out.title = txt(v, 200); if (out.title.length < 5) throw new BadRequestException('Naslov je obavezan.'); }
    else if (k === 'description' || k === 'consequences' || k === 'measures' || k === 'lessons') out[k] = txt(v, 8000);
    else if (k === 'category') out.category = pick(CATEGORIES, v, null) ?? (() => { throw new BadRequestException('Nepoznata kategorija.'); })();
    else if (k === 'severity') out.severity = v === null || v === '' ? null : pick(SEVERITY, v, null) ?? (() => { throw new BadRequestException('Nepoznata težina.'); })();
    else if (k === 'status') out.status = pick(STATUS, v, null) ?? (() => { throw new BadRequestException('Nepoznat status.'); })();
    else if (k === 'affectedUrl') out.affectedUrl = txt(v, 500);
    else if (k === 'assigneeId') out.assigneeId = v ? txt(v, 64) : null;
    else if (k === 'personalData') out.personalData = v === true || v === 'true';
    else if (k === 'affectedSubjects' || k === 'affectedRecords') out[k] = int(v);
    else if (k === 'agencyNotRequired') out.agencyNotRequired = v ? txt(v, 2000) || null : null;
    else out[k] = date(v);
  }
  if ('detectedAt' in out && !out.detectedAt) throw new BadRequestException('Vrijeme saznanja je obavezno.');
  if (out.status && before && out.status !== before.status) out.closedAt = CLOSED.includes(out.status) ? new Date().toISOString() : null;
  return out;
}

const LABELS: Record<string, string> = { status: 'Status', severity: 'Težina', category: 'Kategorija', personalData: 'Povreda ličnih podataka', agencyNotifiedAt: 'Agencija obaviještena', agencyNotRequired: 'Agencija se ne obavještava', subjectsNotifiedAt: 'Osobe obaviještene', assigneeId: 'Zadužen' };

@Controller('admin/incidents')
@UseGuards(AuthGuard)
export class IncidentsAdminController {
  constructor(private db: Db, private audit: AuditService) {}

  @Get()
  @Can('zastita', 'read')
  async list(@Query('status') status?: string) {
    const rows = await this.db.q<Row>(`SELECT * FROM security_incidents ${status === 'otvoreni' ? `WHERE "status" NOT IN ('ZATVORENO','ODBACENO')` : ''} ORDER BY "createdAt" DESC LIMIT 500`);
    const items = rows.map(({ timeline: _t, reporterEmail, ...r }) => ({ ...r, reporterEmail: reporterEmail ? maskEmail(reporterEmail) : null, deadline: agencyDeadline(r as Row) }));
    const open = items.filter((r) => !CLOSED.includes(r.status));
    return {
      items,
      stats: { open: open.length, fresh: open.filter((r) => r.status === 'NOVO').length, critical: open.filter((r) => r.severity === 'KRITICNO' || r.severity === 'VISOKO').length, agencyDue: items.filter((r) => r.deadline).length },
      labels: { categories: CATEGORIES, severity: SEVERITY, status: STATUS },
    };
  }

  @Get(':id')
  @Can('zastita', 'read')
  async one(@Param('id') iid: string, @Req() req: any) {
    const r = await this.get(iid);
    const t = await this.db.one<{ name: string }>(`SELECT "name" FROM tenants WHERE "id"=current_setting('app.tenant', true)`);
    const admins = await this.db.q(`SELECT "id","name" FROM users WHERE "active" AND "role"='ADMIN' ORDER BY "name"`);
    if (r.reporterEmail) await this.audit.log(req, { action: 'Otvorio/la prijavu propusta s kontaktom prijavioca', entity: 'incident', entityId: r.id, target: r.number });
    return {
      ...r, deadline: agencyDeadline(r), admins,
      notice: r.personalData ? agencyNotice(r, t?.name ?? 'Ministarstvo trgovine, turizma i zaštite okoliša HNK', process.env.DPO_CONTACT ?? '') : null,
      labels: { categories: CATEGORIES, severity: SEVERITY, status: STATUS },
    };
  }

  /** Interni incident (npr. iz Sentryja, UptimeRobota, dnevnika ili dojave zaposlenog). */
  @Post()
  @Can('zastita', 'write')
  async create(@Body() b: any, @Req() req: any) {
    const p = cleanPatch({ category: 'OSTALO', ...b }, null);
    if (!p.title) throw new BadRequestException('Naslov je obavezan.');
    const r = await insertIncident(this.db, {
      ...p, source: 'INTERNO', status: p.status ?? 'NOVO',
      timeline: JSON.stringify([{ at: new Date().toISOString(), by: req.user.name, text: 'Incident upisan u evidenciju.' }]),
    });
    await this.audit.log(req, { action: 'Upisao/la sigurnosni incident', entity: 'incident', entityId: r.id, target: `${r.number} ${r.title}`.slice(0, 200) });
    if (r.severity === 'KRITICNO' || r.severity === 'VISOKO' || r.personalData) await notifyAdmins(this.db, `Sigurnosni incident ${r.number}: ${SEVERITY[r.severity as keyof typeof SEVERITY]?.split(':')[0] ?? 'povreda podataka'}`, r.title, `/admin/incidenti/${r.id}`, `incident:${r.id}`);
    return r;
  }

  @Patch(':id')
  @Can('zastita', 'write')
  async patch(@Param('id') iid: string, @Body() b: any, @Req() req: any) {
    const before = await this.get(iid);
    const p = cleanPatch(b, before);
    if (!Object.keys(p).length) return before;
    const events: Ev[] = [...(before.timeline ?? [])];
    const now = new Date().toISOString();
    for (const [k, label] of Object.entries(LABELS)) {
      if (!(k in p) || String(p[k] ?? '') === String((before as any)[k] ?? '')) continue;
      const show = (v: any) => k === 'status' ? STATUS[v as keyof typeof STATUS] : k === 'severity' ? (v ? SEVERITY[v as keyof typeof SEVERITY].split(':')[0] : 'nije procijenjena') : k === 'category' ? CATEGORIES[v as keyof typeof CATEGORIES]
        : k === 'personalData' ? (v ? 'da' : 'ne') : k === 'assigneeId' ? (v ? 'promijenjen' : 'niko') : v ? (/At$/.test(k) ? new Date(v).toLocaleString('bs-BA', { timeZone: 'Europe/Sarajevo' }) : 'upisano') : 'obrisano';
      events.push({ at: now, by: req.user.name, text: `${label}: ${show(p[k])}` });
    }
    const after = await this.db.update<Row>('security_incidents', iid, { ...p, timeline: JSON.stringify(events.slice(-300)) }, true);
    const { timeline: _a, reporterEmail: _ra, ...a } = after!;
    const { timeline: _b, reporterEmail: _rb, ...bf } = before;
    await this.audit.log(req, { action: 'Izmijenio/la sigurnosni incident', entity: 'incident', entityId: iid, target: before.number, before: bf, after: a });
    if (!before.personalData && after!.personalData) await notifyAdmins(this.db, `${before.number}: povreda ličnih podataka, rok ${AGENCY_HOURS} h`, `Agencija se obavještava do ${new Date(agencyDeadline(after!)?.due ?? Date.now()).toLocaleString('bs-BA', { timeZone: 'Europe/Sarajevo' })}.`, `/admin/incidenti/${iid}`, `incident-povreda:${iid}`);
    return this.one(iid, req);
  }

  /** Bilješka u vremenskoj liniji (šta je urađeno, ko je obaviješten, šta je utvrđeno). */
  @Post(':id/notes')
  @Can('zastita', 'write')
  async note(@Param('id') iid: string, @Body() b: any, @Req() req: any) {
    const text = String(b?.text ?? '').trim().slice(0, 4000);
    if (text.length < 3) throw new BadRequestException('Bilješka je prazna.');
    const r = await this.get(iid);
    const events = [...(r.timeline ?? []), { at: new Date().toISOString(), by: req.user.name, text }].slice(-300);
    await this.db.update('security_incidents', iid, { timeline: JSON.stringify(events) }, true);
    await this.audit.log(req, { action: 'Dodao/la bilješku u sigurnosni incident', entity: 'incident', entityId: iid, target: r.number });
    return { timeline: events };
  }

  private async get(iid: string) {
    const r = await this.db.one<Row>(`SELECT * FROM security_incidents WHERE "id"=$1`, [iid]);
    if (!r) throw new NotFoundException('Incident nije pronađen.');
    return r;
  }
}

/** Podsjetnik administratorima kad do roka za Agenciju ostane 24 sata ili manje (jednom po incidentu). */
@Injectable()
export class IncidentScheduler implements OnModuleInit {
  constructor(private db: Db) {}
  onModuleInit() {
    if (process.env.NODE_ENV === 'test') return;
    setInterval(() => this.run().catch((e) => logJson('error', 'Podsjetnik za incidente nije poslan', { error: e?.message })), 15 * 60_000).unref();
  }
  async run() {
    let sent = 0;
    await this.db.system(() => this.db.withLock(727090, async () => {
      const due = await this.db.q<Row & { tenantId: string }>(`SELECT * FROM security_incidents WHERE "personalData" AND "agencyNotifiedAt" IS NULL AND "agencyNotRequired" IS NULL
        AND "agencyReminderAt" IS NULL AND "detectedAt" < now() - interval '${AGENCY_HOURS - 24} hours'`);
      for (const r of due) {
        await withTenant(r.tenantId, async () => {
          const dl = agencyDeadline(r);
          await notifyAdmins(this.db, `${r.number}: ${dl?.overdue ? 'rok za Agenciju je istekao' : `rok za Agenciju ističe za ${Math.max(0, Math.floor(dl?.hoursLeft ?? 0))} h`}`,
            'Povreda ličnih podataka: pošaljite izvještaj Agenciji ili upišite razlog zbog kojeg obavještenje nije potrebno.', `/admin/incidenti/${r.id}`, `incident-72h:${r.id}`);
          await this.db.q(`UPDATE security_incidents SET "agencyReminderAt"=now() WHERE "id"=$1`, [r.id]);
          sent++;
        });
      }
    }));
    return sent;
  }
}
