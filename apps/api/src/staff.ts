/**
 * Postavke korisnika, evidencija zaposlenih, radne grupe i interne obavijesti (ADR 0032).
 * - Zaposleni su odvojeni od naloga u CMS-u; veza je e-mail (zaposleni s nalogom vidi svoje obavijesti u CMS-u).
 * - Rukovodilac sektora (users.headOf) upravlja zaposlenima svojih sektora, kreira radne grupe i šalje obavijesti.
 * - Koordinator radne grupe uređuje svoju grupu i šalje joj obavijesti.
 * - Obavijest ide e-mailom svima s adresom; uz nju se može dodati stavka u kalendar i interni dokument samo za primaoce.
 */
import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, NotFoundException, Param, Patch, Post, Put, Query, Req, Res, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { Db, id } from './db';
import { AuthGuard, clearSessionCookie } from './auth';
import { Can } from './rbac';
import { AuditService } from './audit';
import { FileStore } from './storage';
import { sniffImage } from './risk';
import { footer, queueMail } from './mail';
import { parseCsv } from './registry-core';
import { notifyUser } from './notify';
import { isXlsx, readXlsx } from './xlsx';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_IMPORT = 2000;
const site = () => (process.env.PUBLIC_URL || 'https://mtto-platform.onrender.com').replace(/\/$/, '');
const s = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max);

type U = { sub: string; name: string; email: string; role: string; sectors?: string[]; headOf?: string[] };
export const isAdmin = (u: U) => u.role === 'ADMIN';
export const heads = (u: U) => (isAdmin(u) ? null : u.headOf ?? []);
export const canManageSector = (u: U, key: string | null) => isAdmin(u) || (!!key && (u.headOf ?? []).includes(key));
export const isManager = (u: U) => isAdmin(u) || (u.headOf ?? []).length > 0;

export type EmployeeIn = { firstName: string; lastName: string; email: string; phone: string; jobTitle: string; sector: string | null; office: string; active: boolean };

export function cleanEmployee(b: any, sectorKeys: string[]): EmployeeIn {
  let firstName = s(b.firstName, 80); let lastName = s(b.lastName, 80);
  if (!firstName && !lastName && b.name) { const parts = s(b.name, 160).split(/\s+/); lastName = parts.length > 1 ? parts.pop()! : ''; firstName = parts.join(' '); }
  if (firstName.length < 2) throw new BadRequestException('Upišite ime.');
  const email = s(b.email, 200).toLowerCase();
  if (email && !EMAIL_RE.test(email)) throw new BadRequestException(`Neispravan e-mail: ${email}`);
  let sector: string | null = s(b.sector, 80) || null;
  if (sector) {
    const hit = sectorKeys.find((k) => k.toLowerCase() === sector!.toLowerCase());
    if (!hit) throw new BadRequestException(`Nepoznat sektor: ${sector}`);
    sector = hit;
  }
  const active = b.active === undefined || b.active === '' ? true : !['0', 'false', 'ne', 'neaktivan', 'no'].includes(String(b.active).toLowerCase());
  return { firstName, lastName, email, phone: s(b.phone, 40), jobTitle: s(b.jobTitle, 120), sector, office: s(b.office, 120), active };
}

const norm = (h: string) => h.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z]/g, '');
const HEADERS: Record<string, keyof EmployeeIn | 'name'> = {
  ime: 'firstName', firstname: 'firstName', prezime: 'lastName', lastname: 'lastName', imeiprezime: 'name', name: 'name', zaposleni: 'name',
  email: 'email', mail: 'email', emailadresa: 'email', telefon: 'phone', tel: 'phone', phone: 'phone',
  funkcija: 'jobTitle', radnomjesto: 'jobTitle', pozicija: 'jobTitle', jobtitle: 'jobTitle',
  sektor: 'sector', sector: 'sector', organizacionajedinica: 'sector', kancelarija: 'office', ured: 'office', office: 'office', aktivan: 'active', status: 'active',
};
export function mapStaffHeader(header: string[]) {
  return header.map((h) => HEADERS[norm(h)] ?? null);
}

