/**
 * Obavještenja zaposlenima (ADR 0034). Jedno mjesto za sve vrste događaja u CMS-u:
 * uvijek upis u CMS (zvono), a e-mail i web push prema postavkama korisnika (users.prefs).
 */
import { BadRequestException, Body, Controller, Delete, Get, Injectable, OnModuleInit, Post, Query, Req, UseGuards } from '@nestjs/common';
import webpush from 'web-push';
import { Db, id, withTenant } from './db';
import { AuthGuard } from './auth';
import { Can } from './rbac';
import { footer, queueMail } from './mail';
import { cleanPush, pushEnabled } from './push';
import { logJson } from './observability';

export const KINDS = {
  kalendar: 'Kalendar: pozivi na događaje i sastanke',
  obavijesti: 'Interne obavijesti sektoru i radnoj grupi',
  odobrenja: 'Objave: čeka odobrenje, vraćeno, objavljeno',
  predmeti: 'E-pisarnica: dodijeljen predmet, dopuna podnosioca',
  rokovi: 'Rokovi: predmeti i dozvole koje ističu',
  sigurnost: 'Sigurnost: prijave propusta i incidenti (samo administratori)',
} as const;
export type Kind = keyof typeof KINDS;
export type Prefs = Record<Kind, { email: boolean; push: boolean }>;
const DEFAULT: Prefs = { kalendar: { email: true, push: false }, obavijesti: { email: true, push: false }, odobrenja: { email: true, push: false }, predmeti: { email: true, push: false }, rokovi: { email: true, push: false }, sigurnost: { email: true, push: true } };
const site = () => (process.env.PUBLIC_URL || 'https://mtto-platform.onrender.com').replace(/\/$/, '');

/** Postavke iz baze (i stari oblik { kalendar: true }) u puni oblik. */
export function normalizePrefs(raw: any): Prefs {
  const out = structuredClone(DEFAULT);
  for (const k of Object.keys(DEFAULT) as Kind[]) {
    const v = raw?.[k];
    if (typeof v === 'boolean') out[k].email = v;
    else if (v && typeof v === 'object') { if (typeof v.email === 'boolean') out[k].email = v.email; if (typeof v.push === 'boolean') out[k].push = v.push; }
  }
  return out;
}

export type Note = { title: string; body?: string; url?: string; ref?: string; mail?: { subject: string; text: string } };

/** Obavijesti korisnika; e-mail i push idu samo ako ih je korisnik uključio za tu vrstu. */
export async function notifyUser(db: Db, userId: string, kind: Kind, n: Note): Promise<{ email: boolean }> {
  const u = await db.one<{ email: string; name: string; prefs: any; active: boolean }>(`SELECT "email","name","prefs","active" FROM users WHERE "id"=$1`, [userId]);
  if (!u?.active) return { email: false };
  const p = normalizePrefs(u.prefs)[kind];
  await db.insert('user_notifications', { id: id(), userId, kind, title: n.title.slice(0, 200), body: (n.body ?? '').slice(0, 1000), url: n.url ?? '' }, `"id"`);
  let mailed = false;
  if (p.email) {
    const mail = n.mail ?? { subject: n.title, text: [`${u.name},`, '', n.title, ...(n.body ? ['', n.body] : []), ...(n.url ? ['', `${site()}${n.url}`] : []), footer()].join('\n') };
    mailed = await queueMail(db, { to: u.email, ref: n.ref ?? `${kind}:${userId}`, ...mail });
  }
  if (p.push && pushEnabled()) {
    const subs = await db.q<{ id: string; endpoint: string; p256dh: string; auth: string }>(`SELECT "id","endpoint","p256dh","auth" FROM staff_push_subscriptions WHERE "userId"=$1`, [userId]);
    if (subs.length) {
      webpush.setVapidDetails(process.env.VAPID_SUBJECT!, process.env.VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
      const payload = JSON.stringify({ title: n.title, body: n.body ?? '', url: n.url || '/admin', tag: `cms-${kind}` });
      for (const s of subs) {
        try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 3600 }); }
        catch (e: any) {
          if (e?.statusCode === 404 || e?.statusCode === 410) await db.q(`DELETE FROM staff_push_subscriptions WHERE "id"=$1`, [s.id]);
          else { await db.q(`UPDATE staff_push_subscriptions SET "failures"="failures"+1 WHERE "id"=$1`, [s.id]); logJson('warn', 'Push zaposlenom nije poslan', { status: e?.statusCode }); }
        }
      }
    }
  }
  return { email: mailed };
}

