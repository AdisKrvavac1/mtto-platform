/**
 * Administrator platforme i demo institucija (ADR 0037). Ne radi se iz CMS-a, nego ovom skriptom na serveru:
 *   npm run platform-admin -w apps/api -- grant <email>    dodjela (korisnik mora postojati)
 *   npm run platform-admin -w apps/api -- revoke <email>   oduzimanje
 *   npm run platform-admin -w apps/api -- list             ko je administrator platforme
 *   npm run platform-admin -w apps/api -- demo             demo institucija "demo" (jasno označena, bez domene)
 */
import { Db, id } from './db';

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
      // pilot resornog modula (ADR 0038): red vožnje s demo linijama (izmišljen prijevoznik, jasno označeno)
      await db.q(`INSERT INTO tenant_features ("tenantId","feature","enabled","updatedBy") VALUES ('demo','promet',true,'platform-admin demo') ON CONFLICT ("tenantId","feature") DO UPDATE SET "enabled"=true`);
      const demoLines = [
        { code: 'D1', name: 'Mostar – Čapljina – Metković (DEMO)', kind: 'medjugradski',
          stops: [{ name: 'Mostar AS', min: 0 }, { name: 'Buna', min: 15 }, { name: 'Žitomislići', min: 25 }, { name: 'Čapljina', min: 40 }, { name: 'Metković', min: 55 }],
          departures: [{ time: '06:00', days: 'R' }, { time: '07:30', days: 'RS' }, { time: '10:15', days: 'RSN' }, { time: '14:00', days: 'R' }, { time: '16:30', days: 'RSN' }, { time: '20:45', days: 'RS' }] },
        { code: 'D2', name: 'Mostar – Jablanica – Konjic (DEMO)', kind: 'medjugradski',
          stops: [{ name: 'Mostar AS', min: 0 }, { name: 'Raštani', min: 12 }, { name: 'Jablanica', min: 45 }, { name: 'Konjic', min: 75 }],
          departures: [{ time: '05:45', days: 'R' }, { time: '09:00', days: 'RSN' }, { time: '13:30', days: 'RS' }, { time: '17:15', days: 'RSN' }] },
      ];
      for (const l of demoLines) {
        await db.q(`DELETE FROM transport_lines WHERE "tenantId"='demo' AND "code"=$1 AND "demo"`, [l.code]);
        await db.q(`INSERT INTO transport_lines ("id","tenantId","code","name","carrier","kind","stops","departures","note","published","demo") VALUES ($1,'demo',$2,$3,'Prijevoznik (DEMO)',$4,$5,$6,'Demo podaci za prezentaciju: linije, vremena i prijevoznik nisu stvarni.',true,true)`,
          [id(), l.code, l.name, l.kind, JSON.stringify(l.stops), JSON.stringify(l.departures)]);
      }
      console.log('Demo institucija "demo" postoji. Uključen pilot modul Red vožnje s 2 demo linije; ostali resorni moduli isključeni.');
    } else {
      console.log('Upotreba: platform-admin grant|revoke <email> | list | demo');
      process.exitCode = 1;
    }
  });
}

main().then(() => process.exit(process.exitCode ?? 0), (e) => { console.error(e?.message ?? e); process.exit(1); });
