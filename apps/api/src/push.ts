/**
 * F4-11: web push obavijesti (ADR 0025).
 *
 * - Uključeno samo kad su na Renderu postavljeni VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY i VAPID_SUBJECT (mailto:…).
 *   Ključeve generiše i upisuje vlasnik projekta (npx web-push generate-vapid-keys); u kodu ih nema.
 * - Prijava prima samo adrese poznatih push servisa (Google, Mozilla, Apple, Microsoft), da server ne bi slao
 *   zahtjeve na proizvoljne adrese (SSRF).
 * - Slanje: svakih 5 minuta, od 07:00 do 21:00, jedna obavijest po pretplati za objave od zadnjeg slanja.
 *   Odgovor 404/410 briše pretplatu; nakon 5 uzastopnih grešaka također.
 */
import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Injectable, NotFoundException, OnModuleInit, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import webpush from 'web-push';
import { Db, id } from './db';
import { logJson } from './observability';
import { TOPICS, TOPIC_LABEL, type Topic } from './subscriptions';

export const pushEnabled = () => !!(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY && process.env.VAPID_SUBJECT);
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /^(web\.push|[\w-]+\.push)\.apple\.com$/, /^[\w-]+\.notify\.windows\.com$/];

/** Provjera pretplate iz preglednika (čista funkcija, testira se bez baze). */
export function cleanPush(b: any): { endpoint: string; p256dh: string; auth: string; topics: Topic[]; lang: 'bs' | 'hr' | 'en' } {
  const s = b?.subscription ?? {};
  let u: URL;
  try { u = new URL(String(s.endpoint ?? '')); } catch { throw new BadRequestException('Neispravna pretplata preglednika.'); }
  if (u.protocol !== 'https:' || !PUSH_HOSTS.some((h) => h.test(u.hostname)) || u.href.length > 1000) throw new BadRequestException('Ovaj preglednik nije podržan za obavijesti.');
  const p256dh = String(s.keys?.p256dh ?? ''), auth = String(s.keys?.auth ?? '');
  if (!/^[A-Za-z0-9_-]{80,100}$/.test(p256dh) || !/^[A-Za-z0-9_-]{16,30}$/.test(auth)) throw new BadRequestException('Neispravna pretplata preglednika.');
  const raw: unknown[] = Array.isArray(b?.topics) ? b.topics : [];
  const topics = TOPICS.filter((t) => raw.includes(t));
  if (!topics.length) throw new BadRequestException('Izaberite barem jednu vrstu obavijesti.');
  const lang = (['bs', 'hr', 'en'] as const).find((l) => l === b?.lang) ?? 'bs';
  return { endpoint: u.href, p256dh, auth, topics, lang };
}

type Post = { title: string; slug: string; type: string };
/** Sadržaj obavijesti: jedna objava ide direktno, više objava vodi na listu. */
export function pushPayload(posts: Post[]) {
  if (posts.length === 1) return { title: TOPIC_LABEL[posts[0].type as Topic] ?? 'Nova objava', body: posts[0].title, url: `/vijesti/${posts[0].slug}` };
  const n = posts.length, few = n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14);
  return { title: `${n} ${few ? 'nove objave' : 'novih objava'} Ministarstva`, body: posts.slice(0, 3).map((p) => p.title).join(' · '), url: '/vijesti' };
}

@Controller('push')
export class PushController {
  constructor(private db: Db) {}

  @Get('key')
  key() {
    if (!pushEnabled()) throw new NotFoundException('Obavijesti u pregledniku nisu uključene.');
    return { publicKey: process.env.VAPID_PUBLIC_KEY };
  }

  @Post('subscriptions')
  @HttpCode(201)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async subscribe(@Body() b: any) {
    if (!pushEnabled()) throw new NotFoundException('Obavijesti u pregledniku nisu uključene.');
    const s = cleanPush(b);
    await this.db.q(
      `INSERT INTO push_subscriptions ("id","endpoint","p256dh","auth","topics","lang","lastSentAt") VALUES ($1,$2,$3,$4,$5,$6,now())
       ON CONFLICT ("endpoint") DO UPDATE SET "p256dh"=EXCLUDED."p256dh","auth"=EXCLUDED."auth","topics"=EXCLUDED."topics","lang"=EXCLUDED."lang","failures"=0`,
      [id(), s.endpoint, s.p256dh, s.auth, s.topics, s.lang],
    );
    return { ok: true, topics: s.topics };
  }

  /** Odjava: preglednik šalje svoju adresu (samo onaj ko je ima može je odjaviti). */
  @Delete('subscriptions')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async unsubscribe(@Body() b: any) {
    const endpoint = String(b?.endpoint ?? '').slice(0, 1000);
    if (!endpoint) throw new BadRequestException();
    await this.db.q(`DELETE FROM push_subscriptions WHERE "endpoint"=$1`, [endpoint]);
    return { ok: true };
  }
}

@Injectable()
export class PushScheduler implements OnModuleInit {
  constructor(private db: Db) {}
  onModuleInit() {
    if (process.env.NODE_ENV === 'test' || !pushEnabled()) return;
    webpush.setVapidDetails(process.env.VAPID_SUBJECT!, process.env.VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
    setInterval(() => this.tick().catch((e) => logJson('error', 'Web push nije uspio', { error: e?.message })), 5 * 60_000).unref();
  }

  async tick(max = 300, force = false) {
    let sent = 0, removed = 0;
    await this.db.system(() => this.db.withLock(727040, async () => {
      const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Europe/Sarajevo' }).format(new Date()));
      if (!force && (hour < 7 || hour >= 21)) return;
      const subs = await this.db.q<{ id: string; tenantId: string; endpoint: string; p256dh: string; auth: string; topics: string[]; since: string; failures: number }>(
        `SELECT "id","tenantId","endpoint","p256dh","auth","topics", COALESCE("lastSentAt","createdAt") "since","failures" FROM push_subscriptions ORDER BY "lastSentAt" NULLS FIRST LIMIT $1`, [max]);
      for (const s of subs) {
        const posts = await this.db.q<Post>(
          `SELECT "title","slug","type" FROM posts WHERE "tenantId"=$1 AND "status"='OBJAVLJENO' AND "type" = ANY($2) AND "notify" AND "publishedAt" > $3 AND "publishedAt" <= now() AND "title" !~* '^test' ORDER BY "publishedAt" DESC LIMIT 10`,
          [s.tenantId, s.topics, s.since]);
        if (!posts.length) continue;
        try {
          await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(pushPayload(posts)), { TTL: 24 * 3600, urgency: 'normal' });
          await this.db.q(`UPDATE push_subscriptions SET "lastSentAt"=now(),"lastOkAt"=now(),"failures"=0 WHERE "id"=$1`, [s.id]);
          sent++;
        } catch (e: any) {
          const gone = e?.statusCode === 404 || e?.statusCode === 410 || s.failures + 1 >= 5;
          if (gone) { await this.db.q(`DELETE FROM push_subscriptions WHERE "id"=$1`, [s.id]); removed++; }
          else await this.db.q(`UPDATE push_subscriptions SET "failures"="failures"+1 WHERE "id"=$1`, [s.id]);
          logJson('warn', 'Web push nije isporučen', { status: e?.statusCode ?? null, removed: gone });
        }
      }
    }));
    return { sent, removed };
  }
}
