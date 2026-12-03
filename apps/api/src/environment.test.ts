import 'reflect-metadata';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanBoundary } from './environment';

const ring = [[17.7, 43.0], [17.8, 43.0], [17.8, 43.1], [17.7, 43.1], [17.7, 43.0]];

test('zaštićena područja: granica se prima kao poligon u WGS84', () => {
  const a = cleanBoundary({ type: 'Polygon', coordinates: [ring] });
  assert.equal(a.geometry.type, 'Polygon');
  assert.equal(a.vertices, 5);
  const fc = cleanBoundary(JSON.stringify({ type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring] } }, { type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring] } }] }));
  assert.equal(fc.geometry.type, 'MultiPolygon');
  assert.throws(() => cleanBoundary({ type: 'Point', coordinates: [17.7, 43] }), /poligon/);
  assert.throws(() => cleanBoundary({ type: 'Polygon', coordinates: [[[500000, 4800000], [500100, 4800000], [500100, 4800100], [500000, 4800000]]] }), /WGS84/);
  assert.throws(() => cleanBoundary({ type: 'Polygon', coordinates: [ring.slice(0, 4)] }), /zatvoren/);
  assert.throws(() => cleanBoundary('{nije json'), /GeoJSON/);
});
