import 'reflect-metadata';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizePrefs } from './notify';
import { change } from './overview';

test('obavještenja: postavke i stari oblik', () => {
  const p = normalizePrefs({ kalendar: false, obavijesti: { push: true }, nepoznato: { email: false } });
  assert.deepEqual(p.kalendar, { email: false, push: false });
  assert.deepEqual(p.obavijesti, { email: true, push: true });
  assert.deepEqual(p.rokovi, { email: true, push: false });
  assert.equal((p as any).nepoznato, undefined);
  assert.deepEqual(normalizePrefs(null).predmeti, { email: true, push: false });
});

test('kontrolna ploča: promjena prema prethodnom periodu', () => {
  assert.equal(change(15, 10), 50);
  assert.equal(change(5, 10), -50);
  assert.equal(change(3, 0), null, 'bez osnove za poređenje');
  assert.equal(change(0, 0), 0);
});
