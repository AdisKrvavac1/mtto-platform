import 'reflect-metadata';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanEvent, cleanParticipants, inviteMail } from './calendar';

test('kalendar: provjera unosa', () => {
  const e = cleanEvent({ title: 'Sastanak', kind: 'SASTANAK', startsAt: '2026-12-08T08:00:00Z', endsAt: '2026-12-08T09:00:00Z' });
  assert.equal(e.kind, 'SASTANAK');
  assert.equal(e.visibility, 'PRIVATNO');
  assert.throws(() => cleanEvent({ title: 'X' }), /naziv/i);
  assert.throws(() => cleanEvent({ title: 'Ok', kind: 'NEPOZNATO', startsAt: '2026-12-08T08:00:00Z' }), /vrsta/i);
  assert.throws(() => cleanEvent({ title: 'Ok', startsAt: '2026-12-08T08:00:00Z', endsAt: '2026-12-08T07:00:00Z' }), /prije početka/);
  assert.throws(() => cleanEvent({ title: 'Ok', startsAt: '2026-12-08T08:00:00Z', link: 'javascript:alert(1)' }), /Link/);
  // bez kraja: jedan sat
  const d = cleanEvent({ title: 'Ok', startsAt: '2026-12-08T08:00:00Z' });
  assert.equal(+d.endsAt! - +d.startsAt!, 3600e3);
  // djelimična izmjena ne dira ostala polja
  assert.deepEqual(Object.keys(cleanEvent({ location: 'Sala 1' }, true)), ['location']);
});

test('kalendar: pozvani bez vlasnika i duplikata', () => {
  const p = cleanParticipants([{ userId: 'a', canEdit: 1 }, { userId: 'a' }, { userId: 'owner' }, { userId: '' }, { userId: 'b' }], 'owner');
  assert.deepEqual(p, [{ userId: 'a', canEdit: true }, { userId: 'b', canEdit: false }]);
  assert.deepEqual(cleanParticipants('x', 'o'), []);
});

test('kalendar: e-mail pozvanom', () => {
  const m = inviteMail({ title: 'Sastanak', startsAt: new Date('2026-12-08T08:00:00Z'), endsAt: new Date('2026-12-08T09:00:00Z'), allDay: false, location: 'Sala 2', ownerName: 'Ana' }, true);
  assert.equal(m.subject, 'Kalendar: Sastanak');
  assert.match(m.text, /Ana vas je dodao/);
  assert.match(m.text, /Gdje: Sala 2/);
  assert.match(m.text, /09:00/);
  assert.match(m.text, /uređivati/);
});

test('kalendar: ponavljanje preko ljetnog računanja vremena', async () => {
  const { occurrences, zoned, toIcs } = await import('./calendar');
  // ponedjeljak 23.3.2026. 09:00 po Sarajevu (UTC+1); 30.3. je već ljetno vrijeme (UTC+2)
  const s = zoned(2026, 3, 23, 9, 0);
  assert.equal(s.toISOString(), '2026-03-23T08:00:00.000Z');
  const o = occurrences({ startsAt: s, endsAt: new Date(+s + 3600e3), repeat: 'SEDMICNO' }, new Date('2026-03-20T00:00:00Z'), new Date('2026-04-10T00:00:00Z'));
  assert.deepEqual(o.map((x) => x.startsAt.toISOString()), ['2026-03-23T08:00:00.000Z', '2026-03-30T07:00:00.000Z', '2026-04-06T07:00:00.000Z'], 'uvijek 09:00 lokalno');
  const rd = occurrences({ startsAt: zoned(2026, 12, 4, 8, 0), endsAt: zoned(2026, 12, 4, 8, 30), repeat: 'RADNI_DANI' }, new Date('2026-12-01T00:00:00Z'), new Date('2026-12-09T00:00:00Z'));
  assert.equal(rd.length, 3, 'petak, ponedjeljak, utorak (bez vikenda)');
  const m = occurrences({ startsAt: zoned(2027, 1, 31, 10, 0), endsAt: zoned(2027, 1, 31, 11, 0), repeat: 'MJESECNO' }, new Date('2027-01-01T00:00:00Z'), new Date('2027-05-01T00:00:00Z'));
  assert.equal(m.length, 2, '31. januar i 31. mart; februar i april preskočeni');
  const until = occurrences({ startsAt: s, endsAt: s, repeat: 'DNEVNO', repeatUntil: zoned(2026, 3, 25, 23, 59) }, new Date('2026-03-01T00:00:00Z'), new Date('2026-04-30T00:00:00Z'));
  assert.equal(until.length, 3);
  const ics = toIcs([{ id: 'x', title: 'Sastanak; sektor, turizam', kind: 'SASTANAK', startsAt: s, endsAt: new Date(+s + 3600e3), allDay: false, repeat: 'SEDMICNO', repeatUntil: null, description: 'Red 1\nRed 2', location: '' }]);
  assert.match(ics, /DTSTART;TZID=Europe\/Sarajevo:20260323T090000/);
  assert.match(ics, /RRULE:FREQ=WEEKLY/);
  assert.ok(ics.includes('SUMMARY:Sastanak\\; sektor\\, turizam'), 'tačka-zarez i zarez su escapirani');
  assert.ok(ics.includes('DESCRIPTION:Red 1\\nRed 2'));
  assert.ok(ics.includes('\r\nEND:VCALENDAR\r\n'));
});

test('e-mail: potpis na dnu ostaje u redovima, ne znak po znak', () => {
  const m = inviteMail({ title: 'Sastanak', startsAt: new Date('2026-12-08T08:00:00Z'), endsAt: new Date('2026-12-08T09:00:00Z'), allDay: false, location: '', ownerName: 'Test' }, false);
  assert.match(m.text, /Ministarstvo trgovine, turizma i zaštite okoliša HNK\n/);
  assert.ok(!/\nM\ni\nn\n/.test(m.text));
});