/** Red tabele → podaci zaposlenog; sektor se prepoznaje po ključu ili nazivu. */
export function rowToEmployee(row: string[], map: (string | null)[], sectors: { key: string; name: string }[]) {
  const o: any = {};
  map.forEach((k, i) => { if (k && row[i] != null && String(row[i]).trim()) o[k] = row[i]; });
  if (o.sector) { const t = String(o.sector).trim().toLowerCase(); o.sector = sectors.find((x) => x.key.toLowerCase() === t || x.name.toLowerCase() === t)?.key ?? o.sector; }
  return cleanEmployee(o, sectors.map((x) => x.key));
}

export function noticeMail(n: { title: string; body: string; authorName: string }, withAccount: boolean) {
  return {
    subject: `Obavijest: ${n.title}`,
    text: [`${n.authorName} vam šalje internu obavijest Ministarstva:`, '', n.title, '', n.body, '', ...(withAccount ? [`U CMS-u: ${site()}/admin/postavke?tab=obavijesti`] : []), ...footer()].join('\n'),
  };
}

/** Akcenti CMS-a (D · Brend akcent) i prevod starih vrijednosti. */
export const CMS_ACCENTS: Record<string, string> = { navy: 'navy', indigo: 'indigo', cijan: 'cijan', eko: 'eko', zlatna: 'zlatna', tamnoplava: 'navy', plava: 'cijan', zelena: 'eko', ljubicasta: 'indigo' };
/** Izgled CMS-a po korisniku: gustina tabela, početna stranica, zadani prikaz kalendara. */
export const START_PAGES = ['/admin', '/admin/kalendar', '/admin/objave', '/admin/dokumenti', '/admin/predmeti', '/admin/registri', '/admin/postavke?tab=obavijesti'];
export function cleanUi(b: any) {
  return {
    density: b?.density === 'compact' ? 'compact' : 'normal',
    startPage: START_PAGES.includes(b?.startPage) ? b.startPage : '/admin',
    calendarView: ['mjesec', 'sedmica', 'dan', 'lista'].includes(b?.calendarView) ? b.calendarView : 'mjesec',
    theme: ['svijetla', 'tamna', 'sistem'].includes(b?.theme) ? b.theme : 'svijetla',
    // bez izbora vrijedi boja institucije (tenants.theme.cmsAccent), pa indigo (Figma „CMS — redizajn“); stare vrijednosti se prevode
    ...(CMS_ACCENTS[b?.accent] ? { accent: CMS_ACCENTS[b.accent] } : {}),
  };
}

const EMP_COLS = `e."id",e."firstName",e."lastName",e."email",e."phone",e."jobTitle",e."sector",e."office",e."active",e."source",e."createdAt",e."updatedAt",
  (SELECT u."id" FROM users u WHERE e."email"<>'' AND lower(u."email")=lower(e."email") LIMIT 1) "userId"`;

@Controller('admin/me')
@UseGuards(AuthGuard)
@Can('kontrolna', 'read')
export class MeController {
  constructor(private db: Db, private audit: AuditService, private files: FileStore) {}

  /** Zadnje prijave na nalog (iz dnevnika; IP je skraćen) za pregled sumnjivih prijava. */
  @Get('sessions')
  async sessions(@Req() req: any) {
    return this.db.q(`SELECT "action","ip","createdAt" FROM audit_log WHERE "userId"=$1 AND ("action" LIKE 'Prijava u CMS%' OR "action" LIKE 'Nalog zaključan%' OR "action" LIKE 'Odjava sa svih%') ORDER BY "createdAt" DESC LIMIT 15`, [req.user.sub]);
  }

  /** Odjava sa svih uređaja (i ovog): sve postojeće sesije prestaju važiti. */
  @Post('logout-all')
  async logoutAll(@Req() req: any, @Res({ passthrough: true }) res: Response) {
    await this.db.q(`UPDATE users SET "sessionVersion"="sessionVersion"+1 WHERE "id"=$1`, [req.user.sub]);
    await this.audit.log(req, { action: 'Odjava sa svih uređaja', entity: 'korisnik', entityId: req.user.sub, target: req.user.email });
    clearSessionCookie(res);
    return { ok: true };
  }

