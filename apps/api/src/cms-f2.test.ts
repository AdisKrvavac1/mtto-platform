import 'reflect-metadata';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanPhotoMeta, publishProblems } from './albums';
import { cleanProfile } from './sectors';

test('foto album: objava traži alt tekst i autora za svaku fotografiju', () => {
  assert.deepEqual(publishProblems([]), ['Album nema fotografija.']);
  assert.equal(publishProblems([{ alt: 'Ptice u trstiku na Hutovom blatu', author: 'MTTO HNK' }]).length, 0);
  assert.match(publishProblems([{ alt: '', author: '' }]).join(' '), /alt.*autora/);
  assert.throws(() => cleanPhotoMeta({ license: 'Moja licenca' }), /licenca/);
  assert.equal(cleanPhotoMeta({ alt: '  Opis  ' }).alt, 'Opis');
});

test('resorni odjeli: profil sektora provjerava e-mail, telefon i djelokrug', () => {
  const p = cleanProfile({ email: 'turizam@mtto.gov.ba', phone: '+387 36 552 498', competences: 'A, B\nA' });
  assert.deepEqual(p.competences, ['A', 'B']);
  assert.throws(() => cleanProfile({ email: 'nije' }), /E-mail/);
  assert.throws(() => cleanProfile({ phone: 'abc' }), /Telefon/);
});

test('prekinuto slanje klijenta nije greška servera', async () => {
  const { isClientAbort } = await import('./observability');
  assert.equal(isClientAbort(new Error('Request aborted')), true);
  assert.equal(isClientAbort(new Error('Unexpected end of form')), true);
  assert.equal(isClientAbort(Object.assign(new Error('x'), { code: 'ECONNRESET' }), { aborted: true }), true);
  assert.equal(isClientAbort(Object.assign(new Error('x'), { code: 'ECONNRESET' }), {}), false);
  assert.equal(isClientAbort(new Error('relation "media" does not exist')), false);
});

test('poziv novom korisniku sadrži link i rok', async () => {
  const { inviteMail } = await import('./users.controller');
  const m = inviteMail('Ana Test', 'https://x/admin/aktivacija#t=abc', false);
  assert.match(m.subject, /CMS/);
  assert.ok(m.text.includes('https://x/admin/aktivacija#t=abc'));
  assert.ok(m.text.startsWith('Poštovani/a Ana Test,'));
  assert.match(inviteMail('A', 'l', true).subject, /Novi link/);
});
