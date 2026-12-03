/**
 * Stanje integracija (ADR 0035), samo za administratora: da li je servis podešen i radi li, bez ijednog ključa
 * ili adrese u odgovoru. Ključevi se postavljaju samo u Render env.
 */
import { Controller, Get, UseGuards } from '@nestjs/common';
import { Db } from './db';
import { AuthGuard } from './auth';
import { Can } from './rbac';
import { mailConfigured } from './mail';
import { pushEnabled } from './push';
import { FileStore, storageDriver } from './storage';
import { altchaEnabled } from './security';

type Item = { key: string; name: string; group: string; status: 'ok' | 'off' | 'warn'; detail: string; docs?: string };

@Controller('admin/integrations')
@UseGuards(AuthGuard)
export class IntegrationsController {
  constructor(private db: Db, private files: FileStore) {}

  @Get()
  @Can('korisnici', 'read')
  async list() {
    const out: Item[] = [];
    const mail = await this.db.one<{ sent: number; failed: number; pending: number }>(`SELECT count(*) FILTER (WHERE "status"='POSLANO' AND "sentAt" > now() - interval '7 days')::int sent,
      count(*) FILTER (WHERE "status"='NEUSPJELO' AND "createdAt" > now() - interval '7 days')::int failed, count(*) FILTER (WHERE "status"='CEKA')::int pending FROM mail_outbox`).catch(() => null);
    out.push({ key: 'smtp', name: 'E-mail (SMTP)', group: 'Komunikacija', status: !mailConfigured() ? 'off' : mail?.failed ? 'warn' : 'ok',
      detail: !mailConfigured() ? 'Nije podešeno: poruke čekaju u redu.' : `Zadnjih 7 dana: ${mail?.sent ?? 0} poslano, ${mail?.failed ?? 0} neuspjelo; u redu ${mail?.pending ?? 0}.` });
    const subs = await this.db.one<{ pub: number; staff: number }>(`SELECT (SELECT count(*) FROM push_subscriptions)::int pub, (SELECT count(*) FROM staff_push_subscriptions)::int staff`).catch(() => null);
    out.push({ key: 'push', name: 'Web push obavijesti', group: 'Komunikacija', status: pushEnabled() ? 'ok' : 'off', detail: pushEnabled() ? `Pretplata građana: ${subs?.pub ?? 0}; preglednika zaposlenih: ${subs?.staff ?? 0}.` : 'VAPID ključevi nisu postavljeni.' });
    out.push({ key: 'sentry', name: 'Sentry (greške)', group: 'Nadzor', status: process.env.SENTRY_DSN ? 'ok' : 'off', detail: process.env.SENTRY_DSN ? `Šalje greške servera i preglednika (EU), okruženje ${process.env.SENTRY_ENV || (process.env.RENDER ? 'production' : 'development')}.` : 'SENTRY_DSN nije postavljen.' });
    out.push({ key: 'uptime', name: 'UptimeRobot', group: 'Nadzor', status: 'ok', detail: 'Vanjski servis: prati naslovnu i /api/health svakih 5 minuta, obavijesti idu administratoru projekta.' });
    const st = await this.files.check().catch(() => null);
    out.push({ key: 'storage', name: 'Skladište datoteka', group: 'Podaci', status: st?.ok ? 'ok' : 'warn', detail: storageDriver() === 's3' ? `S3 (EU)${st?.ok ? '' : ': nedostupno'}.` : 'U bazi (dovoljno za probni rad; prije puštanja u rad S3).' });
    const bk = !!(process.env.BACKUP_PUBLIC_KEY && (process.env.BACKUP_BUCKET || process.env.S3_BUCKET));
    out.push({ key: 'backup', name: 'Šifrovane sigurnosne kopije', group: 'Podaci', status: bk ? 'ok' : 'off', detail: bk ? `Dnevno, čuvaju se ${process.env.BACKUP_KEEP_DAYS || 30} dana.` : 'Nije podešeno (ključ i bucket).' });
    out.push({ key: 'altcha', name: 'ALTCHA zaštita obrazaca', group: 'Sigurnost', status: altchaEnabled() ? 'ok' : 'warn', detail: altchaEnabled() ? 'Javni obrasci traže dokaz rada (bez kolačića i trećih strana).' : 'Isključeno: obrasci nemaju zaštitu od botova.' });
    out.push({ key: 'firms', name: 'NASA FIRMS (požari)', group: 'Okoliš', status: process.env.FIRMS_MAP_KEY ? 'ok' : 'off', detail: process.env.FIRMS_MAP_KEY ? 'Aktivni požari za eko-rizik.' : 'Ključ nije postavljen; sloj požara je prazan.' });
    out.push({ key: 'umami', name: 'Umami (posjećenost)', group: 'Analitika', status: 'off', detail: 'Uvodi se nakon tehničkog prijema (Render Frankfurt, bez kolačića).' });
    return out;
  }
}
