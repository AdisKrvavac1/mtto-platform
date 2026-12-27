/**
 * Hitne mjere kod sigurnosnog incidenta (F3-05, runbook docs/runbook/incidenti.md). Pokreće se na serveru (Render Shell)
 * ili lokalno uz DATABASE_URL produkcije. Radi i kad je CMS nedostupan ili nalog administratora preuzet.
 *
 *   npm run incident -w apps/api -- stanje [sati]                  prijave, zaključani nalozi, administratori, otvoreni incidenti
 *   npm run incident -w apps/api -- odjavi-sve [institucija]       poništava sve sesije (svi se moraju ponovo prijaviti)
 *   npm run incident -w apps/api -- zakljucaj <email>              deaktivira nalog i odmah ga odjavljuje
 *   npm run incident -w apps/api -- otkljucaj <email>              ponovo aktivira nalog (lozinku zatim promijeniti)
 *   npm run incident -w apps/api -- ponisti-mfa <email>            briše drugi faktor (izgubljen telefon, nema drugog administratora); lozinka ostaje
 *   npm run incident -w apps/api -- u-izradi <institucija> da|ne   portal i CMS samo za administratora platforme (ADR 0039)
 *
 * Svaka radnja se upisuje u dnevnik aktivnosti institucije kao „Skripta za incidente“.
 * Potpuno poništenje svih sesija bez baze: nova vrijednost JWT_SECRET na Renderu i redeploy.
 */
import { AuditService } from './audit';
import { Db } from './db';

const ACTOR = { name: 'Skripta za incidente (server)' };