/** Jutarnji pregled rokova (07:00): predmeti dodijeljeni korisniku kojima rok ističe za 2 dana ili je istekao. */
@Injectable()
export class DeadlineDigest implements OnModuleInit {
  constructor(private db: Db) {}
  onModuleInit() {
    if (process.env.NODE_ENV === 'test') return;
    setInterval(() => {
      const hm = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Europe/Sarajevo' }).format(new Date());
      if (hm.startsWith('07:')) this.run().catch((e) => logJson('error', 'Pregled rokova nije poslan', { error: e?.message }));
    }, 10 * 60_000).unref();
  }
  async run() {
    let sent = 0;
    await this.db.system(() => this.db.withLock(727070, async () => {
      const tenants = await this.db.q<{ id: string }>(`SELECT "id" FROM tenants`);
      for (const t of tenants) await withTenant(t.id, async () => {
        const rows = await this.db.q<{ assigneeId: string; n: number; overdue: number }>(`SELECT "assigneeId", count(*)::int n, count(*) FILTER (WHERE "dueAt" < now())::int overdue FROM cases
          WHERE "assigneeId" IS NOT NULL AND "status" IN ('ZAPRIMLJEN','U_OBRADI','DOPUNA') AND "dueAt" < now() + interval '2 days' GROUP BY 1`);
        for (const r of rows) {
          if (await this.db.one(`SELECT 1 FROM user_notifications WHERE "userId"=$1 AND "kind"='rokovi' AND "createdAt" > now() - interval '20 hours'`, [r.assigneeId])) continue;
          await notifyUser(this.db, r.assigneeId, 'rokovi', { title: r.overdue ? `${r.overdue} predmeta s isteklim rokom` : `${r.n} predmeta ističe u 2 dana`, body: `Ukupno predmeta s rokom do 2 dana ili isteklim: ${r.n}.`, url: '/admin/predmeti' });
          sent++;
        }
      });
    }));
    if (sent) logJson('info', 'Poslan pregled rokova', { users: sent });
    return sent;
  }
}

@Controller('admin/notifications')
@UseGuards(AuthGuard)
@Can('kontrolna', 'read')
export class NotificationsController {
  constructor(private db: Db) {}

  @Get()
  async list(@Query('limit') limit: string, @Req() req: any) {
    const n = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const [items, unread] = await Promise.all([
      this.db.q(`SELECT "id","kind","title","body","url","readAt","createdAt" FROM user_notifications WHERE "userId"=$1 ORDER BY "createdAt" DESC LIMIT ${n}`, [req.user.sub]),
      this.db.count(`SELECT count(*) n FROM user_notifications WHERE "userId"=$1 AND "readAt" IS NULL`, [req.user.sub]),
    ]);
    return { items, unread };
  }

  @Post('read')
  async read(@Body() b: any, @Req() req: any) {
    if (b?.all) await this.db.q(`UPDATE user_notifications SET "readAt"=now() WHERE "userId"=$1 AND "readAt" IS NULL`, [req.user.sub]);
    else if (b?.id) await this.db.q(`UPDATE user_notifications SET "readAt"=COALESCE("readAt",now()) WHERE "userId"=$1 AND "id"=$2`, [req.user.sub, String(b.id)]);
    return { ok: true };
  }

  @Get('prefs')
  async prefs(@Req() req: any) {
    const u = await this.db.one<any>(`SELECT "prefs" FROM users WHERE "id"=$1`, [req.user.sub]);
    const devices = await this.db.count(`SELECT count(*) n FROM staff_push_subscriptions WHERE "userId"=$1`, [req.user.sub]);
    return { prefs: normalizePrefs(u?.prefs), kinds: KINDS, push: { enabled: pushEnabled(), key: pushEnabled() ? process.env.VAPID_PUBLIC_KEY : null, devices } };
  }

  @Post('prefs')
  async setPrefs(@Body() b: any, @Req() req: any) {
    const p = normalizePrefs(b?.prefs);
    await this.db.q(`UPDATE users SET "prefs"=$2 WHERE "id"=$1`, [req.user.sub, JSON.stringify(p)]);
    return this.prefs(req);
  }

  /** Push u ovom pregledniku (za prijavljenog korisnika). */
  @Post('push')
  async subscribe(@Body() b: any, @Req() req: any) {
    if (!pushEnabled()) throw new BadRequestException('Push obavijesti nisu uključene na serveru.');
    const s = cleanPush({ ...b, topics: ['VIJEST'] });
    await this.db.q(`INSERT INTO staff_push_subscriptions ("id","userId","endpoint","p256dh","auth") VALUES ($1,$2,$3,$4,$5)
      ON CONFLICT ("tenantId","endpoint") DO UPDATE SET "userId"=EXCLUDED."userId","p256dh"=EXCLUDED."p256dh","auth"=EXCLUDED."auth","failures"=0`, [id(), req.user.sub, s.endpoint, s.p256dh, s.auth]);
    return this.prefs(req);
  }

  @Delete('push')
  async unsubscribe(@Body() b: any, @Req() req: any) {
    await this.db.q(`DELETE FROM staff_push_subscriptions WHERE "userId"=$1 AND ($2::text IS NULL OR "endpoint"=$2)`, [req.user.sub, b?.endpoint ? String(b.endpoint) : null]);
    return this.prefs(req);
  }

  /** Probna obavijest kroz sve uključene kanale. */
  @Post('test')
  async test(@Req() req: any) {
    await notifyUser(this.db, req.user.sub, 'obavijesti', { title: 'Probna obavijest iz CMS-a', body: 'Ako ovo vidite, obavijesti rade.', url: '/admin/postavke?tab=obavjestenja' });
    return { ok: true };
  }
}