  @Get()
  async me(@Req() req: any) {
    const u = await this.db.one<any>(`SELECT "id","name","email","role","phone","jobTitle","avatarId","headOf","sectors","prefs","ui","mfaEnabled","lastLoginAt","createdAt" FROM users WHERE "id"=$1`, [req.user.sub]);
    const employee = await this.db.one(`SELECT ${EMP_COLS} FROM employees e WHERE lower(e."email")=lower($1)`, [u.email]);
    const groups = employee ? await this.db.q(`SELECT g."id",g."name",m."coordinator" FROM work_group_members m JOIN work_groups g ON g."id"=m."groupId" WHERE m."employeeId"=$1 AND NOT g."archived" ORDER BY g."name"`, [(employee as any).id]) : [];
    const { prefs: _p, ...rest } = u;
    return { ...rest, employee, groups };
  }

  @Patch()
  async update(@Body() b: any, @Req() req: any) {
    const d: Record<string, any> = {};
    if (b.name !== undefined) { d.name = s(b.name, 120); if (d.name.length < 3) throw new BadRequestException('Unesite ime i prezime.'); }
    if (b.phone !== undefined) d.phone = s(b.phone, 40);
    if (b.jobTitle !== undefined) d.jobTitle = s(b.jobTitle, 120);
    if (b.ui !== undefined) d.ui = JSON.stringify(cleanUi(b.ui));
    if (!Object.keys(d).length) return this.me(req);
    await this.db.update('users', req.user.sub, d);
    await this.audit.log(req, { action: 'Uredio/la svoje podatke', entity: 'korisnik', entityId: req.user.sub, target: req.user.email });
    return this.me(req);
  }

  @Post('avatar')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 2 * 1024 * 1024 } }))
  async avatar(@UploadedFile() file: Express.Multer.File, @Req() req: any) {
    if (!file) throw new BadRequestException('Fotografija nije priložena (najviše 2 MB).');
    const mime = sniffImage(file.buffer);
    if (!mime) throw new BadRequestException('Dozvoljeni formati: JPG, PNG, WEBP.');
    const stored = await this.files.put('mediji', file.buffer, mime);
    const m = await this.db.insert('media', { id: id(), fileName: 'profil', mimeType: mime, size: file.size, ...stored, alt: req.user.name }, `"id"`);
    await this.db.update('users', req.user.sub, { avatarId: m.id });
    await this.audit.log(req, { action: 'Promijenio/la fotografiju profila', entity: 'korisnik', entityId: req.user.sub, target: req.user.email });
    return this.me(req);
  }

  @Delete('avatar')
  async removeAvatar(@Req() req: any) {
    await this.db.update('users', req.user.sub, { avatarId: null });
    return this.me(req);
  }
}

@Controller('admin/staff')
@UseGuards(AuthGuard)
// detaljna prava (administrator, rukovodilac sektora, koordinator) provjeravaju se u metodama
@Can('zaposleni', 'read')
export class StaffController {
  constructor(private db: Db, private audit: AuditService) {}

  private sectors() { return this.db.q<{ key: string; name: string }>(`SELECT "key","name" FROM sectors WHERE "active" ORDER BY "sort","name"`); }
  private need(req: any) { if (!isManager(req.user)) throw new ForbiddenException('Evidenciju zaposlenih vode administrator i rukovodioci sektora.'); }
  private async get(eid: string) {
    const e = await this.db.one<any>(`SELECT ${EMP_COLS} FROM employees e WHERE e."id"=$1`, [eid]);
    if (!e) throw new NotFoundException('Zaposleni nije pronađen.');
    return e;
  }

  /** Lista za administratora i rukovodioce (svi zaposleni, radi radnih grupa); uređuju samo svoje sektore. */
  @Get()
  async list(@Query() q: any, @Req() req: any) {
    this.need(req);
    const w: string[] = []; const p: any[] = [];
    if (q.sector) { p.push(q.sector === '-' ? null : q.sector); w.push(q.sector === '-' ? `e."sector" IS NULL` : `e."sector"=$${p.length}`); if (q.sector === '-') p.pop(); }
    if (q.q) { p.push(`%${s(q.q, 100)}%`); w.push(`(e."firstName" ILIKE $${p.length} OR e."lastName" ILIKE $${p.length} OR e."email" ILIKE $${p.length} OR e."jobTitle" ILIKE $${p.length})`); }
    if (q.active !== 'all') w.push(`e."active"`);
    const rows = await this.db.q(`SELECT ${EMP_COLS} FROM employees e ${w.length ? `WHERE ${w.join(' AND ')}` : ''} ORDER BY e."lastName",e."firstName" LIMIT 3000`, p);
    return { employees: rows, sectors: await this.sectors(), manage: heads(req.user) };
  }

