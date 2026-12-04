import 'reflect-metadata';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FEATURES, FEATURE_KEY, changeProblem, effectiveFeatures, featureOfModule } from './catalog';
import { MODULES, permissionsFor } from './rbac';
import { ChecklistsController, MarketController, PublicChecklistsController } from './trade';
import { ProtectedAreasAdminController, ProtectedAreasController } from './environment';
import { CategorizationController } from './categorization';
import { InspectionResultsController } from './inspection';
import { RiskController } from './risk';
import { PublicCallsController } from './calls.controller';
import { cleanDomains, cleanTheme, platformAdminEmails } from './platform';

test('katalog: svaki modul prava pripada tačno jednom modulu kataloga, zavisnosti postoje', () => {
  for (const m of MODULES) assert.equal(FEATURES.filter((f) => f.modules.includes(m)).length, 1, m);
  const keys = new Set(FEATURES.map((f) => f.key));
  for (const f of FEATURES) for (const d of f.requires) assert.ok(keys.has(d), `${f.key} → ${d}`);
  assert.equal(featureOfModule('eko'), 'okolis');
  assert.equal(featureOfModule('korisnici'), 'jezgro');
});

test('katalog: zadano za novu instituciju — jezgro i zajednički, bez resornih i konektora', () => {
  const s = effectiveFeatures([]);
  assert.ok(s.has('jezgro') && s.has('objave') && s.has('predmeti'));
  assert.ok(!s.has('okolis') && !s.has('trgovina') && !s.has('firms') && !s.has('uvoz'));
});

test('katalog: jezgro se ne isključuje, modul bez zavisnosti se ne računa', () => {
  const s = effectiveFeatures([{ feature: 'jezgro', enabled: false }, { feature: 'trgovina', enabled: true }, { feature: 'registri', enabled: false }]);
  assert.ok(s.has('jezgro'), 'jezgro ostaje');
  assert.ok(!s.has('trgovina'), 'trgovina bez registara nije uključena');
  assert.ok(effectiveFeatures([{ feature: 'trgovina', enabled: true }]).has('trgovina'));
  assert.ok(!effectiveFeatures([{ feature: 'nepoznat', enabled: true }]).has('nepoznat'));
});

test('katalog: provjera izmjene traži zavisnosti i čuva module koji zavise', () => {
  const base = effectiveFeatures([]);
  assert.match(changeProblem(base, 'jezgro', false)!, /Jezgro/);
  assert.match(changeProblem(base, 'firms', true)!, /Okoliš/, 'konektor traži resorni modul');
  assert.equal(changeProblem(base, 'okolis', true), null);
  const withEnv = effectiveFeatures([{ feature: 'okolis', enabled: true }, { feature: 'firms', enabled: true }]);
  assert.match(changeProblem(withEnv, 'okolis', false)!, /NASA FIRMS/);
  assert.match(changeProblem(withEnv, 'registri', false)!, /Okoliš/);
  assert.equal(changeProblem(withEnv, 'firms', false), null);
});

test('katalog: prava u sučelju skrivaju isključene module', () => {
  const p = permissionsFor('ADMIN', [], effectiveFeatures([{ feature: 'pozivi', enabled: false }]));
  assert.equal(p.pozivi, undefined);
  assert.ok(p.objave?.includes('publish'));
  assert.equal(p.eko, undefined, 'okoliš je resorni, zadano isključen');
  assert.ok(permissionsFor('ADMIN', [], effectiveFeatures([{ feature: 'okolis', enabled: true }])).eko);
});

test('katalog: resorne i javne rute su označene modulom', () => {
  const marks: [Function, string][] = [[ChecklistsController, 'trgovina'], [PublicChecklistsController, 'trgovina'], [MarketController, 'trgovina'],
    [ProtectedAreasController, 'okolis'], [ProtectedAreasAdminController, 'okolis'], [RiskController, 'okolis'],
    [CategorizationController, 'inspekcija'], [InspectionResultsController, 'inspekcija'], [PublicCallsController, 'pozivi']];
  for (const [C, k] of marks) assert.equal(Reflect.getMetadata(FEATURE_KEY, C), k, C.name);
});

test('institucije: domene i tema se provjeravaju', () => {
  assert.deepEqual(cleanDomains(['https://MPSV.hnzk.ba/', 'mpsv.hnzk.ba', 'localhost']), ['mpsv.hnzk.ba', 'localhost']);
  assert.throws(() => cleanDomains(['ne valja']), /Neispravna domena/);
  assert.throws(() => cleanDomains('x'), /lista/);
  assert.deepEqual(cleanTheme({ logo: '/media/logo.svg', cmsAccent: 'zelena' }, { portalBrand: 'blue' }), { portalBrand: 'blue', logo: '/media/logo.svg', cmsAccent: 'zelena' });
  assert.deepEqual(cleanTheme({ logo: '', cmsAccent: '' }, { logo: '/a.svg', cmsAccent: 'plava' }), {});
  assert.throws(() => cleanTheme({ logo: 'javascript:alert(1)' }), /Logo/);
  assert.throws(() => cleanTheme({ cmsAccent: 'roza' }), /boja/);
});

