import 'reflect-metadata';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dcatCatalog, openApi, staticDatasets } from './open-data';

test('otvoreni podaci: DCAT-AP katalog ima skupove, distribucije i oznaku demo podataka', () => {
  const sets = [...staticDatasets('https://p.ba'), { id: 'registar-x', title: 'Registar X', description: 'Opis.', keywords: ['registar'], demo: true, landing: 'https://p.ba/registri/x', distributions: [{ title: 'CSV', format: 'CSV' as const, url: 'https://p.ba/api/registries/x/export.csv' }] }];
  const c = dcatCatalog(sets, 'MTTO', 'https://p.ba') as any;
  assert.equal(c['@type'], 'dcat:Catalog');
  assert.equal(c['dcat:dataset'].length, sets.length);
  const x = c['dcat:dataset'].find((d: any) => d['dct:identifier'] === 'registar-x');
  assert.match(x['dct:title']['@value'], /demo/);
  assert.equal(x['dcat:distribution'][0]['dct:format']['@id'], 'http://publications.europa.eu/resource/authority/file-type/CSV');
  for (const d of c['dcat:dataset']) assert.ok(d['dcat:distribution'].length > 0, d['dct:identifier']);
});

test('otvoreni podaci: OpenAPI 3.1 opisuje samo javne rute za čitanje', () => {
  const s = openApi('https://p.ba') as any;
  assert.equal(s.openapi, '3.1.0');
  assert.equal(s.servers[0].url, 'https://p.ba/api');
  for (const [path, ops] of Object.entries<any>(s.paths)) {
    assert.ok(!path.startsWith('/admin'), path);
    assert.deepEqual(Object.keys(ops), ['get'], path);
  }
});
