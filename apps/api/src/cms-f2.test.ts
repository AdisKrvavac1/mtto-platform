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
