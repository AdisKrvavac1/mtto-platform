/**
 * Administrator platforme i demo institucija (ADR 0037). Ne radi se iz CMS-a, nego ovom skriptom na serveru:
 *   npm run platform-admin -w apps/api -- grant <email>    dodjela (korisnik mora postojati)
 *   npm run platform-admin -w apps/api -- revoke <email>   oduzimanje
 *   npm run platform-admin -w apps/api -- list             ko je administrator platforme
 *   npm run platform-admin -w apps/api -- demo             demo institucija "demo" (jasno označena, bez domene)
 */
import { Db } from './db';

async function main() {
  const [cmd, arg] = process.argv.slice(2);
  const db = new Db();
  await db.system(async () => {
    if (cmd === 'grant' || cmd === 'revoke') {
      const email = String(arg ?? '').trim().toLowerCase();
      if (!email) throw new Error('Navedite e-mail korisnika.');
      const r = await db.q<{ email: string; tenantId: string }>(`UPDATE users SET "platformAdmin"=$2, "sessionVersion"="sessionVersion"+1 WHERE lower("email")=$1 RETURNING "email","tenantId"`, [email, cmd === 'grant']);
      if (!r.length) throw new Error(`Korisnik ${email} ne postoji.`);
      console.log(`${cmd === 'grant' ? 'Dodijeljeno' : 'Oduzeto'}: ${r[0].email} (${r[0].tenantId}). Korisnik se mora ponovo prijaviti.`);
    } else if (cmd === 'list') {
      const r = await db.q<{ email: string; tenantId: string }>(`SELECT "email","tenantId" FROM users WHERE "platformAdmin" ORDER BY "email"`);
      console.log(r.length ? r.map((x) => `${x.email} (${x.tenantId})`).join('\n') : 'Nema administratora platforme.');
    } else if (cmd === 'demo') {
      await db.q(`INSERT INTO tenants ("id","name","shortName","domains","theme","demo") VALUES ('demo','Demo ministarstvo (DEMO)','DEMO','{}', '{"portalBrand":"blue","cmsAccent":"zelena"}', true) ON CONFLICT ("id") DO UPDATE SET "demo"=true`);
      console.log('Demo institucija "demo" postoji. Moduli: zadani iz kataloga (resorni isključeni).');
    } else {
      console.log('Upotreba: platform-admin grant|revoke <email> | list | demo');
      process.exitCode = 1;
    }
  });
}

main().then(() => process.exit(process.exitCode ?? 0), (e) => { console.error(e?.message ?? e); process.exit(1); });
