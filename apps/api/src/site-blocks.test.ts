import 'reflect-metadata';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanBlock } from './site-blocks';

test('builder: čisti tekst i čuva oblik bloka', () => {
  const out = cleanBlock({ hero: { title: '  Naslov  ', slides: [{ src: '/hero/a.jpg', alt: 'A' }], enabled: true, interval: 5 } }) as any;
  assert.equal(out.hero.title, 'Naslov');
  assert.equal(out.hero.slides[0].src, '/hero/a.jpg');
  assert.equal(out.hero.enabled, true);
  assert.equal(out.hero.interval, 5);
});

test('builder: odbija opasne adrese i nepoznata polja', () => {
  assert.throws(() => cleanBlock({ href: 'javascript:alert(1)' }), /adresa/);
  assert.throws(() => cleanBlock({ img: 'http://primjer.ba/x.jpg' }), /adresa/);
  assert.throws(() => cleanBlock({ 'bad key': 'x' }), /neispravno polje/);
  assert.throws(() => cleanBlock({ x: () => 1 } as any), /nedozvoljena/);
  assert.doesNotThrow(() => cleanBlock({ href: 'https://www.facebook.com/x', phone: 'tel:+38736551823', mail: 'mailto:info@mtto.gov.ba' }));
});

test('builder: ograničava veličinu i dubinu', () => {
  assert.throws(() => cleanBlock({ items: Array.from({ length: 61 }, () => ({})) }), /60/);
  let deep: any = {}; const root = deep; for (let i = 0; i < 12; i++) { deep.a = {}; deep = deep.a; }
  assert.throws(() => cleanBlock(root), /ugniježđeno/);
});
