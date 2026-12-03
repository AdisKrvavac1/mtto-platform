import 'reflect-metadata';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aggregate, MIN_GROUP } from './inspection';
import { cleanUsage } from './trade';

test('rezultati nadzora: zbir, stopa i izvršenje plana', () => {
  const rows = [
    { godina: 2026, podrucje: 'Radno vrijeme', inspekcija: 'Tržišna', nadzora: 40, subjekataNepravilnosti: 10, prekrsajnihNaloga: 8, iznosKazni: 9000 },
    { godina: 2026, podrucje: 'Radno vrijeme', inspekcija: 'Tržišna', nadzora: 10, subjekataNepravilnosti: 2, prekrsajnihNaloga: 1, iznosKazni: 500 },
    { godina: 2026, podrucje: 'Isticanje cijena', inspekcija: 'Tržišna', nadzora: 2, subjekataNepravilnosti: 1, prekrsajnihNaloga: 1, iznosKazni: 300 },
  ];
  const plan = [{ godina: 2026, podrucje: 'Radno vrijeme', inspekcija: 'Tržišna', planirano: 100 }];
  const g = aggregate(rows, plan, (r) => r.podrucje);
  const rv = g.find((x) => x.key === 'Radno vrijeme')!;
  assert.equal(rv.nadzora, 50); assert.equal(rv.nepravilnosti, 12); assert.equal(rv.stopa, 24); assert.equal(rv.izvrsenje, 50); assert.equal(rv.kazne, 9500);
  const ic = g.find((x) => x.key === 'Isticanje cijena')!;
  assert.ok(ic.nadzora! < MIN_GROUP); assert.equal(ic.suppressed, true); assert.equal(ic.nepravilnosti, null); assert.equal(ic.kazne, null);
  const total = aggregate(rows, plan, () => 'ukupno')[0];
  assert.equal(total.nadzora, 52); assert.equal(total.nepravilnosti, 13);
});

test('kontrolne liste: namjena samoprocjena i/ili inspekcija', () => {
  assert.deepEqual(cleanUsage(['INSPEKCIJA', 'INSPEKCIJA', 'X']), ['INSPEKCIJA']);
  assert.throws(() => cleanUsage([]), /samoprocjena/);
});