  @Post()
  async create(@Body() b: any, @Req() req: any) {
    this.need(req);
    const d = cleanEmployee(b, (await this.sectors()).map((x) => x.key));
    if (!canManageSector(req.user, d.sector)) throw new ForbiddenException('Zaposlene dodajete samo u svoje sektore.');
    if (d.email && (await this.db.one(`SELECT 1 FROM employees WHERE lower("email")=$1`, [d.email]))) throw new BadRequestException('Zaposleni s tim e-mailom već postoji.');
    const e = await this.db.insert('employees', { id: id(), ...d });
    await this.audit.log(req, { action: 'Dodao/la zaposlenog', entity: 'zaposleni', entityId: e.id, target: `${d.firstName} ${d.lastName}` });
    return this.get(e.id);
  }

  @Patch(':id')
  async update(@Param('id') eid: string, @Body() b: any, @Req() req: any) {
    this.need(req);
    const before = await this.get(eid);
    if (!canManageSector(req.user, before.sector)) throw new ForbiddenException('Mijenjate samo zaposlene svojih sektora.');
    const d = cleanEmployee({ ...before, ...b }, (await this.sectors()).map((x) => x.key));
    if (!canManageSector(req.user, d.sector)) throw new ForbiddenException('Zaposlenog premještate samo u svoje sektore.');
    if (d.email && d.email !== before.email && (await this.db.one(`SELECT 1 FROM employees WHERE lower("email")=$1 AND "id"<>$2`, [d.email, eid]))) throw new BadRequestException('Zaposleni s tim e-mailom već postoji.');
    await this.db.update('employees', eid, d, true);
    await this.audit.log(req, { action: 'Uredio/la zaposlenog', entity: 'zaposleni', entityId: eid, target: `${d.firstName} ${d.lastName}`, before, after: d });
    return this.get(eid);
  }

  @Delete(':id')
  async remove(@Param('id') eid: string, @Req() req: any) {
    this.need(req);
    const e = await this.get(eid);
    if (!canManageSector(req.user, e.sector)) throw new ForbiddenException('Brišete samo zaposlene svojih sektora.');
    await this.db.q(`DELETE FROM employees WHERE "id"=$1`, [eid]);
    await this.audit.log(req, { action: 'Obrisao/la zaposlenog iz evidencije', entity: 'zaposleni', entityId: eid, target: `${e.firstName} ${e.lastName}` });
    return { ok: true };
  }

  @Get('template.csv')
  template(@Res() res: Response) {
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="zaposleni-predlozak.csv"');
    res.send('﻿Ime;Prezime;E-mail;Telefon;Funkcija;Sektor;Kancelarija\n');
  }

