/**
 * F4-07: javne konsultacije s izvještajem o primjedbama.
 * Tok: Ministarstvo objavi nacrt s rokom → građani i organizacije šalju primjedbe (ALTCHA, privola) →
 * nakon roka referent uz svaku primjedbu upiše status i odgovor → objavi izvještaj; podnosioci s e-mailom dobiju link.
 * Do objave izvještaja na portalu se vidi samo broj primjedbi. E-mail se nikad ne objavljuje.
 */
import { BadRequestException, Body, Controller, Delete, Get, NotFoundException, Param, Patch, Post, Req, Res, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { Db, id } from './db';
import { AuthGuard } from './auth';
import { Can } from './rbac';
import { AuditService } from './audit';
import { THROTTLE_PUBLIC_FORM, verifyAltcha } from './security';
import { slugify } from './util';
import { footer, queueMail } from './mail';
import { Feature } from './catalog';

export const KINDS = { PROPIS: 'Nacrt propisa', PLAN: 'Plan ili strategija', DOZVOLA: 'Zahtjev za okolišnu dozvolu', OSTALO: 'Ostalo' } as const;
export const COMMENT_STATUS = { PRIMLJENA: 'Primljena', PRIHVACENA: 'Prihvaćena', DJELIMICNO: 'Djelimično prihvaćena', ODBIJENA: 'Nije prihvaćena', NIJE_PREDMET: 'Nije predmet konsultacija' } as const;
const NEEDS_RESPONSE = ['DJELIMICNO', 'ODBIJENA', 'NIJE_PREDMET'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const URL_OK = /^(\/[^\s]*|https:\/\/[^\s]+)$/;
const site = () => (process.env.PUBLIC_URL || 'https://mtto-platform.onrender.com').replace(/\/$/, '');

export type Phase = 'NAJAVLJENA' | 'OTVORENA' | 'ZATVORENA' | 'IZVJESTAJ';
export function phaseOf(c: { opensAt: string | Date; closesAt: string | Date; reportPublishedAt: string | Date | null }, now = new Date()): Phase {
  if (c.reportPublishedAt) return 'IZVJESTAJ';
  if (new Date(c.opensAt) > now) return 'NAJAVLJENA';
  if (new Date(c.closesAt) > now) return 'OTVORENA';
  return 'ZATVORENA';
}

export function cleanComment(b: any) {
  const name = String(b?.name ?? '').trim().slice(0, 120);
  if (name.length < 2) throw new BadRequestException('Upišite ime i prezime ili naziv organizacije.');
  const organization = String(b?.organization ?? '').trim().slice(0, 160);
  const email = String(b?.email ?? '').trim().toLowerCase().slice(0, 200);
  if (email && !EMAIL_RE.test(email)) throw new BadRequestException('E-mail adresa nije ispravna.');
  const text = String(b?.text ?? '').trim().slice(0, 6000);
  if (text.length < 10) throw new BadRequestException('Primjedba je prekratka.');
  const section = String(b?.section ?? '').trim().slice(0, 160);
  if (b?.consent !== true && b?.consent !== 'true' && b?.consent !== 'on') throw new BadRequestException('Za slanje primjedbe potrebna je saglasnost za obradu podataka.');
  return { name, organization, email: email || null, text, section, publishName: b?.publishName === true || b?.publishName === 'true' || b?.publishName === 'on' };
}

/** Javni oblik primjedbe u izvještaju: ime samo uz dozvolu, e-mail nikad. */
export const publicComment = (c: any) => ({
  id: c.id, author: c.publishName ? [c.name, c.organization].filter(Boolean).join(', ') : c.organization ? `Organizacija: ${c.organization}` : 'Građanin/ka (ime nije objavljeno)',
  section: c.section, text: c.text, status: c.status, statusLabel: COMMENT_STATUS[c.status as keyof typeof COMMENT_STATUS], response: c.response, createdAt: c.createdAt,
});

const csvCell = (v: unknown) => { const s = String(v ?? ''); return /[",\n;]/.test(s) || /^[=+\-@]/.test(s) ? `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"` : s; };

@Feature('objave')
@Controller('consultations')
export class PublicConsultationsController {
  constructor(private db: Db) {}

  @Get()
  async list() {
    const rows = await this.db.q<any>(`SELECT c."slug",c."title",c."kind",c."summary",c."sector",c."opensAt",c."closesAt",c."reportPublishedAt",c."isDemo",
      (SELECT count(*)::int FROM consultation_comments m WHERE m."consultationId"=c."id" AND NOT m."hidden") "commentCount"
      FROM consultations c WHERE c."published" ORDER BY c."closesAt" DESC`);
    return rows.map((r) => ({ ...r, phase: phaseOf(r), kindLabel: KINDS[r.kind as keyof typeof KINDS] }));
  }

  @Get(':slug')
  async one(@Param('slug') slug: string) {
    const c = await this.load(slug);
    const phase = phaseOf(c);
    const comments = await this.db.q<any>(`SELECT * FROM consultation_comments WHERE "consultationId"=$1 AND NOT "hidden" ORDER BY "createdAt"`, [c.id]);
    const permit = c.permitId ? await this.db.one(`SELECT "id","registerNumber","operator","facility","municipality" FROM permits WHERE "id"=$1`, [c.permitId]) : null;
    const { id: _i, tenantId: _t, published: _p, permitId: _pid, ...pub } = c;
    const stats = Object.fromEntries(Object.keys(COMMENT_STATUS).map((k) => [k, comments.filter((m) => m.status === k).length]));
    return { ...pub, phase, kindLabel: KINDS[c.kind as keyof typeof KINDS], permit, commentCount: comments.length, stats: phase === 'IZVJESTAJ' ? stats : null, comments: phase === 'IZVJESTAJ' ? comments.map(publicComment) : [] };
  }

  @Post(':slug/comments')
  @Throttle(THROTTLE_PUBLIC_FORM)
  async comment(@Param('slug') slug: string, @Body() b: any) {
    if (b?.website) return { ok: true }; // zamka za botove
    if (!(await verifyAltcha(b?.altcha))) throw new BadRequestException('Provjera da niste robot nije uspjela. Osvježite stranicu i pokušajte ponovo.');
    const c = await this.load(slug);
    if (phaseOf(c) !== 'OTVORENA') throw new BadRequestException('Rok za primjedbe nije otvoren.');
    const d = cleanComment(b);
    await this.db.insert('consultation_comments', { id: id(), consultationId: c.id, ...d }, `"id"`);
    if (d.email) await queueMail(this.db, {
      to: d.email, ref: `konsultacije:${c.id}`, subject: `Primljena primjedba: ${c.title}`.slice(0, 200),
      text: ['Poštovani,', '', `primili smo vašu primjedbu na „${c.title}“. Nakon isteka roka Ministarstvo objavljuje izvještaj s odgovorom na svaku primjedbu; link ćemo vam poslati na ovu adresu.`, '', `Konsultacije: ${site()}/javne-konsultacije/${c.slug}`, footer()].join('\n'),
    });
    return { ok: true };
  }

  @Get(':slug/report.csv')
  async csv(@Param('slug') slug: string, @Res() res: Response) {
    const c = await this.load(slug);
    if (phaseOf(c) !== 'IZVJESTAJ') throw new NotFoundException('Izvještaj još nije objavljen.');
    const rows = (await this.db.q<any>(`SELECT * FROM consultation_comments WHERE "consultationId"=$1 AND NOT "hidden" ORDER BY "createdAt"`, [c.id])).map(publicComment);
    const out = [['Redni broj', 'Podnosilac', 'Dio dokumenta', 'Primjedba', 'Status', 'Odgovor Ministarstva'], ...rows.map((r, i) => [i + 1, r.author, r.section, r.text, r.statusLabel, r.response])].map((r) => r.map(csvCell).join(';')).join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="izvjestaj-${c.slug}.csv"`);
    res.send('﻿' + out);
  }

  private async load(slug: string) {
    const c = await this.db.one<any>(`SELECT * FROM consultations WHERE "slug"=$1 AND "published"`, [slug]);
    if (!c) throw new NotFoundException('Konsultacije nisu pronađene.');
    return c;
  }
}

@Controller('admin/consultations')
@UseGuards(AuthGuard)
export class ConsultationsAdminController {
  constructor(private db: Db, private audit: AuditService) {}

  @Get()
  @Can('objave', 'read')
  async list() {
    const rows = await this.db.q<any>(`SELECT c."id",c."slug",c."title",c."kind",c."sector",c."opensAt",c."closesAt",c."published",c."reportPublishedAt",c."isDemo",c."updatedAt",
      (SELECT count(*)::int FROM consultation_comments m WHERE m."consultationId"=c."id") "commentCount",
      (SELECT count(*)::int FROM consultation_comments m WHERE m."consultationId"=c."id" AND m."status"='PRIMLJENA' AND NOT m."hidden") "openCount"
      FROM consultations c ORDER BY c."closesAt" DESC`);
    return rows.map((r) => ({ ...r, phase: phaseOf(r) }));
  }

  @Get(':id')
  @Can('objave', 'read')
  async one(@Param('id') cid: string) {
    const c = await this.get(cid);
    const comments = await this.db.q(`SELECT * FROM consultation_comments WHERE "consultationId"=$1 ORDER BY "createdAt"`, [cid]);
    return { ...c, phase: phaseOf(c), comments };
  }

  @Post()
  @Can('objave', 'write')
  async create(@Body() b: any, @Req() req: any) {
    const title = String(b?.title ?? '').trim().slice(0, 250);
    if (title.length < 5) throw new BadRequestException('Naslov je obavezan.');
    let slug = slugify(title).slice(0, 80);
    if (await this.db.one(`SELECT 1 FROM consultations WHERE "slug"=$1`, [slug])) slug = `${slug}-${Date.now().toString(36)}`;
    const opensAt = new Date(); const closesAt = new Date(Date.now() + 30 * 86400_000);
    const c = await this.db.insert('consultations', { id: id(), slug, title, opensAt, closesAt, published: false });
    await this.audit.log(req, { action: 'Kreirao/la javne konsultacije', entity: 'objave', entityId: c.id, target: title });
    return c;
  }

  @Patch(':id')
  @Can('objave', 'write')
  async update(@Param('id') cid: string, @Body() b: any, @Req() req: any) {
    const before = await this.get(cid);
    const d: Record<string, any> = {};
    for (const [k, max] of [['title', 250], ['summary', 800], ['body', 20000], ['reportSummary', 8000]] as const) if (b[k] !== undefined) d[k] = String(b[k] ?? '').trim().slice(0, max);
    if (d.title !== undefined && d.title.length < 5) throw new BadRequestException('Naslov je obavezan.');
    if (b.kind !== undefined) { if (!(b.kind in KINDS)) throw new BadRequestException('Nepoznata vrsta konsultacija.'); d.kind = b.kind; }
    if (b.sector !== undefined) d.sector = b.sector ? String(b.sector).slice(0, 80) : null;
    if (b.permitId !== undefined) {
      if (b.permitId && !(await this.db.one(`SELECT 1 FROM permits WHERE "id"=$1`, [b.permitId]))) throw new BadRequestException('Dozvola nije pronađena.');
      d.permitId = b.permitId || null;
    }
    if (b.documents !== undefined) {
      if (!Array.isArray(b.documents) || b.documents.length > 20) throw new BadRequestException('Najviše 20 dokumenata.');
      d.documents = JSON.stringify(b.documents.map((x: any) => ({ label: String(x?.label ?? '').trim().slice(0, 160), url: String(x?.url ?? '').trim().slice(0, 500) })).filter((x: any) => x.label || x.url).map((x: any) => {
        if (!x.label || !URL_OK.test(x.url)) throw new BadRequestException(`Dokument „${x.label || x.url}“ treba naziv i adresu koja počinje s / ili https://`);
        return x;
      }));
    }
    for (const k of ['opensAt', 'closesAt'] as const) if (b[k] !== undefined) { const t = new Date(b[k]); if (isNaN(t.getTime())) throw new BadRequestException('Datum nije ispravan.'); d[k] = t; }
    const opens = new Date(d.opensAt ?? before.opensAt), closes = new Date(d.closesAt ?? before.closesAt);
    if (closes <= opens) throw new BadRequestException('Rok za primjedbe mora biti nakon početka.');
    if (b.published !== undefined) d.published = !!b.published;
    if (before.reportPublishedAt && (d.closesAt || d.opensAt)) throw new BadRequestException('Izvještaj je objavljen: rokovi se više ne mijenjaju.');
    const after = await this.db.update('consultations', cid, d, true);
    await this.audit.log(req, { action: 'Uredio/la javne konsultacije', entity: 'objave', entityId: cid, target: after!.title, before, after });
    return this.one(cid);
  }

  @Delete(':id')
  @Can('objave', 'delete')
  async remove(@Param('id') cid: string, @Req() req: any) {
    const c = await this.get(cid);
    if (await this.db.one(`SELECT 1 FROM consultation_comments WHERE "consultationId"=$1`, [cid])) throw new BadRequestException('Konsultacije s primjedbama se ne brišu; sakrijte ih s portala.');
    await this.db.q(`DELETE FROM consultations WHERE "id"=$1`, [cid]);
    await this.audit.log(req, { action: 'Obrisao/la javne konsultacije', entity: 'objave', entityId: cid, target: c.title });
    return { ok: true };
  }

  /** Odgovor na primjedbu (status i obrazloženje) ili skrivanje (uvredljivo, spam) uz razlog. */
  @Patch(':id/comments/:mid')
  @Can('objave', 'write')
  async respond(@Param('id') cid: string, @Param('mid') mid: string, @Body() b: any, @Req() req: any) {
    const c = await this.get(cid);
    if (c.reportPublishedAt) throw new BadRequestException('Izvještaj je objavljen: odgovori se više ne mijenjaju.');
    const m = await this.db.one<any>(`SELECT * FROM consultation_comments WHERE "id"=$1 AND "consultationId"=$2`, [mid, cid]);
    if (!m) throw new NotFoundException('Primjedba nije pronađena.');
    const d: Record<string, any> = {};
    if (b.status !== undefined) { if (!(b.status in COMMENT_STATUS)) throw new BadRequestException('Nepoznat status.'); d.status = b.status; }
    if (b.response !== undefined) d.response = String(b.response ?? '').trim().slice(0, 6000);
    if (b.hidden !== undefined) {
      d.hidden = !!b.hidden;
      d.hiddenReason = d.hidden ? String(b.hiddenReason ?? '').trim().slice(0, 300) : '';
      if (d.hidden && d.hiddenReason.length < 5) throw new BadRequestException('Navedite razlog skrivanja (npr. uvredljiv sadržaj, reklama).');
    }
    const status = d.status ?? m.status, response = d.response ?? m.response;
    if (NEEDS_RESPONSE.includes(status) && response.length < 10) throw new BadRequestException('Uz ovaj status upišite obrazloženje (najmanje 10 znakova).');
    if (d.status || d.response !== undefined) { d.respondedBy = req.user.sub; d.respondedAt = new Date(); }
    await this.db.q(`UPDATE consultation_comments SET ${Object.keys(d).map((k, i) => `"${k}"=$${i + 2}`).join(',')} WHERE "id"=$1`, [mid, ...Object.values(d)]);
    await this.audit.log(req, { action: d.hidden ? 'Sakrio/la primjedbu iz konsultacija' : 'Odgovorio/la na primjedbu iz konsultacija', entity: 'objave', entityId: cid, target: `${c.title}: ${COMMENT_STATUS[status as keyof typeof COMMENT_STATUS]}` });
    return this.one(cid);
  }

  /** Objava izvještaja: tek nakon roka i kad svaka vidljiva primjedba ima status. */
  @Post(':id/report')
  @Can('objave', 'publish')
  async publishReport(@Param('id') cid: string, @Req() req: any) {
    const c = await this.get(cid);
    if (c.reportPublishedAt) throw new BadRequestException('Izvještaj je već objavljen.');
    if (phaseOf(c) !== 'ZATVORENA') throw new BadRequestException('Izvještaj se objavljuje nakon isteka roka za primjedbe.');
    if (String(c.reportSummary ?? '').trim().length < 20) throw new BadRequestException('Upišite sažetak izvještaja (šta se mijenja u dokumentu nakon konsultacija).');
    const open = await this.db.count(`SELECT count(*) n FROM consultation_comments WHERE "consultationId"=$1 AND NOT "hidden" AND "status"='PRIMLJENA'`, [cid]);
    if (open) throw new BadRequestException(`Još ${open} primjedbi nema odgovor.`);
    await this.db.q(`UPDATE consultations SET "reportPublishedAt"=now(),"updatedAt"=now() WHERE "id"=$1`, [cid]);
    const emails = await this.db.q<{ email: string }>(`SELECT DISTINCT "email" FROM consultation_comments WHERE "consultationId"=$1 AND "email" IS NOT NULL`, [cid]);
    for (const e of emails) await queueMail(this.db, {
      to: e.email, ref: `konsultacije:${cid}`, subject: `Objavljen izvještaj: ${c.title}`.slice(0, 200),
      text: ['Poštovani,', '', `objavljen je izvještaj o primjedbama na „${c.title}“, s odgovorom Ministarstva na svaku primjedbu.`, '', `Izvještaj: ${site()}/javne-konsultacije/${c.slug}#izvjestaj`, footer()].join('\n'),
    });
    await this.audit.log(req, { action: 'Objavio/la izvještaj o javnim konsultacijama', entity: 'objave', entityId: cid, target: `${c.title} (${emails.length} obavještenja)` });
    return this.one(cid);
  }

  private async get(cid: string) {
    const c = await this.db.one<any>(`SELECT * FROM consultations WHERE "id"=$1`, [cid]);
    if (!c) throw new NotFoundException('Konsultacije nisu pronađene.');
    return c;
  }
}
