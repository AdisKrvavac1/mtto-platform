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