  /**
   * Uvoz iz CSV-a ili Excela (.xlsx, prvi list). Bez commit=1 vraća pregled; s commit=1 upisuje.
   * Postojeći zaposleni (isti e-mail) se ažuriraju. Rukovodilac uvozi samo u svoje sektore.
   */
  @Post('import')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024 } }))
  async import(@UploadedFile() file: Express.Multer.File, @Body() b: any, @Req() req: any) {
    this.need(req);
    if (!file?.buffer?.length) throw new BadRequestException('Odaberite CSV ili Excel datoteku.');
    let rows: string[][];
    try { rows = isXlsx(file.buffer) ? readXlsx(file.buffer) : parseCsv(file.buffer.toString('utf8')); } catch (e: any) { throw new BadRequestException(e.message || 'Datoteka se ne može pročitati.'); }
    if (!isXlsx(file.buffer) && file.buffer.toString('utf8').includes('�')) throw new BadRequestException('CSV nije u UTF-8 kodiranju. U Excelu sačuvajte kao „CSV UTF-8“ ili pošaljite .xlsx.');
    if (rows.length < 2) throw new BadRequestException('Datoteka nema redova s podacima (prvi red su nazivi kolona).');
    if (rows.length - 1 > MAX_IMPORT) throw new BadRequestException(`Najviše ${MAX_IMPORT} redova po uvozu.`);
    const map = mapStaffHeader(rows[0]);
    if (!map.includes('firstName') && !map.includes('name')) throw new BadRequestException('Nedostaje kolona „Ime“ (ili „Ime i prezime“). Preuzmite predložak.');
    const sectors = await this.sectors();
    const existing = new Map((await this.db.q<{ id: string; email: string; sector: string | null }>(`SELECT "id","email","sector" FROM employees WHERE "email"<>''`)).map((e) => [e.email.toLowerCase(), e]));
    const seen = new Set<string>();
    const report = rows.slice(1).map((r, i) => {
      try {
        const d = rowToEmployee(r, map, sectors);
        if (d.email) { if (seen.has(d.email)) throw new Error('E-mail se ponavlja u datoteci.'); seen.add(d.email); }
        const old = d.email ? existing.get(d.email) : undefined;
        if (!canManageSector(req.user, d.sector) || (old && !canManageSector(req.user, old.sector))) throw new Error('Sektor nije u vašoj nadležnosti.');
        return { row: i + 2, ok: true, action: old ? 'izmjena' : 'novi', data: d, id: old?.id };
      } catch (e: any) { return { row: i + 2, ok: false, error: e.response?.message ?? e.message }; }
    });
    const ok = report.filter((r) => r.ok);
    if (b?.commit === '1' || b?.commit === true) {
      await this.db.tx(async (t) => {
        for (const r of ok as any[]) {
          if (r.id) await t.query(`UPDATE employees SET "firstName"=$2,"lastName"=$3,"phone"=$4,"jobTitle"=$5,"sector"=$6,"office"=$7,"active"=$8,"updatedAt"=now() WHERE "id"=$1`, [r.id, r.data.firstName, r.data.lastName, r.data.phone, r.data.jobTitle, r.data.sector, r.data.office, r.data.active]);
          else await t.query(`INSERT INTO employees ("id","firstName","lastName","email","phone","jobTitle","sector","office","active","source") VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'UVOZ')`, [id(), r.data.firstName, r.data.lastName, r.data.email, r.data.phone, r.data.jobTitle, r.data.sector, r.data.office, r.data.active]);
        }
      });
      await this.audit.log(req, { action: `Uvezao/la zaposlene (${ok.length})`, entity: 'zaposleni', target: file.originalname });
    }
    return { total: report.length, ok: ok.length, created: ok.filter((r: any) => r.action === 'novi').length, updated: ok.filter((r: any) => r.action === 'izmjena').length, errors: report.filter((r) => !r.ok), preview: ok.slice(0, 8).map((r: any) => ({ row: r.row, action: r.action, ...r.data })), committed: b?.commit === '1' || b?.commit === true };
  }

  /** Rukovodioci sektora: lista i dodjela (samo administrator). */
  @Get('heads')
  @Can('korisnici', 'read')
  headsList() {
    return this.db.q(`SELECT "id","name","email","role","headOf" FROM users WHERE "active" ORDER BY "name"`);
  }

  @Put('heads/:userId')
  @Can('korisnici', 'write')
  async setHeads(@Param('userId') uid: string, @Body() b: any, @Req() req: any) {
    const keys = (await this.sectors()).map((x) => x.key);
    const list = (Array.isArray(b?.sectors) ? b.sectors : []).map(String).filter((k: string) => keys.includes(k));
    const u = await this.db.one<any>(`UPDATE users SET "headOf"=$2 WHERE "id"=$1 RETURNING "id","name","email","headOf"`, [uid, list]);
    if (!u) throw new NotFoundException();
    await this.audit.log(req, { action: list.length ? `Postavio/la rukovodioca sektora (${list.join(', ')})` : 'Uklonio/la rukovodioca sektora', entity: 'korisnik', entityId: uid, target: u.email });
    return u;
  }
}

/** Zaposleni koji odgovara prijavljenom korisniku (po e-mailu). */
async function myEmployee(db: Db, user: U) {
  return db.one<{ id: string; sector: string | null }>(`SELECT "id","sector" FROM employees WHERE lower("email")=lower($1) AND "active"`, [user.email]);
}

@Controller('admin/groups')
@UseGuards(AuthGuard)
// detaljna prava (administrator, rukovodilac sektora, koordinator) provjeravaju se u metodama
@Can('zaposleni', 'read')
export class GroupsController {
  constructor(private db: Db, private audit: AuditService) {}

