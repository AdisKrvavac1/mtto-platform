/**
 * F4-11: pretplate na obavijesti e-mailom (ADR 0022).
 *
 * - Dvostruka potvrda: pretplata postaje aktivna tek klikom na link iz e-maila (dokaz privole s vremenom i tekstom).
 * - Odgovor na prijavu je uvijek isti, pa se kroz obrazac ne može saznati ko je pretplaćen.
 * - Jedan nasumični token po pretplati služi za potvrdu, postavke i odjavu jednim klikom (RFC 8058).
 * - Dnevni pregled: najviše jedna poruka dnevno po pretplatniku, s objavama izabranih vrsta od zadnjeg pregleda.
 * - Adrese su vidljive u CMS-u samo djelomično; IP se ne čuva, nego samo sha256 sažetak za dokaz privole.
 */
import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Injectable, NotFoundException, OnModuleInit, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { createHash, randomBytes } from 'crypto';
import { AuthGuard } from './auth';
import { AuditService } from './audit';
import { Db, id } from './db';
import { footer, queueMail } from './mail';
import { logJson } from './observability';
import { Can } from './rbac';
import { THROTTLE_PUBLIC_FORM, verifyAltcha } from './security';

export const TOPICS = ['VIJEST', 'JAVNI_POZIV', 'SAOPCENJE'] as const;
export type Topic = (typeof TOPICS)[number];
export const TOPIC_LABEL: Record<Topic, string> = { VIJEST: 'Vijesti', JAVNI_POZIV: 'Javni pozivi i konkursi', SAOPCENJE: 'Saopćenja' };
export const CONSENT_TEXT = 'Saglasan/na sam da mi Ministarstvo trgovine, turizma i zaštite okoliša HNK šalje obavijesti o novim objavama na ovu e-mail adresu. Pretplatu mogu otkazati u svakom trenutku linkom iz svake poruke.';
export const CONSENT_VERSION = '2026-12-03';

const EMAIL_RE = /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/;
const TOKEN_RE = /^[A-Za-z0-9_-]{32,64}$/;
const site = () => (process.env.PUBLIC_URL || 'https://mtto-platform.onrender.com').replace(/\/$/, '');

/** Provjera i normalizacija ulaza; baca grešku s porukom za korisnika. */
export function cleanSubscription(b: any): { email: string; topics: Topic[]; lang: 'bs' | 'hr' | 'en' } {
  const email = String(b?.email ?? '').trim().toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 200) throw new BadRequestException('Upišite ispravnu e-mail adresu.');
  const raw: unknown[] = Array.isArray(b?.topics) ? b.topics : [];
  const topics = TOPICS.filter((t) => raw.includes(t));
  if (!topics.length) throw new BadRequestException('Izaberite barem jednu vrstu obavijesti.');
  const lang = (['bs', 'hr', 'en'] as const).find((l) => l === b?.lang) ?? 'bs';
  return { email, topics, lang };
}

export const newToken = () => randomBytes(32).toString('base64url');
export const ipHash = (ip: string) => createHash('sha256').update(`mtto-privola:${ip}`).digest('hex').slice(0, 32);
/** a***@d***.ba: dovoljno za prepoznavanje u CMS-u, bez punog otkrivanja adrese. */
export function maskEmail(e: string) {
  const [u, d = ''] = e.split('@');
  const dot = d.lastIndexOf('.');
  const host = dot > 0 ? d.slice(0, dot) : d, tld = dot > 0 ? d.slice(dot) : '';
  return `${u.slice(0, 1)}***@${host.slice(0, 1)}***${tld}`;
}

type Post = { title: string; slug: string; type: string; publishedAt: string; excerpt?: string | null };

