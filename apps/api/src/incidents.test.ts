import 'reflect-metadata';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { agencyDeadline, agencyNotice, cleanPatch, cleanReport } from './incidents';

test('incidenti: javna prijava traži opis, kontakt nije obavezan', () => {
  const r = cleanReport({ description: 'XSS u pretrazi: /pretraga?q=<svg onload=alert(1)> izvrši skriptu u pregledniku.', email: ' Ana@Primjer.BA ', consent: true });
  assert.equal(r.reporterEmail, 'ana@primjer.ba');
  assert.equal(r.reporterName, null);
  assert.match(r.title, /^XSS u pretrazi/);
  assert.throws(() => cleanReport({ description: 'kratko' }), /najmanje 30/);
  assert.throws(() => cleanReport({ description: 'x'.repeat(40), email: 'a@b.ba' }), /saglasnost/, 'kontakt traži privolu');
  assert.throws(() => cleanReport({ description: 'x'.repeat(40), email: 'nije-mail', consent: true }), /E-mail/);
  assert.throws(() => cleanReport({ description: 'x'.repeat(40), url: 'javascript:alert(1)' }), /Adresa/);
  assert.equal(cleanReport({ description: 'x'.repeat(40), url: '/admin/prijava' }).affectedUrl, '/admin/prijava');
});

test('incidenti: rok od 72 sata za Agenciju samo kod povrede ličnih podataka', () => {
  const now = new Date('2026-12-07T12:00:00Z');
  const base = { detectedAt: '2026-12-06T12:00:00Z', agencyNotifiedAt: null, agencyNotRequired: null };
  assert.equal(agencyDeadline({ ...base, personalData: false }, now), null);
  const d = agencyDeadline({ ...base, personalData: true }, now)!;
  assert.equal(d.due, '2026-12-09T12:00:00.000Z');
  assert.equal(d.hoursLeft, 48);
  assert.equal(d.overdue, false);
  assert.equal(agencyDeadline({ ...base, personalData: true }, new Date('2026-12-10T00:00:00Z'))!.overdue, true);
  assert.equal(agencyDeadline({ ...base, personalData: true, agencyNotifiedAt: '2026-12-07T09:00:00Z' }, now), null, 'obaviješteno');
  assert.equal(agencyDeadline({ ...base, personalData: true, agencyNotRequired: 'Podaci šifrirani, ključ nije izložen.' }, now), null, 'upisan razlog');
});

test('incidenti: izmjena provjerava vrijednosti i zatvaranje', () => {
  const p = cleanPatch({ status: 'ZATVORENO', severity: 'VISOKO', personalData: 'true', affectedSubjects: '12', unknown: 'x' }, { status: 'RIJESENO' });
  assert.equal(p.status, 'ZATVORENO');
  assert.ok(p.closedAt);
  assert.equal(p.personalData, true);
  assert.equal(p.affectedSubjects, 12);
  assert.equal('unknown' in p, false);
  assert.equal(cleanPatch({ status: 'ANALIZA' }, { status: 'ZATVORENO' }).closedAt, null, 'ponovo otvoren');
  assert.throws(() => cleanPatch({ severity: 'GROZNO' }, null), /težina/);
  assert.throws(() => cleanPatch({ affectedRecords: -1 }, null), /pozitivan/);
  assert.throws(() => cleanPatch({ detectedAt: '2099-01-01' }, null), /budućnosti/);
  assert.throws(() => cleanPatch({ title: 'ab' }, null), /Naslov/);
});

test('incidenti: nacrt obavještenja Agenciji ima sadržaj iz čl. 35 st. 3', () => {
  const r: any = { number: 'INC-2026-001', detectedAt: new Date(Date.now() - 3_600_000).toISOString(), description: 'Javno dostupan izvoz pretplatnika.', category: 'CURENJE_PODATAKA',
    affectedSubjects: 120, affectedRecords: null, consequences: '', measures: 'Link uklonjen, ključ zamijenjen.', personalData: true, agencyNotifiedAt: null, agencyNotRequired: null };
  const t = agencyNotice(r, 'Ministarstvo (test)', '');
  for (const s of ['a) Priroda povrede', 'b) Kontakt', 'c) Vjerovatne posljedice', 'd) Poduzete i predložene mjere', 'oko 120', '[približan broj zapisa]', 'Link uklonjen', 'provjeriti s Ministarstvom']) assert.ok(t.includes(s), s);
  assert.ok(!t.includes('Razlog kašnjenja'));
  // nakon isteka 72 h nacrt mora tražiti razlog kašnjenja
  assert.ok(agencyNotice({ ...r, detectedAt: new Date(Date.now() - 73 * 3_600_000).toISOString() }, 'Ministarstvo (test)', '').includes('Razlog kašnjenja'));
});

test('incidenti: javna prijava, broj i obavještenje administratora', { skip: !process.env.DATABASE_URL }, async () => {
  const { Db, withTenant } = await import('./db');
  const { PublicSecurityReportsController, IncidentsAdminController } = await import('./incidents');
  const { AuditService } = await import('./audit');
  const db = new Db();
  process.env.ALTCHA_ENABLED = 'false';
  try {
    await withTenant('mtto', async () => {
      const c = new PublicSecurityReportsController(db);
      const a = await c.report({ description: 'Test prijava propusta iz automatskog testa, ništa stvarno.', title: 'TEST incidenti' });
      const b = await c.report({ description: 'Druga test prijava propusta iz automatskog testa, ništa stvarno.', title: 'TEST incidenti' });
      assert.match(a.number!, /^INC-\d{4}-\d{3}$/);
      assert.notEqual(a.number, b.number);
      assert.deepEqual(await c.report({ website: 'bot', description: 'x' }), { ok: true }, 'zamka za botove');
      const adm = new IncidentsAdminController(db, new AuditService(db));
      const req = { user: { sub: null, name: 'Test' }, headers: {} };
      const row = await db.one<any>(`SELECT "id" FROM security_incidents WHERE "number"=$1`, [a.number]);
      const r: any = await adm.patch(row.id, { status: 'ANALIZA', personalData: true }, req);
      assert.equal(r.status, 'ANALIZA');
      assert.ok(r.deadline && !r.deadline.overdue);
      assert.ok(r.notice.includes(a.number!));
      assert.ok(r.timeline.some((e: any) => e.text === 'Status: U analizi'));
    });
  } finally {
    await db.system(() => db.q(`DELETE FROM security_incidents WHERE "title"='TEST incidenti'`));
    await db.system(() => db.q(`DELETE FROM user_notifications WHERE "kind"='sigurnost' AND "body"='TEST incidenti'`));
    await db.pool.end();
  }
});