async function main() {
  const [cmd, a1, a2] = process.argv.slice(2);
  const db = new Db();
  const audit = new AuditService(db);
  const log = (tenantId: string, action: string, target = '') => audit.log(null, { action, entity: 'incident', entityId: 'skripta', target, tenantId }, ACTOR);
  await db.system(async () => {
    if (cmd === 'stanje') {
      const h = Math.min(720, Math.max(1, Number(a1) || 24));
      const logins = await db.q<{ tenantId: string; userName: string; action: string; ip: string | null; createdAt: Date }>(
        `SELECT "tenantId","userName","action","ip","createdAt" FROM audit_log WHERE ("action" LIKE 'Prijava u CMS%' OR "action" LIKE 'Nalog zaključan%') AND "createdAt" > now() - make_interval(hours => $1) ORDER BY "createdAt" DESC LIMIT 200`, [h]);
      const locked = await db.q<{ email: string; tenantId: string; lockedUntil: Date | null; active: boolean }>(`SELECT "email","tenantId","lockedUntil","active" FROM users WHERE "lockedUntil" > now() ORDER BY "tenantId","email"`);
      const admins = await db.q<{ email: string; tenantId: string; platformAdmin: boolean; mfaEnabled: boolean; lastLoginAt: Date | null }>(
        `SELECT "email","tenantId","platformAdmin","mfaEnabled","lastLoginAt" FROM users WHERE "active" AND ("role"='ADMIN' OR "platformAdmin") ORDER BY "tenantId","email"`);
      const open = await db.q<{ tenantId: string; number: string; status: string; severity: string | null; personalData: boolean; title: string }>(
        `SELECT "tenantId","number","status","severity","personalData","title" FROM security_incidents WHERE "status" NOT IN ('ZATVORENO','ODBACENO') ORDER BY "createdAt" DESC`);
      const maint = await db.q<{ id: string }>(`SELECT "id" FROM tenants WHERE "maintenance"`);
      const t = (d: Date | null) => (d ? new Date(d).toLocaleString('bs-BA', { timeZone: 'Europe/Sarajevo' }) : '—');
      console.log(`Prijave i zaključavanja u zadnjih ${h} h (${logins.length}):`);
      for (const l of logins) console.log(`  ${t(l.createdAt)}  [${l.tenantId}] ${l.userName}: ${l.action}${l.ip ? ` (${l.ip})` : ''}`);
      console.log(`\nTrenutno zaključani nalozi (${locked.length}):`);
      for (const u of locked) console.log(`  [${u.tenantId}] ${u.email} do ${t(u.lockedUntil)}`);
      console.log(`\nAktivni administratori (${admins.length}):`);
      for (const u of admins) console.log(`  [${u.tenantId}] ${u.email}${u.platformAdmin ? ' · administrator platforme' : ''}${u.mfaEnabled ? '' : ' · BEZ MFA'} · zadnja prijava ${t(u.lastLoginAt)}`);
      console.log(`\nOtvoreni incidenti (${open.length}):`);
      for (const i of open) console.log(`  [${i.tenantId}] ${i.number} ${i.status}${i.severity ? ` · ${i.severity}` : ''}${i.personalData ? ' · LIČNI PODACI' : ''} · ${i.title}`);
      console.log(`\n„U izradi“ uključeno: ${maint.length ? maint.map((m) => m.id).join(', ') : 'nigdje'}`);
    } else if (cmd === 'odjavi-sve') {
      const tenant = a1 ? String(a1).trim() : null;
      const r = await db.q<{ tenantId: string }>(`UPDATE users SET "sessionVersion"="sessionVersion"+1 WHERE ($1::text IS NULL OR "tenantId"=$1) RETURNING "tenantId"`, [tenant]);
      if (!r.length) throw new Error(tenant ? `Institucija ${tenant} nema korisnika.` : 'Nema korisnika.');
      const per = r.reduce<Record<string, number>>((m, x) => ({ ...m, [x.tenantId]: (m[x.tenantId] ?? 0) + 1 }), {});
      for (const [tid, n] of Object.entries(per)) await log(tid, 'Hitna mjera: poništene sve sesije', `${n} korisnika`);
      console.log(`Poništene sesije: ${Object.entries(per).map(([k, v]) => `${k} (${v})`).join(', ')}. Svi se moraju ponovo prijaviti.`);
    } else if (cmd === 'zakljucaj' || cmd === 'otkljucaj') {
      const email = String(a1 ?? '').trim().toLowerCase();
      if (!email) throw new Error('Navedite e-mail korisnika.');
      const lock = cmd === 'zakljucaj';
      const r = await db.q<{ email: string; tenantId: string }>(lock
        ? `UPDATE users SET "active"=false, "sessionVersion"="sessionVersion"+1 WHERE lower("email")=$1 RETURNING "email","tenantId"`
        : `UPDATE users SET "active"=true, "failedLogins"=0, "lockedUntil"=NULL, "sessionVersion"="sessionVersion"+1 WHERE lower("email")=$1 RETURNING "email","tenantId"`, [email]);
      if (!r.length) throw new Error(`Korisnik ${email} ne postoji.`);
      for (const u of r) await log(u.tenantId, lock ? 'Hitna mjera: nalog deaktiviran i odjavljen' : 'Hitna mjera: nalog ponovo aktiviran', u.email);
      console.log(lock ? `Deaktiviran i odjavljen: ${r.map((u) => `${u.email} (${u.tenantId})`).join(', ')}.`
        : `Ponovo aktiviran: ${r.map((u) => `${u.email} (${u.tenantId})`).join(', ')}. Ako je nalog bio preuzet, administrator mu šalje novi link za aktivaciju (nova lozinka i MFA).`);
    } else if (cmd === 'ponisti-mfa') {
      const email = String(a1 ?? '').trim().toLowerCase();
      if (!email) throw new Error('Navedite e-mail korisnika.');
      const r = await db.q<{ email: string; tenantId: string }>(
        `UPDATE users SET "mfaEnabled"=false, "mfaSecret"=NULL, "mfaPendingSecret"=NULL, "mfaLastStep"=0, "mfaRecovery"='[]'::jsonb,
          "failedLogins"=0, "lockedUntil"=NULL, "sessionVersion"="sessionVersion"+1 WHERE lower("email")=$1 RETURNING "email","tenantId"`, [email]);
      if (!r.length) throw new Error(`Korisnik ${email} ne postoji.`);
      for (const u of r) await log(u.tenantId, 'Hitna mjera: poništen drugi faktor (MFA)', u.email);
      console.log(`Poništen drugi faktor: ${r.map((u) => `${u.email} (${u.tenantId})`).join(', ')}. Lozinka je ista. Odmah se prijavite i ponovo uključite dvofaktorsku prijavu; do tada nalog štiti samo lozinka.`);
    } else if (cmd === 'u-izradi') {
      const tenant = String(a1 ?? '').trim();
      if (!tenant || !['da', 'ne'].includes(String(a2))) throw new Error('Upotreba: u-izradi <institucija> da|ne');
      const r = await db.q(`UPDATE tenants SET "maintenance"=$2 WHERE "id"=$1 RETURNING "id"`, [tenant, a2 === 'da']);
      if (!r.length) throw new Error(`Institucija ${tenant} ne postoji.`);
      await log(tenant, a2 === 'da' ? 'Hitna mjera: uključen režim „U izradi“' : 'Isključen režim „U izradi“');
      console.log(`„U izradi“ za ${tenant}: ${a2 === 'da' ? 'uključeno' : 'isključeno'}. Primjenjuje se najkasnije za 60 sekundi.`);
    } else {
      console.log('Upotreba: incident stanje [sati] | odjavi-sve [institucija] | zakljucaj <email> | otkljucaj <email> | ponisti-mfa <email> | u-izradi <institucija> da|ne');
      process.exitCode = 1;
    }
  });
}

main().then(() => process.exit(process.exitCode ?? 0), (e) => { console.error(e?.message ?? e); process.exit(1); });
