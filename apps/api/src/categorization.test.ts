import 'reflect-metadata';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanDecision, cleanInspection, registryData, reminderKind, reminderMail, starsLabel } from './categorization';

const now = new Date('2026-12-03T10:00:00Z');

test('kategorizacija: termin pregleda traži vrijeme, mjesto i komisiju', () => {
  const i = cleanInspection({ scheduledAt: '2026-12-10T09:00', location: 'Ulica 1, Neum', members: 'Ana A., Bojan B.\nAna A.' }, now);
  assert.deepEqual(i.members, ['Ana A.', 'Bojan B.']);
  assert.throws(() => cleanInspection({ scheduledAt: 'x', location: 'Neum', members: ['A'] }, now), /datum/);
  assert.throws(() => cleanInspection({ scheduledAt: '2026-11-01T09:00', location: 'Neum', members: ['A'] }, now), /prošlosti/);
  assert.throws(() => cleanInspection({ scheduledAt: '2026-12-10T09:00', location: 'Neum', members: [] }, now), /člana/);
});

test('kategorizacija: rješenje traži kategoriju, broj i ispravan rok važenja', () => {
  const d = cleanDecision({ kategorija: '4', rjesenje: '07-23-1/26', datumRjesenja: '3. 12. 2026.', vrijediDo: '2030-12-03' });
  assert.equal(d.datumRjesenja, '2026-12-03');
  assert.throws(() => cleanDecision({ ...d, kategorija: '6' }), /kategoriju/);
  assert.throws(() => cleanDecision({ ...d, vrijediDo: '2026-12-01' }), /nakon/);
  const r = registryData({ nazivObjekta: 'Vila Test', vrsta: 'Hotel', opcina: 'Neum', adresa: 'Obala 1', jedinice: 10, lezaji: 20 }, d);
  assert.equal(r.naziv, 'Vila Test');
  assert.equal(r.status, 'Važeća');
  assert.equal(r.kategorija, '4');
});

test('kategorizacija: podsjetnik 90 i 30 dana prije, pa istek', () => {
  assert.equal(reminderKind('2027-06-01', '2026-12-03'), null);
  assert.equal(reminderKind('2027-03-01', '2026-12-03'), '90');
  assert.equal(reminderKind('2026-12-31', '2026-12-03'), '30');
  assert.equal(reminderKind('2026-12-03', '2026-12-03'), '30');
  assert.equal(reminderKind('2026-12-02', '2026-12-03'), 'ISTEKLA');
  const m = reminderMail('30', { naziv: 'Vila Test', kategorija: '3', vrijediDo: '2026-12-31', rjesenje: 'X-1' });
  assert.match(m.subject, /ističe/);
  assert.match(m.text, /obrasci\/zahtjev-za-kategorizaciju/);
  assert.equal(starsLabel('1'), '1 zvjezdica');
  assert.equal(starsLabel('3'), '3 zvjezdice');
  assert.equal(starsLabel('5'), '5 zvjezdica');
});