/** Tekst dnevnog pregleda (čista funkcija, testira se bez baze). */
export function digestMail(posts: Post[], token: string, base = site()) {
  const n = posts.length;
  const subject = n === 1 ? `Nova objava: ${posts[0].title}` : `Novo na portalu Ministarstva: ${n} objav${n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'e' : 'a'}`;
  const groups = TOPICS.map((t) => [t, posts.filter((p) => p.type === t)] as const).filter(([, l]) => l.length);
  const lines: string[] = ['Poštovani,', '', 'od zadnje poruke na portalu Ministarstva objavljeno je:', ''];
  for (const [t, l] of groups) {
    lines.push(`${TOPIC_LABEL[t].toUpperCase()}`);
    for (const p of l) lines.push(`• ${p.title}`, `  ${base}/vijesti/${p.slug}`);
    lines.push('');
  }
  lines.push(`Postavke pretplate: ${base}/obavijesti/postavke?t=${token}`, `Odjava jednim klikom: ${base}/obavijesti/odjava?t=${token}`);
  return { subject, text: lines.join('\n') + footer(), headers: listHeaders(token, base) };
}

export function confirmMail(token: string, topics: Topic[], base = site()) {
  return {
    subject: 'Potvrdite pretplatu na obavijesti Ministarstva',
    text: [
      'Poštovani,', '',
      'primili smo zahtjev za pretplatu ove adrese na obavijesti portala Ministarstva trgovine, turizma i zaštite okoliša HNK:',
      ...topics.map((t) => `• ${TOPIC_LABEL[t]}`), '',
      'Pretplata počinje tek kad je potvrdite:', `${base}/obavijesti/potvrda?t=${token}`, '',
      'Ako niste vi tražili pretplatu, zanemarite ovu poruku: bez potvrde nećete dobijati obavijesti, a zahtjev se briše za 7 dana.',
    ].join('\n') + footer(),
  };
}

export function manageMail(token: string, base = site()) {
  return {
    subject: 'Vaša pretplata na obavijesti Ministarstva',
    text: [
      'Poštovani,', '',
      'ova adresa je već pretplaćena na obavijesti portala Ministarstva. Izbor obavijesti možete promijeniti ovdje:',
      `${base}/obavijesti/postavke?t=${token}`, '',
      `Odjava jednim klikom: ${base}/obavijesti/odjava?t=${token}`,
    ].join('\n') + footer(),
    headers: listHeaders(token, base),
  };
}

/** RFC 2369 / RFC 8058: dugme „Odjavi se“ u Gmailu i drugim klijentima. */
export const listHeaders = (token: string, base = site()) => ({
  'List-Unsubscribe': `<${base}/api/subscriptions/unsubscribe/${token}>`,
  'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
});

const tokenOf = (t: string) => {
  if (!TOKEN_RE.test(String(t ?? ''))) throw new NotFoundException('Link nije ispravan ili je istekao.');
  return t;
};

@Controller('subscriptions')
export class SubscriptionsController {
  constructor(private db: Db) {}

  /** Prijava ili promjena: uvijek isti odgovor; potvrda ide na adresu, pa samo vlasnik adrese može aktivirati. */
  @Post()
  @HttpCode(202)
  @Throttle(THROTTLE_PUBLIC_FORM)
  async subscribe(@Body() b: any, @Req() req: any) {
    if (b?.website) return { ok: true }; // zamka za botove
    if (!(await verifyAltcha(b?.altcha))) throw new BadRequestException('Provjera da niste robot nije uspjela. Osvježite stranicu i pokušajte ponovo.');
    const s = cleanSubscription(b);
    const cur = await this.db.one<{ id: string; status: string; token: string }>(`SELECT "id","status","token" FROM subscribers WHERE "email"=$1`, [s.email]);
    if (cur?.status === 'AKTIVNA') {
      await queueMail(this.db, { to: s.email, ...manageMail(cur.token), ref: `pretplata:${cur.id}` });
    } else {
      const token = newToken();
      const row = { email: s.email, topics: s.topics, lang: s.lang, token, status: 'CEKA_POTVRDU', consentText: CONSENT_TEXT, consentVersion: CONSENT_VERSION, ipHash: ipHash(String(req.ip ?? '')) };
      const saved = cur
        ? await this.db.one<{ id: string }>(`UPDATE subscribers SET "topics"=$2,"lang"=$3,"token"=$4,"status"='CEKA_POTVRDU',"consentText"=$5,"consentVersion"=$6,"ipHash"=$7,"createdAt"=now(),"unsubscribedAt"=NULL WHERE "id"=$1 RETURNING "id"`, [cur.id, row.topics, row.lang, token, row.consentText, row.consentVersion, row.ipHash])
        : await this.db.insert<{ id: string }>('subscribers', { id: id(), ...row }, `"id"`);
      await queueMail(this.db, { to: s.email, ...confirmMail(token, s.topics), ref: `pretplata:${saved!.id}` });
    }
    return { ok: true, message: 'Poslali smo vam e-mail. Pretplata počinje kad kliknete na link za potvrdu.' };
  }

