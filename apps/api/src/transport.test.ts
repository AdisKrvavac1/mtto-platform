import 'reflect-metadata';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanDepartures, cleanStops, dayType, searchTrips, type Line } from './transport';
import { FEATURE_KEY, effectiveFeatures } from './catalog';
import { PublicTransportController, TransportController } from './transport';

const L: Line = {
  id: 'l1', code: '1', name: 'Mostar – Čapljina', carrier: 'X', kind: 'medjugradski', note: '', published: true, demo: true,
  validFrom: '2026-01-01', validTo: '2026-12-31',
  stops: [{ name: 'Mostar AS', min: 0 }, { name: 'Buna', min: 15 }, { name: 'Čapljina', min: 40 }],
  departures: [{ time: '06:00', days: 'R' }, { time: '10:15', days: 'RSN' }, { time: '23:50', days: 'R' }],
};

test('red vožnje: vrsta dana', () => {
  assert.equal(dayType('2026-12-04'), 'R'); // petak
  assert.equal(dayType('2026-12-05'), 'S');
  assert.equal(dayType('2026-12-06'), 'N');
});

test('red vožnje: pretraga od–do, smjer, dan, važenje, prelazak ponoći', () => {
  const r = searchTrips([L], 'mostar', 'capljina', '2026-12-04');
  assert.deepEqual(r.map((t) => [t.departs, t.arrives, t.minutes]), [['06:00', '06:40', 40], ['10:15', '10:55', 40], ['23:50', '00:30', 40]]);
  assert.equal(r[2].nextDay, true);
  assert.deepEqual(searchTrips([L], 'Buna', 'Čapljina', '2026-12-06').map((t) => t.departs), ['10:30'], 'nedjelja, sa srednje stanice');
  assert.equal(searchTrips([L], 'Čapljina', 'Mostar', '2026-12-04').length, 0, 'suprotan smjer nije ista linija');
  assert.equal(searchTrips([L], 'Mostar', 'Čapljina', '2027-01-04').length, 0, 'van važenja');
  assert.equal(searchTrips([{ ...L, published: false }], 'Mostar', 'Čapljina', '2026-12-04').length, 0, 'neobjavljena');
  assert.equal(searchTrips([L], '', 'Čapljina', '2026-12-04').length, 0);
});

test('red vožnje: provjera stanica i polazaka', () => {
  assert.throws(() => cleanStops([{ name: 'A', min: 0 }]), /od 2 do 60/);
  assert.throws(() => cleanStops([{ name: 'A', min: 5 }, { name: 'B', min: 10 }]), /Prva stanica/);
  assert.throws(() => cleanStops([{ name: 'A', min: 0 }, { name: 'B', min: 10 }, { name: 'C', min: 5 }]), /manje od prethodne/);
  assert.deepEqual(cleanDepartures([{ time: '10:00', days: 'ns' }, { time: '06:30', days: 'RSR' }]), [{ time: '06:30', days: 'RS' }, { time: '10:00', days: 'SN' }]);
  assert.throws(() => cleanDepartures([{ time: '6:30', days: 'R' }]), /SS:MM/);
  assert.throws(() => cleanDepartures([{ time: '06:30', days: 'X' }]), /dane/);
});

test('red vožnje: resorni modul, zadano isključen, rute označene', () => {
  assert.ok(!effectiveFeatures([]).has('promet'));
  assert.ok(effectiveFeatures([{ feature: 'promet', enabled: true }]).has('promet'));
  assert.ok(!effectiveFeatures([{ feature: 'promet', enabled: true }, { feature: 'registri', enabled: false }]).has('promet'), 'traži registre');
  for (const C of [PublicTransportController, TransportController]) assert.equal(Reflect.getMetadata(FEATURE_KEY, C), 'promet');
});
