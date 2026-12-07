/**
 * F4-13: alati za zaštitu ličnih podataka (ADR 0024).
 *
 * - Pravila čuvanja su na jednom mjestu (RULES): ista lista pokreće automatsko brisanje i prikazuje se
 *   na portalu (Zaštita podataka) i u CMS-u, pa obećanje prema građanima i stvarni rad ne mogu se razići.
 * - Brisanje se pokreće jednom dnevno u 03:00 (Europe/Sarajevo) pod advisory lockom; svaki prolaz se bilježi u privacy_runs.
 * - Predmeti e-pisarnice se NE brišu automatski: rok čuvanja određuje lista kategorija registraturske građe
 *   (provjeriti s Ministarstvom); dnevnik aktivnosti je trajan i nepromjenjiv.
 * - Pretraga podataka osobe (za zahtjeve za uvid i brisanje) je samo za administratora i bilježi se u dnevnik.
 */
import { BadRequestException, Controller, Get, Injectable, OnModuleInit, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from './auth';
import { AuditService } from './audit';
import { Db } from './db';
import { logJson } from './observability';
import { Can } from './rbac';
import { maskEmail } from './subscriptions';

export type Rule = {
  key: string;
  data: string;
  purpose: string;
  keep: string;
  action: 'Brisanje' | 'Anonimizacija' | 'Ručno' | 'Trajno';
  /** SQL koji vraća broj obrađenih redova; nema ga kod ručnih i trajnih pravila. */
  sql?: string;
};

export const RULES: Rule[] = [
  { key: 'pretplate-nepotvrdjene', data: 'E-mail adresa iz nepotvrđene prijave na obavijesti', purpose: 'Potvrda pretplate', keep: '7 dana', action: 'Brisanje',
    sql: `DELETE FROM subscribers WHERE "status"='CEKA_POTVRDU' AND "createdAt" < now() - interval '7 days'` },
  { key: 'pretplate-odjavljene', data: 'E-mail adresa nakon odjave s obavijesti', purpose: 'Dokaz odjave', keep: '30 dana od odjave', action: 'Brisanje',
    sql: `DELETE FROM subscribers WHERE "status"='ODJAVLJENA' AND "unsubscribedAt" < now() - interval '30 days'` },
  { key: 'pretplate-aktivne', data: 'E-mail adresa, izbor obavijesti i privola', purpose: 'Slanje obavijesti', keep: 'Dok je pretplata aktivna', action: 'Ručno' },
  { key: 'push-pretplate', data: 'Adresa za obavijesti u pregledniku (bez imena i e-maila)', purpose: 'Slanje obavijesti u pregledniku', keep: 'Dok je uključena; neaktivne 13 mjeseci se brišu', action: 'Brisanje',
    sql: `DELETE FROM push_subscriptions WHERE COALESCE("lastOkAt","createdAt") < now() - interval '13 months'` },
  { key: 'konsultacije-kontakt', data: 'E-mail podnosioca primjedbe u javnim konsultacijama', purpose: 'Potvrda prijema i link na izvještaj', keep: '90 dana od objave izvještaja', action: 'Anonimizacija',
    sql: `UPDATE consultation_comments m SET "email"=NULL FROM consultations c WHERE c."id"=m."consultationId" AND m."email" IS NOT NULL AND c."reportPublishedAt" < now() - interval '90 days'` },
  { key: 'poslana-posta', data: 'Sadržaj i primalac poslanih automatskih e-mailova', purpose: 'Dostava obavještenja i rješavanje problema sa slanjem', keep: '90 dana', action: 'Brisanje',
    sql: `DELETE FROM mail_outbox WHERE "status" IN ('POSLANO','NEUSPJELO') AND "createdAt" < now() - interval '90 days'` },
  { key: 'eko-prijave-kontakt', data: 'Ime i e-mail podnosioca prijave okolišnog incidenta', purpose: 'Povratna informacija podnosiocu', keep: '12 mjeseci od zatvaranja prijave', action: 'Anonimizacija',
    sql: `UPDATE eco_reports SET "contactName"=NULL, "contactEmail"=NULL WHERE "status" IN ('RIJESENO','ODBACENO') AND "updatedAt" < now() - interval '12 months' AND ("contactName" IS NOT NULL OR "contactEmail" IS NOT NULL)` },
  { key: 'sigurnosne-prijave-kontakt', data: 'Ime i e-mail osobe koja je prijavila sigurnosni propust', purpose: 'Potvrda prijema i dogovor oko otklanjanja propusta', keep: '12 mjeseci od zatvaranja prijave', action: 'Anonimizacija',
    sql: `UPDATE security_incidents SET "reporterName"=NULL, "reporterEmail"=NULL WHERE "closedAt" < now() - interval '12 months' AND ("reporterName" IS NOT NULL OR "reporterEmail" IS NOT NULL)` },
  { key: 'incidenti', data: 'Evidencija sigurnosnih incidenata i povreda ličnih podataka (bez kontakta prijavioca)', purpose: 'Dokaz o povredama i poduzetim mjerama (čl. 35 st. 5 Zakona o zaštiti ličnih podataka)', keep: 'Trajno', action: 'Trajno' },
  { key: 'pretraga-upiti', data: 'Upiti iz pretrage portala (bez podataka o korisniku)', purpose: 'Poboljšanje pretrage', keep: '13 mjeseci', action: 'Brisanje',
    sql: `DELETE FROM search_queries WHERE "day" < now() - interval '13 months'` },
  { key: 'pozivnice', data: 'Link za aktivaciju naloga službenika', purpose: 'Aktivacija naloga', keep: 'Do isteka (72 sata)', action: 'Brisanje',
    sql: `UPDATE users SET "inviteHash"=NULL WHERE "inviteHash" IS NOT NULL AND "inviteExpires" < now()` },
  { key: 'predmeti', data: 'Podaci podnosioca i prilozi u elektronskim zahtjevima i prijavama', purpose: 'Vođenje upravnog i drugog postupka', keep: 'Prema listi kategorija registraturske građe (provjeriti s Ministarstvom)', action: 'Ručno' },
  { key: 'dnevnik', data: 'Dnevnik aktivnosti službenika u CMS-u', purpose: 'Odgovornost i sigurnost', keep: 'Trajno, nepromjenjiv', action: 'Trajno' },
];

/** Javni opis pravila (bez SQL-a) za portal i CMS. */
export const publicRules = () => RULES.map(({ sql: _sql, ...r }) => r);

@Injectable()
export class RetentionScheduler implements OnModuleInit {
  constructor(private db: Db) {}
  onModuleInit() {
    if (process.env.NODE_ENV === 'test') return;
    setInterval(() => {
      const hm = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Europe/Sarajevo' }).format(new Date());
      if (hm.startsWith('03:')) this.run().catch((e) => logJson('error', 'Brisanje po pravilima čuvanja nije uspjelo', { error: e?.message }));
    }, 10 * 60_000).unref();
  }

  /** Jedan prolaz svih automatskih pravila; preskače se ako je pravilo već prošlo u zadnjih 20 sati (osim kad je force). */
  async run(force = false) {
    const out: { rule: string; affected: number; error?: string }[] = [];
    await this.db.system(() => this.db.withLock(727030, async () => {
      for (const r of RULES.filter((x) => x.sql)) {
        if (!force && (await this.db.one(`SELECT 1 FROM privacy_runs WHERE "rule"=$1 AND "error" IS NULL AND "ranAt" > now() - interval '20 hours'`, [r.key]))) continue;
        try {
          const res = await this.db.pool.query(r.sql!);
          out.push({ rule: r.key, affected: res.rowCount ?? 0 });
          await this.db.q(`INSERT INTO privacy_runs ("rule","affected") VALUES ($1,$2)`, [r.key, res.rowCount ?? 0]);
        } catch (e: any) {
          const error = String(e?.message ?? e).slice(0, 300);
          out.push({ rule: r.key, affected: 0, error });
          await this.db.q(`INSERT INTO privacy_runs ("rule","affected","error") VALUES ($1,0,$2)`, [r.key, error]);
          logJson('error', 'Pravilo čuvanja nije izvršeno', { rule: r.key, error });
        }
      }
    }));
    if (out.some((x) => x.affected)) logJson('info', 'Pravila čuvanja izvršena', { results: out.filter((x) => x.affected) });
    return out;
  }
}

@Controller('privacy')
export class PrivacyController {
  @Get('rules')
  rules() {
    return publicRules();
  }
}

@Controller('admin/privacy')
@UseGuards(AuthGuard)
export class PrivacyAdminController {
  constructor(private db: Db, private audit: AuditService, private retention: RetentionScheduler) {}

  @Get()
  @Can('zastita', 'read')
  async overview() {
    const last = await this.db.system(() => this.db.q<{ rule: string; ranAt: string; affected: number; error: string | null }>(
      `SELECT DISTINCT ON ("rule") "rule","ranAt","affected","error" FROM privacy_runs ORDER BY "rule","ranAt" DESC`,
    ));
    const total = await this.db.system(() => this.db.q<{ rule: string; n: number }>(`SELECT "rule", coalesce(sum("affected"),0)::int n FROM privacy_runs WHERE "ranAt" > now() - interval '365 days' GROUP BY 1`));
    const byRule = Object.fromEntries(last.map((l) => [l.rule, l]));
    const yearly = Object.fromEntries(total.map((t) => [t.rule, t.n]));
    return { rules: publicRules().map((r) => ({ ...r, last: byRule[r.key] ?? null, lastYear: yearly[r.key] ?? 0 })) };
  }

  /** Ručno pokretanje svih automatskih pravila (npr. nakon zahtjeva za brisanje). */
  @Post('run')
  @Can('zastita', 'write')
  async runNow(@Req() req: any) {
    const results = await this.retention.run(true);
    await this.audit.log(req, { action: 'Ručno pokrenuo/la pravila čuvanja podataka', entity: 'zastita', entityId: 'pravila', target: `${results.reduce((a, r) => a + r.affected, 0)} zapisa` });
    return { results };
  }

  /**
   * Gdje se pojavljuje e-mail adresa osobe (za zahtjev za uvid ili brisanje). Vraća samo reference, ne sadržaj;
   * svaka pretraga se bilježi u dnevnik, s djelomično skrivenom adresom.
   */
  @Get('lookup')
  @Can('zastita', 'read')
  async lookup(@Query('email') raw: string, @Req() req: any) {
    const email = String(raw ?? '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) throw new BadRequestException('Upišite tačnu e-mail adresu.');
    const [cases, eco, subs, mail, incidents] = await Promise.all([
      this.db.q(`SELECT "id","number","status","createdAt" FROM cases WHERE lower("applicantEmail")=$1 ORDER BY "createdAt" DESC LIMIT 50`, [email]),
      this.db.q(`SELECT "id","code","status","createdAt" FROM eco_reports WHERE lower("contactEmail")=$1 ORDER BY "createdAt" DESC LIMIT 50`, [email]),
      this.db.q(`SELECT "id","status","topics","createdAt" FROM subscribers WHERE "email"=$1`, [email]),
      this.db.count(`SELECT count(*) n FROM mail_outbox WHERE "to"=$1`, [email]),
      this.db.q(`SELECT "id","number","status","createdAt" FROM security_incidents WHERE lower("reporterEmail")=$1 ORDER BY "createdAt" DESC LIMIT 50`, [email]),
    ]);
    await this.audit.log(req, { action: 'Pretražio/la lične podatke po e-mail adresi', entity: 'zastita', entityId: 'pretraga', target: maskEmail(email) });
    return { email: maskEmail(email), cases, ecoReports: eco, subscriptions: subs, mails: mail, securityReports: incidents };
  }
}