  @Post('confirm/:token')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async confirm(@Param('token') t: string) {
    const r = await this.db.one<{ topics: Topic[] }>(
      `UPDATE subscribers SET "status"='AKTIVNA', "confirmedAt"=COALESCE("confirmedAt", now()), "lastDigestAt"=now() WHERE "token"=$1 AND "status" IN ('CEKA_POTVRDU','AKTIVNA') RETURNING "topics"`,
      [tokenOf(t)],
    );
    if (!r) throw new NotFoundException('Link nije ispravan ili je istekao. Prijavite se ponovo.');
    return { ok: true, topics: r.topics };
  }

  @Get('manage/:token')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async manage(@Param('token') t: string) {
    const r = await this.db.one<{ email: string; topics: Topic[]; status: string }>(`SELECT "email","topics","status" FROM subscribers WHERE "token"=$1`, [tokenOf(t)]);
    if (!r || r.status === 'ODJAVLJENA') throw new NotFoundException('Pretplata ne postoji ili je otkazana.');
    return { email: maskEmail(r.email), topics: r.topics, status: r.status };
  }

  @Put('manage/:token')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async update(@Param('token') t: string, @Body() b: any) {
    const raw: unknown[] = Array.isArray(b?.topics) ? b.topics : [];
    const topics = TOPICS.filter((x) => raw.includes(x));
    if (!topics.length) throw new BadRequestException('Izaberite barem jednu vrstu obavijesti ili se odjavite.');
    const r = await this.db.one(`UPDATE subscribers SET "topics"=$2 WHERE "token"=$1 AND "status"='AKTIVNA' RETURNING "id"`, [tokenOf(t), topics]);
    if (!r) throw new NotFoundException('Pretplata ne postoji ili je otkazana.');
    return { ok: true, topics };
  }

  /** Odjava jednim klikom (i iz e-mail klijenta, RFC 8058). Ne briše red odmah: dokaz odjave čuva se 30 dana (F4-13). */
  @Post('unsubscribe/:token')
  @HttpCode(200)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async unsubscribe(@Param('token') t: string) {
    await this.db.q(`UPDATE subscribers SET "status"='ODJAVLJENA', "unsubscribedAt"=now() WHERE "token"=$1 AND "status"<>'ODJAVLJENA'`, [tokenOf(t)]);
    return { ok: true };
  }
}

@Controller('admin/subscriptions')
@UseGuards(AuthGuard)
export class SubscriptionsAdminController {
  constructor(private db: Db, private audit: AuditService) {}

  @Get()
  @Can('pretplate', 'read')
  async list(@Query('status') status?: string, @Query('q') q?: string) {
    const st = ['AKTIVNA', 'CEKA_POTVRDU', 'ODJAVLJENA'].includes(String(status)) ? status : null;
    const needle = String(q ?? '').trim().toLowerCase().slice(0, 100);
    const rows = await this.db.q<any>(
      `SELECT "id","email","topics","status","lang","createdAt","confirmedAt","unsubscribedAt","lastDigestAt" FROM subscribers
       WHERE ($1::text IS NULL OR "status"=$1) AND ($2 = '' OR "email" = $2) ORDER BY "createdAt" DESC LIMIT 200`,
      [st, needle],
    );
    const stats = await this.db.one<any>(
      `SELECT count(*) FILTER (WHERE "status"='AKTIVNA')::int "active", count(*) FILTER (WHERE "status"='CEKA_POTVRDU')::int "pending", count(*) FILTER (WHERE "status"='ODJAVLJENA')::int "unsubscribed",
       ${TOPICS.map((t) => `count(*) FILTER (WHERE "status"='AKTIVNA' AND '${t}' = ANY("topics"))::int "${t}"`).join(',')} FROM subscribers`,
    );
    return { stats, items: rows.map((r) => ({ ...r, email: maskEmail(r.email) })) };
  }