  private async access(gid: string, user: U) {
    const g = await this.db.one<any>(`SELECT * FROM work_groups WHERE "id"=$1`, [gid]);
    if (!g) throw new NotFoundException('Radna grupa nije pronađena.');
    const me = await myEmployee(this.db, user);
    const m = me ? await this.db.one<{ coordinator: boolean }>(`SELECT "coordinator" FROM work_group_members WHERE "groupId"=$1 AND "employeeId"=$2`, [gid, me.id]) : null;
    const manage = isAdmin(user) || g.ownerId === user.sub || canManageSector(user, g.sector) || !!m?.coordinator;
    if (!manage && !m && !isManager(user)) throw new NotFoundException('Radna grupa nije pronađena.');
    return { g, manage, member: !!m };
  }
  private async full(gid: string, user: U) {
    const { g, manage, member } = await this.access(gid, user);
    const members = await this.db.q(`SELECT m."employeeId",m."coordinator",e."firstName",e."lastName",e."email",e."jobTitle",e."sector",e."active" FROM work_group_members m JOIN employees e ON e."id"=m."employeeId" WHERE m."groupId"=$1 ORDER BY m."coordinator" DESC,e."lastName"`, [gid]);
    return { ...g, members, my: { manage, member } };
  }

  @Get()
  async list(@Req() req: any) {
    const u: U = req.user;
    const me = await myEmployee(this.db, u);
    const cond = isManager(u) ? 'TRUE' : `EXISTS (SELECT 1 FROM work_group_members m WHERE m."groupId"=g."id" AND m."employeeId"=$1)`;
    return this.db.q(`SELECT g.*, (SELECT count(*)::int FROM work_group_members m WHERE m."groupId"=g."id") "memberCount"
      FROM work_groups g WHERE ${cond} ORDER BY g."archived", g."name"`, isManager(u) ? [] : [me?.id ?? '-']);
  }

  @Get(':id')
  one(@Param('id') gid: string, @Req() req: any) { return this.full(gid, req.user); }

  @Post()
  async create(@Body() b: any, @Req() req: any) {
    const u: U = req.user;
    if (!isManager(u)) throw new ForbiddenException('Radne grupe kreiraju administrator i rukovodioci sektora.');
    const name = s(b.name, 160); if (name.length < 3) throw new BadRequestException('Upišite naziv grupe.');
    const sector = s(b.sector, 80) || (isAdmin(u) ? null : (u.headOf ?? [])[0] ?? null);
    if (sector && !canManageSector(u, sector)) throw new ForbiddenException('Grupu vežete samo za svoj sektor.');
    const g = await this.db.insert('work_groups', { id: id(), name, description: s(b.description, 2000), sector, ownerId: u.sub, ownerName: u.name });
    await this.audit.log(req, { action: 'Kreirao/la radnu grupu', entity: 'grupa', entityId: g.id, target: name });
    if (Array.isArray(b.members)) await this.setMembers(g.id, b.members);
    return this.full(g.id, u);
  }

  private async setMembers(gid: string, list: any[]) {
    const clean = list.slice(0, 500).map((m) => ({ employeeId: String(m?.employeeId ?? ''), coordinator: !!m?.coordinator })).filter((m) => m.employeeId);
    await this.db.q(`DELETE FROM work_group_members WHERE "groupId"=$1 AND NOT ("employeeId" = ANY($2))`, [gid, clean.map((m) => m.employeeId)]);
    for (const m of clean) await this.db.q(`INSERT INTO work_group_members ("groupId","employeeId","coordinator") SELECT $1,$2,$3 WHERE EXISTS (SELECT 1 FROM employees WHERE "id"=$2) ON CONFLICT ("groupId","employeeId") DO UPDATE SET "coordinator"=EXCLUDED."coordinator"`, [gid, m.employeeId, m.coordinator]);
  }

