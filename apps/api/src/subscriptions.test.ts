import 'reflect-metadata';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanSubscription, confirmMail, digestMail, listHeaders, maskEmail, newToken } from './subscriptions';

test('pretplata: provjera adrese i tema', () => {
  assert.deepEqual(cleanSubscription({ email: ' Ana@Primjer.BA ', topics: ['VIJEST', 'X', 'JAVNI_POZIV'], lang: 'en' }), { email: 'ana@primjer.ba', topics: ['VIJEST', 'JAVNI_POZIV'], lang: 'en' });
  assert.throws(() => cleanSubscription({ email: 'nije-adresa', topics: ['VIJEST'] }), /e-mail/);
  assert.throws(() => cleanSubscription({ email: 'a@b.ba', topics: [] }), /barem jednu/);
  assert.equal(cleanSubscription({ email: 'a@b.ba', topics: ['SAOPCENJE'], lang: 'sr' }).lang, 'bs');
});

test('pretplata: token i maskiranje adrese', () => {
  const t = newToken();
  assert.match(t, /^[A-Za-z0-9_-]{43}$/);
  assert.notEqual(t, newToken());
  assert.equal(maskEmail('marko.markovic@mtto.gov.ba'), 'm***@m***.ba');
});

test('pretplata: potvrda i dnevni pregled imaju odjavu i linkove', () => {
  const c = confirmMail('tok', ['VIJEST'], 'https://portal.ba');
  assert.match(c.text, /https:\/\/portal\.ba\/obavijesti\/potvrda\?t=tok/);
  const d = digestMail([
    { title: 'Prva', slug: 'prva', type: 'VIJEST', publishedAt: '2026-12-01' },
    { title: 'Poziv', slug: 'poziv', type: 'JAVNI_POZIV', publishedAt: '2026-12-02' },
  ], 'tok', 'https://portal.ba');
  assert.equal(d.subject, 'Novo na portalu Ministarstva: 2 objave');
  assert.match(d.text, /VIJESTI\n• Prva\n {2}https:\/\/portal\.ba\/vijesti\/prva/);
  assert.match(d.text, /odjava\?t=tok/);
  assert.deepEqual(d.headers, listHeaders('tok', 'https://portal.ba'));
  assert.equal(d.headers['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click');
  assert.equal(digestMail([{ title: 'A', slug: 'a', type: 'SAOPCENJE', publishedAt: '' }], 't', 'x').subject, 'Nova objava: A');
  const five = Array.from({ length: 5 }, (_, i) => ({ title: `${i}`, slug: `${i}`, type: 'VIJEST', publishedAt: '' }));
  assert.equal(digestMail(five, 't', 'x').subject, 'Novo na portalu Ministarstva: 5 objava');
});
