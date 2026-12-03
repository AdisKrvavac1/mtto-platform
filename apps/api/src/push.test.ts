import 'reflect-metadata';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanPush, pushPayload } from './push';

const keys = { p256dh: 'B' + 'a'.repeat(86), auth: 'c'.repeat(22) };

test('web push: prima samo poznate push servise i ispravne ključeve', () => {
  const ok = cleanPush({ subscription: { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys }, topics: ['VIJEST', 'X'] });
  assert.deepEqual(ok.topics, ['VIJEST']);
  assert.doesNotThrow(() => cleanPush({ subscription: { endpoint: 'https://web.push.apple.com/QG', keys }, topics: ['SAOPCENJE'] }));
  assert.doesNotThrow(() => cleanPush({ subscription: { endpoint: 'https://updates.push.services.mozilla.com/wpush/v2/x', keys }, topics: ['VIJEST'] }));
  assert.throws(() => cleanPush({ subscription: { endpoint: 'https://169.254.169.254/latest', keys }, topics: ['VIJEST'] }), /nije podržan/);
  assert.throws(() => cleanPush({ subscription: { endpoint: 'http://fcm.googleapis.com/x', keys }, topics: ['VIJEST'] }), /nije podržan/);
  assert.throws(() => cleanPush({ subscription: { endpoint: 'https://fcm.googleapis.com.zlo.ba/x', keys }, topics: ['VIJEST'] }), /nije podržan/);
  assert.throws(() => cleanPush({ subscription: { endpoint: 'https://fcm.googleapis.com/x', keys: { p256dh: 'x', auth: 'y' } }, topics: ['VIJEST'] }), /Neispravna/);
  assert.throws(() => cleanPush({ subscription: { endpoint: 'https://fcm.googleapis.com/x', keys }, topics: [] }), /barem jednu/);
});

test('web push: sadržaj obavijesti', () => {
  assert.deepEqual(pushPayload([{ title: 'Novi poziv', slug: 'novi-poziv', type: 'JAVNI_POZIV' }]), { title: 'Javni pozivi i konkursi', body: 'Novi poziv', url: '/vijesti/novi-poziv' });
  const many = pushPayload([1, 2, 3, 4].map((i) => ({ title: `T${i}`, slug: `s${i}`, type: 'VIJEST' })));
  assert.equal(many.url, '/vijesti');
  assert.equal(many.body, 'T1 · T2 · T3');
  assert.equal(many.title, '4 nove objave Ministarstva');
  assert.equal(pushPayload([1, 2, 3, 4, 5].map((i) => ({ title: `${i}`, slug: `${i}`, type: 'VIJEST' }))).title, '5 novih objava Ministarstva');
});