  @Patch(':id')
  async update(@Param('id') gid: string, @Body() b: any, @Req() req: any) {
    const a = await this.access(gid, req.user);
    if (!a.manage) throw new ForbiddenException('Grupu uređuju kreator, rukovodilac sektora i koordinatori.');
    const d: Record<string, any> = {};
    if (b.name !== undefined) { d.name = s(b.name, 160); if (d.name.length < 3) throw new BadRequestException('Upišite naziv grupe.'); }
    if (b.description !== undefined) d.description = s(b.description, 2000);
    if (b.archived !== undefined) d.archived = !!b.archived;
    if (b.sector !== undefined) { const sec = s(b.sector, 80) || null; if (sec && !canManageSector(req.user, sec)) throw new ForbiddenException('Grupu vežete samo za svoj sektor.'); d.sector = sec; }
    if (Object.keys(d).length) await this.db.update('work_groups', gid, d, true);
    if (Array.isArray(b.members)) await this.setMembers(gid, b.members);
    await this.audit.log(req, { action: 'Uredio/la radnu grupu', entity: 'grupa', entityId: gid, target: d.name ?? a.g.name });
    return this.full(gid, req.user);
  }

  @Delete(':id')
  async remove(@Param('id') gid: string, @Req() req: any) {
    const a = await this.access(gid, req.user);
    if (!(isAdmin(req.user) || a.g.ownerId === req.user.sub)) throw new ForbiddenException('Grupu briše kreator ili administrator.');
    await this.db.q(`DELETE FROM work_groups WHERE "id"=$1`, [gid]);
    await this.audit.log(req, { action: 'Obrisao/la radnu grupu', entity: 'grupa', entityId: gid, target: a.g.name });
    return { ok: true };
  }
}

@Controller('admin/notices')
@UseGuards(AuthGuard)
// detaljna prava (administrator, rukovodilac sektora, koordinator) provjeravaju se u metodama
@Can('zaposleni', 'read')
export class NoticesController {
  constructor(private db: Db, private audit: AuditService) {}

  /** Moje obavijesti (primljene) i poslane. */
  @Get()
  async list(@Req() req: any) {
    const me = await myEmployee(this.db, req.user);
    const inbox = me ? await this.db.q(`SELECT n."id",n."title",n."body",n."authorName",n."sectors",n."groups",n."documentId",n."eventId",n."createdAt",r."readAt",
        (SELECT d."title" FROM documents d WHERE d."id"=n."documentId") "documentTitle"
      FROM notice_recipients r JOIN notices n ON n."id"=r."noticeId" WHERE r."employeeId"=$1 ORDER BY n."createdAt" DESC LIMIT 200`, [me.id]) : [];
    const sent = await this.db.q(`SELECT n."id",n."title",n."body",n."sectors",n."groups",n."documentId",n."eventId",n."createdAt",
        (SELECT count(*)::int FROM notice_recipients r WHERE r."noticeId"=n."id") "recipients",
        (SELECT count(*)::int FROM notice_recipients r WHERE r."noticeId"=n."id" AND r."readAt" IS NOT NULL) "read"
      FROM notices n WHERE n."authorId"=$1 ORDER BY n."createdAt" DESC LIMIT 200`, [req.user.sub]);
    return { inbox, sent, unread: inbox.filter((n: any) => !n.readAt).length, hasEmployee: !!me };
  }

  @Post(':id/read')
  async read(@Param('id') nid: string, @Req() req: any) {
    const me = await myEmployee(this.db, req.user);
    if (me) await this.db.q(`UPDATE notice_recipients SET "readAt"=COALESCE("readAt",now()) WHERE "noticeId"=$1 AND "employeeId"=$2`, [nid, me.id]);
    return { ok: true };
  }

  /** Kome korisnik smije slati: administrator svima; rukovodilac svojim sektorima i grupama; koordinator svojim grupama. */
  @Get('audience')
  async audience(@Req() req: any) {
    const u: U = req.user;
    const me = await myEmployee(this.db, u);
    const sectors = await this.db.q<{ key: string; name: string }>(`SELECT "key","name" FROM sectors WHERE "active" ORDER BY "sort","name"`);
    const groups = await this.db.q<any>(`SELECT g."id",g."name",g."sector",g."ownerId",
        EXISTS (SELECT 1 FROM work_group_members m WHERE m."groupId"=g."id" AND m."employeeId"=$1 AND m."coordinator") "coord",
        (SELECT count(*)::int FROM work_group_members m WHERE m."groupId"=g."id") "memberCount"
      FROM work_groups g WHERE NOT g."archived" ORDER BY g."name"`, [me?.id ?? '-']);
    return {
      sectors: sectors.filter((x) => canManageSector(u, x.key)),
      groups: groups.filter((g) => isAdmin(u) || g.ownerId === u.sub || canManageSector(u, g.sector) || g.coord).map(({ ownerId: _o, coord: _c, ...g }) => g),
    };
  }

