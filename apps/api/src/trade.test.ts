import 'reflect-metadata';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanSections, summarize, type PriceRow } from './trade';

test('kontrolne liste: pitanja dobijaju jedinstven id, linkovi se provjeravaju', () => {
  const s = cleanSections([{ title: 'Cijene', items: [{ text: 'Cijena je istaknuta na polici.' }, { text: 'Cijena je istaknuta na polici.' }] }]);
  assert.equal(s[0].items.length, 2);
  assert.notEqual(s[0].items[0].id, s[0].items[1].id);
  assert.throws(() => cleanSections([]), /cjelina/);
  assert.throws(() => cleanSections([{ title: 'X', items: [{ text: 'Neki tekst', link: 'javascript:alert(1)' }] }]), /link/);
});

test('cijene: prosjek zadnjeg praćenja, promjena i dostupnost', () => {
  const r = (datum: string, cijena: number | null, opcina = 'Mostar', dostupno = true): PriceRow => ({ datum, proizvod: 'Mlijeko 2,8 %', jedinica: '1 l', opcina, cijena, dostupno });
  const rows = [r('2026-11-01', 2), r('2026-11-01', 2.2), r('2026-12-01', 2.2), r('2026-12-01', 2.4), r('2026-12-01', null, 'Konjic', false),
    { datum: '2026-12-01', proizvod: 'Hljeb', jedinica: '500 g', opcina: 'Mostar', cijena: 1.3, dostupno: true }];
  const s = summarize(rows);
  assert.equal(s.lastDate, '2026-12-01');
  const m = s.products.find((p) => p.proizvod.startsWith('Mlijeko'))!;
  assert.equal(m.avg, 2.3);
  assert.equal(m.prevAvg, 2.1);
  assert.equal(m.change, 9.52);
  assert.equal(m.dostupnost, 67);
  assert.equal(m.min, 2.2);
  assert.deepEqual(s.basket.products, ['Mlijeko 2,8 %']); // hljeb nema cijenu u novembru
  assert.equal(summarize(rows, { opcina: 'Konjic' }).products[0].avg, null);
});
