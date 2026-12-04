import 'reflect-metadata';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { maintenanceError, openPath } from './maintenance';
import { isMaintenance } from './observability';
import { ServiceUnavailableException } from '@nestjs/common';

test('u izradi: otvorene putanje', () => {
  for (const p of ['/health', '/tenant', '/auth/login', '/auth/mfa/verify', '/auth/logout', '/csp-report']) assert.ok(openPath(p), p);
  for (const p of ['/posts', '/auth/me', '/admin/users', '/transport/lines', '/healthz', '/tenants']) assert.ok(!openPath(p), p);
});

test('u izradi: posjetilac dobija 503, otvorene putanje prolaze, isključeno radi normalno', { skip: !process.env.DATABASE_URL }, async () => {
  const { Db, withTenant } = await import('./db');
  const { JwtService } = await import('@nestjs/jwt');
  const { MaintenanceGuard } = await import('./maintenance');
  const { forgetTenants } = await import('./tenant');
  const db = new Db();
  const D = 'test-u-izradi';
  const ctx = (path: string) => ({ getType: () => 'http', switchToHttp: () => ({ getRequest: () => ({ path, headers: {}, method: 'GET' }) }) }) as any;
  const g = new MaintenanceGuard(db, new JwtService({ secret: 'test' }));
  try {
    await db.system(() => db.q(`INSERT INTO tenants ("id","name","shortName","maintenance") VALUES ($1,'U izradi (test)','T',true) ON CONFLICT ("id") DO UPDATE SET "maintenance"=true, "active"=true, "deletedAt"=NULL`, [D]));
    forgetTenants();
    await withTenant(D, async () => {
      await assert.rejects(g.canActivate(ctx('/posts')), (e: any) => e.getStatus() === 503 && e.getResponse().code === 'MAINTENANCE');
      assert.equal(await g.canActivate(ctx('/health')), true);
      assert.equal(await g.canActivate(ctx('/tenant')), true);
    });
    assert.equal(await withTenant('mtto', () => g.canActivate(ctx('/posts'))), true, 'druga institucija radi normalno');
    await db.system(() => db.q(`UPDATE tenants SET "maintenance"=false WHERE "id"=$1`, [D]));
    forgetTenants();
    assert.equal(await withTenant(D, () => g.canActivate(ctx('/posts'))), true);
  } finally {
    await db.system(() => db.q(`DELETE FROM tenants WHERE "id"=$1`, [D]));
    forgetTenants();
  }
});

test('u izradi: 503 MAINTENANCE ne ide u Sentry, ostali 503 idu', () => {
  assert.ok(isMaintenance(maintenanceError()));
  assert.ok(!isMaintenance(new ServiceUnavailableException('Baza nije dostupna')));
  assert.ok(!isMaintenance(new Error('x')));
});