  /** Brisanje na zahtjev građanina (pravo na brisanje); ostaje samo zapis u dnevniku, bez adrese. */
  @Delete(':id')
  @Can('pretplate', 'delete')
  async remove(@Param('id') sid: string, @Req() req: any) {
    const r = await this.db.one<{ email: string }>(`DELETE FROM subscribers WHERE "id"=$1 RETURNING "email"`, [sid]);
    if (!r) throw new NotFoundException();
    await this.audit.log(req, { action: 'Obrisao/la pretplatnika', entity: 'pretplata', entityId: sid, target: maskEmail(r.email) });
    return { ok: true };
  }
}

/** Dnevni pregled: od 08:00 po lokalnom vremenu, jednom dnevno po pretplatniku, samo ako ima novih objava. */
@Injectable()
export class DigestScheduler implements OnModuleInit {
  constructor(private db: Db) {}
  onModuleInit() {
    if (process.env.NODE_ENV === 'test') return;
    setInterval(() => this.tick().catch((e) => logJson('error', 'Dnevni pregled nije uspio', { error: e?.message })), 5 * 60_000).unref();
  }

  async tick(max = 200, force = false) {
    let sent = 0;
    await this.db.system(() => this.db.withLock(727020, async () => {
      // Čuvanje podataka: nepotvrđeni zahtjevi 7 dana, dokaz odjave 30 dana (obećano na stranici Obavijesti).
      await this.db.q(`DELETE FROM subscribers WHERE ("status"='CEKA_POTVRDU' AND "createdAt" < now() - interval '7 days') OR ("status"='ODJAVLJENA' AND "unsubscribedAt" < now() - interval '30 days')`);
      const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Europe/Sarajevo' }).format(new Date()));
      if (!force && (hour < 8 || hour >= 20)) return;
      const due = await this.db.q<{ id: string; tenantId: string; email: string; token: string; topics: string[]; since: string }>(
        `SELECT "id","tenantId","email","token","topics", COALESCE("lastDigestAt","confirmedAt") "since" FROM subscribers
         WHERE "status"='AKTIVNA' AND ($2 OR COALESCE("lastDigestAt","confirmedAt") < date_trunc('day', now() AT TIME ZONE 'Europe/Sarajevo') AT TIME ZONE 'Europe/Sarajevo')
         ORDER BY "lastDigestAt" NULLS FIRST LIMIT $1`,
        [max, force],
      );
      for (const s of due) {
        const posts = await this.db.q<Post>(
          `SELECT "title","slug","type","publishedAt" FROM posts WHERE "tenantId"=$1 AND "status"='OBJAVLJENO' AND "type" = ANY($2) AND "publishedAt" > $3 AND "publishedAt" <= now() AND "title" !~* '^test' ORDER BY "publishedAt" LIMIT 30`,
          [s.tenantId, s.topics, s.since],
        );
        if (posts.length) {
          const m = digestMail(posts, s.token);
          await this.db.q(`INSERT INTO mail_outbox ("id","tenantId","to","subject","text","replyTo","ref","headers") VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
            [id(), s.tenantId, s.email, m.subject, m.text, process.env.MAIL_REPLY_TO ?? null, `pregled:${s.id}`, JSON.stringify(m.headers)]);
          sent++;
        }
        await this.db.q(`UPDATE subscribers SET "lastDigestAt"=now() WHERE "id"=$1`, [s.id]);
      }
    }));
    return { sent };
  }
}