  @Post()
  async send(@Body() b: any, @Req() req: any) {
    const u: U = req.user;
    const title = s(b.title, 200); const body = s(b.body, 8000);
    if (title.length < 3) throw new BadRequestException('Upišite naslov obavijesti.');
    const allowed = await this.audience(req);
    const sectors: string[] = (Array.isArray(b.sectors) ? b.sectors : []).map(String);
    const groups: string[] = (Array.isArray(b.groups) ? b.groups : []).map(String);
    if (sectors.some((k) => !allowed.sectors.some((x) => x.key === k)) || groups.some((g) => !allowed.groups.some((x: any) => x.id === g))) throw new ForbiddenException('Obavijest šaljete samo svojim sektorima i grupama.');
    const rec = await this.db.q<{ id: string; email: string; name: string; userId: string | null; mailOff: boolean }>(`
      SELECT DISTINCT e."id",e."email",e."firstName"||' '||e."lastName" "name",u."id" "userId", false "mailOff"
      FROM employees e LEFT JOIN users u ON e."email"<>'' AND lower(u."email")=lower(e."email") AND u."active"
      WHERE e."active" AND (e."sector" = ANY($1) OR EXISTS (SELECT 1 FROM work_group_members m WHERE m."employeeId"=e."id" AND m."groupId" = ANY($2)))`, [sectors, groups]);
    if (!rec.length) throw new BadRequestException('Odabrani sektori i grupe nemaju aktivnih zaposlenih.');
    let documentId: string | null = null;
    if (b.documentId) {
      const d = await this.db.one<any>(`SELECT "id","accessLevel" FROM documents WHERE "id"=$1`, [String(b.documentId)]);
      if (!d) throw new BadRequestException('Dokument nije pronađen.');
      // dokument postaje interni i vidljiv samo primaocima (uz administratora i onoga ko ga je učitao)
      await this.db.q(`UPDATE documents SET "accessLevel"='INTERNO',"audienceSectors"=$2,"audienceGroups"=$3,"updatedAt"=now() WHERE "id"=$1`, [d.id, sectors, groups]);
      documentId = d.id;
    }
    let eventId: string | null = null;
    if (b.event?.startsAt) {
      const { cleanEvent } = await import('./calendar');
      const ev = cleanEvent({ title, description: body, kind: b.event.kind ?? 'SASTANAK', visibility: 'PRIVATNO', ...b.event });
      const e = await this.db.insert('calendar_events', { id: id(), ...ev, ownerId: u.sub, ownerName: u.name });
      for (const r of rec) if (r.userId && r.userId !== u.sub) await this.db.q(`INSERT INTO calendar_event_users ("eventId","userId","canEdit") VALUES ($1,$2,false) ON CONFLICT DO NOTHING`, [e.id, r.userId]);
      eventId = e.id;
    }
    const n = await this.db.insert('notices', { id: id(), title, body, authorId: u.sub, authorName: u.name, sectors, groups, documentId, eventId });
    let emailed = 0;
    for (const r of rec) {
      // zaposleni s nalogom: zvono u CMS-u + e-mail/push po postavkama; bez naloga: samo e-mail
      const mail = r.userId
        ? (r.userId !== u.sub && (await notifyUser(this.db, r.userId, 'obavijesti', { title: `Obavijest: ${title}`, body: `${u.name}: ${body.slice(0, 300)}`, url: '/admin/postavke?tab=obavijesti', mail: noticeMail({ title, body, authorName: u.name }, true) })).email)
        : !!r.email && (await queueMail(this.db, { to: r.email, ref: `obavijest:${n.id}`, ...noticeMail({ title, body, authorName: u.name }, false) }));
      if (mail) emailed++;
      await this.db.q(`INSERT INTO notice_recipients ("noticeId","employeeId","emailed","readAt") VALUES ($1,$2,$3,$4)`, [n.id, r.id, mail, r.userId === u.sub ? new Date() : null]);
    }
    await this.audit.log(req, { action: `Poslao/la internu obavijest (${rec.length} primalaca)`, entity: 'obavijest', entityId: n.id, target: title });
    return { id: n.id, recipients: rec.length, emailed, documentId, eventId };
  }
}
