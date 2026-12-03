import 'reflect-metadata';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanComment, phaseOf, publicComment } from './consultations';

test('konsultacije: faza prema rokovima i izvještaju', () => {
  const now = new Date('2026-12-03T10:00:00Z');
  assert.equal(phaseOf({ opensAt: '2026-12-10', closesAt: '2027-01-10', reportPublishedAt: null }, now), 'NAJAVLJENA');
  assert.equal(phaseOf({ opensAt: '2026-11-01', closesAt: '2026-12-31', reportPublishedAt: null }, now), 'OTVORENA');
  assert.equal(phaseOf({ opensAt: '2026-10-01', closesAt: '2026-11-01', reportPublishedAt: null }, now), 'ZATVORENA');
  assert.equal(phaseOf({ opensAt: '2026-10-01', closesAt: '2026-11-01', reportPublishedAt: '2026-11-20' }, now), 'IZVJESTAJ');
});

test('konsultacije: primjedba traži ime, tekst i privolu; e-mail se ne objavljuje', () => {
  const c = cleanComment({ name: 'Udruženje Test', email: 'A@Primjer.ba', text: 'Član 5 treba dopuniti rokom.', consent: true, publishName: false });
  assert.equal(c.email, 'a@primjer.ba');
  assert.throws(() => cleanComment({ name: 'X Y', text: 'Dovoljno dugačak tekst', consent: false }), /saglasnost/);
  assert.throws(() => cleanComment({ name: 'X Y', text: 'kratko', consent: true }), /prekratka/);
  assert.throws(() => cleanComment({ name: 'X Y', email: 'nije-mail', text: 'Dovoljno dugačak tekst', consent: true }), /E-mail/);
  const p = publicComment({ id: '1', name: 'Ana Anić', organization: '', email: 'a@b.ba', publishName: false, text: 't', status: 'PRIHVACENA', response: '', section: '', createdAt: '' });
  assert.equal(p.author, 'Građanin/ka (ime nije objavljeno)');
  assert.equal((p as any).email, undefined);
  assert.equal(publicComment({ name: 'Ana Anić', organization: 'Eko HNK', publishName: true, status: 'ODBIJENA' }).author, 'Ana Anić, Eko HNK');
});