/** Dvije institucije u bazi: moduli i podaci jedne ne utiču na drugu; isključivanje ne briše podatke. */
test('katalog u bazi: moduli po instituciji, izolacija, demo oznaka', { skip: !process.env.DATABASE_URL }, async () => {
  const { Db, withTenant, id } = await import('./db');
  const { tenantFeatures, forgetFeatures } = await import('./catalog');
  const db = new Db();
  const D = 'test-demo-katalog';
  try {
    await db.system(() => db.q(`INSERT INTO tenants ("id","name","shortName","demo") VALUES ($1,'Demo (DEMO)','DEMO',true) ON CONFLICT DO NOTHING`, [D]));
    const demo = await db.system(() => db.one<{ demo: boolean }>(`SELECT "demo" FROM tenants WHERE "id"=$1`, [D]));
    assert.equal(demo?.demo, true, 'demo institucija je označena');

    // MTTO dobija sve što je imao prije kataloga (migracija 0036)
    forgetFeatures();
    const mtto = await tenantFeatures(db, 'mtto');
    for (const k of ['okolis', 'trgovina', 'inspekcija', 'firms', 'uvoz', 'objave', 'pozivi']) assert.ok(mtto.has(k), `mtto: ${k}`);

    // demo: zadano, pa pozivi isključeni samo za demo
    assert.ok(!(await tenantFeatures(db, D)).has('okolis'));
    const callId = id();
    await withTenant(D, () => db.q(`INSERT INTO tenant_features ("tenantId","feature","enabled") VALUES ($1,'pozivi',false)`, [D]));
    await withTenant(D, () => db.insert('posts', { id: callId, slug: 'demo-objava', title: 'Demo objava (DEMO)', body: 'x', status: 'NACRT', type: 'VIJEST', category: 'Opće' }));
    forgetFeatures();
    assert.ok(!(await tenantFeatures(db, D)).has('pozivi'), 'demo: pozivi isključeni');
    assert.ok((await tenantFeatures(db, 'mtto')).has('pozivi'), 'mtto: pozivi i dalje uključeni');

    // RLS: institucija ne vidi ni ne mijenja tuđe postavke modula
    const seen = await withTenant('mtto', () => db.q(`SELECT "feature" FROM tenant_features WHERE "tenantId"=$1`, [D]));
    assert.equal(seen.length, 0, 'mtto ne vidi module demo institucije');
    await assert.rejects(withTenant('mtto', () => db.q(`INSERT INTO tenant_features ("tenantId","feature","enabled") VALUES ($1,'okolis',true)`, [D])), /row-level/);

    // isključivanje ne briše podatke
    await withTenant(D, () => db.q(`UPDATE tenant_features SET "enabled"=false WHERE "tenantId"=$1`, [D]));
    const kept = await withTenant(D, () => db.q(`SELECT "id" FROM posts WHERE "id"=$1`, [callId]));
    assert.equal(kept.length, 1);
  } finally {
    await db.system(async () => {
      await db.q(`DELETE FROM posts WHERE "tenantId"=$1`, [D]);
      await db.q(`DELETE FROM tenant_features WHERE "tenantId"=$1`, [D]);
      await db.q(`DELETE FROM tenants WHERE "id"=$1`, [D]);
    });
    forgetFeatures();
  }
});

test('administrator platforme iz env: lista e-mailova', () => {
  assert.deepEqual(platformAdminEmails(' A@B.ba, a@b.ba;c@d.com  nije-email '), ['a@b.ba', 'c@d.com']);
  assert.deepEqual(platformAdminEmails(''), []);
  assert.deepEqual(platformAdminEmails(undefined), []);
});

test('brisanje demo institucije: podaci obrisani, MTTO netaknut, zapis ostaje zbog dnevnika', { skip: !process.env.DATABASE_URL }, async () => {
  const { Db, withTenant, id } = await import('./db');
  const { deleteTenantData } = await import('./platform');
  const db = new Db();
  const D = 'test-brisanje';
  const mttoBefore = await db.system(() => db.one<{ n: number }>(`SELECT count(*)::int n FROM posts WHERE "tenantId"='mtto'`));
  await db.system(() => db.q(`INSERT INTO tenants ("id","name","shortName","demo","domains") VALUES ($1,'Brisanje (DEMO)','DEMO',true,'{brisanje.test}') ON CONFLICT ("id") DO UPDATE SET "deletedAt"=NULL`, [D]));
  const pid = id();
  await withTenant(D, async () => {
    await db.insert('posts', { id: pid, slug: 'za-brisanje', title: 'Za brisanje (DEMO)', body: 'x', status: 'NACRT', type: 'VIJEST', category: 'Opće' });
    await db.q(`INSERT INTO tenant_features ("tenantId","feature","enabled") VALUES ($1,'promet',true)`, [D]);
    await db.q(`INSERT INTO transport_lines ("id","code","name","stops","departures","demo") VALUES ($1,'T1','Test (DEMO)','[]','[]',true)`, [id()]);
    await db.q(`INSERT INTO audit_log ("id","userName","action","entity","entityId","target") VALUES ($1,'test','test','test','x','x')`, [id()]);
  });
  const counts = await deleteTenantData(db, D, 'test');
  assert.ok(counts.posts >= 1 && counts.tenant_features === 1 && counts.transport_lines === 1, JSON.stringify(counts));
  const left = await db.system(() => db.one<{ p: number; a: number; t: any }>(`SELECT (SELECT count(*)::int FROM posts WHERE "tenantId"=$1) p, (SELECT count(*)::int FROM audit_log WHERE "tenantId"=$1) a, (SELECT row_to_json(x) FROM (SELECT "deletedAt","active","domains" FROM tenants WHERE "id"=$1) x) t`, [D]));
  assert.equal(left!.p, 0);
  assert.ok(left!.a >= 1, 'dnevnik ostaje');
  assert.ok(left!.t.deletedAt && !left!.t.active && left!.t.domains.length === 0, 'zapis institucije označen kao obrisan');
  const mttoAfter = await db.system(() => db.one<{ n: number }>(`SELECT count(*)::int n FROM posts WHERE "tenantId"='mtto'`));
  assert.equal(mttoAfter!.n, mttoBefore!.n, 'MTTO netaknut');
});
