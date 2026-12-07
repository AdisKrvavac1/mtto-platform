// F4-15: testovi aplikacijskog WAF-a. Pokretanje: npm test -w apps/web (Node 22, --experimental-strip-types).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Limiter, clientIp, decide, inspect, ipListed, wafEnv, type Req } from './waf.ts';

const env = wafEnv({});
const r = (path: string, search = '', extra: Partial<Req> = {}): Req => ({ method: 'GET', path, search, ip: '203.0.113.7', ua: 'Mozilla/5.0', isPage: true, ...extra });
const rule = (x: Req) => { const v = inspect(x, env); return v.action === 'block' ? v.rule : 'allow'; };

test('WAF: obične stranice, pretrage i API prolaze', () => {
  for (const [p, q] of [['/', ''], ['/vijesti', '?type=JAVNI_POZIV&page=2'], ['/pretraga', '?q=zaštita+okoliša'], ['/pretraga', '?q=select+the+best+union+of+hotels'],
    ['/api/documents/abc/file', ''], ['/api/registries/okolisne-dozvole/export.csv', ''], ['/wp-content/uploads/2024/05/odluka.zip', ''], ['/vendor/maplibre-gl-csp-worker.js', ''],
    ['/registri/okolisne-dozvole/1', '?q=O%27Brien'], ['/en/vijesti', ''], ['/admin/objave', ''], ['/pretraga', '?q=cat+food']] as const) {
    assert.equal(rule(r(p, q)), 'allow', `${p}${q}`);
  }
});

test('WAF: skeneri, putanje i napadi u adresi', () => {
  assert.equal(rule(r('/.env')), 'skener-putanja');
  assert.equal(rule(r('/.git/config')), 'skener-putanja');
  assert.equal(rule(r('/wp-login.php')), 'skener-putanja');
  assert.equal(rule(r('/wp-admin/')), 'skener-putanja');
  assert.equal(rule(r('/index.php')), 'skener-putanja');
  assert.equal(rule(r('/backup.sql')), 'skener-putanja');
  assert.equal(rule(r('/vendor/phpunit/src/Util/PHP/eval-stdin.php')), 'skener-putanja');
  assert.equal(rule(r('/vijesti/..%2f..%2fetc/passwd')), 'putanja');
  assert.equal(rule(r('/a', '?f=../../etc/passwd')), 'putanja');
  assert.equal(rule(r('/a', '?f=%252e%252e%252f')), 'putanja');
  assert.equal(rule(r('/pretraga', '?q=%3Cscript%3Ealert(1)%3C/script%3E')), 'xss');
  assert.equal(rule(r('/pretraga', '?q=x%22%20onerror%3Dalert(1)')), 'xss');
  assert.equal(rule(r('/vijesti', "?id=1' OR '1'='1")), 'sqli');
  assert.equal(rule(r('/vijesti', '?id=1 UNION SELECT password FROM users')), 'sqli');
  assert.equal(rule(r('/vijesti', '?id=1;pg_sleep(5)')), 'sqli');
  assert.equal(rule(r('/', '?x=${jndi:ldap://a/b}')), 'rce');
  assert.equal(rule(r('/', '', { ua: 'sqlmap/1.8' })), 'alat-skener');
  assert.equal(rule(r('/', '', { method: 'TRACE' })), 'metoda');
  assert.equal(rule(r('/' + 'a'.repeat(5000))), 'duga-adresa');
});

test('WAF: lista blokiranih IP adresa (pojedinačno i CIDR)', () => {
  assert.ok(ipListed('198.51.100.9', ['198.51.100.0/24']));
  assert.ok(!ipListed('198.51.101.9', ['198.51.100.0/24']));
  assert.ok(ipListed('2001:db8::1', ['2001:db8::1']));
  assert.ok(ipListed('::ffff:198.51.100.9', ['198.51.100.9']));
  assert.equal(inspect(r('/', '', { ip: '198.51.100.20' }), { blockIps: ['198.51.100.0/24'] }).action, 'block');
});

test('WAF: ograničenje stranica po IP-u i privremena blokada', () => {
  let now = 0;
  const lim = new Limiter(() => now, 15, 15 * 60_000);
  const e = { ...env, pageLimit: 5, totalLimit: 8 };
  for (let i = 0; i < 5; i++) assert.equal(decide(r('/'), e, lim).action, 'allow');
  const v = decide(r('/'), e, lim);
  assert.equal(v.action, 'limit');
  assert.equal(v.action === 'limit' && v.rule, 'previse-stranica');
  assert.equal(decide(r('/api/x', '', { isPage: false }), e, lim).action, 'allow', 'API ne broji kao stranicu');
  assert.equal(decide(r('/', '', { ip: '203.0.113.8' }), e, lim).action, 'allow', 'drugi IP nije pogođen');
  assert.equal(decide(r('/', '', { ip: '198.51.100.1' }), { ...e, allowIps: ['198.51.100.0/24'] }, lim).action, 'allow');
  for (let i = 0; i < 20; i++) assert.equal(decide(r('/portal/a.svg', '', { ip: '203.0.113.9', isPage: false, isStatic: true }), e, lim).action, 'allow', 'statičke datoteke se ne broje');
  assert.equal(decide(r('/.env', '', { ip: '198.51.100.1' }), { ...e, allowIps: ['198.51.100.0/24'] }, lim).action, 'block', 'dozvoljen IP i dalje prolazi kroz pravila');
  now += 61_000;
  assert.equal(decide(r('/'), e, lim).action, 'allow', 'novi prozor');
  // ponovljeni napadi → privremena blokada i za obične stranice
  for (let i = 0; i < 15; i++) decide(r('/.env', '', { ip: '192.0.2.50' }), e, lim);
  const b = decide(r('/', '', { ip: '192.0.2.50' }), e, lim);
  assert.equal(b.action === 'block' && b.rule, 'privremena-blokada');
  now += 16 * 60_000;
  assert.equal(decide(r('/', '', { ip: '192.0.2.50' }), e, lim).action, 'allow', 'blokada ističe');
});

test('WAF: režimi i IP iz X-Forwarded-For', () => {
  assert.equal(wafEnv({ WAF_MODE: 'LOG' }).mode, 'log');
  assert.equal(wafEnv({ WAF_MODE: 'nesto' }).mode, 'block');
  assert.equal(wafEnv({ WAF_PAGE_LIMIT: '3' }).pageLimit, 300, 'premala granica se ignoriše');
  assert.equal(decide(r('/.env'), wafEnv({ WAF_MODE: 'off' }), new Limiter()).action, 'allow');
  assert.equal(clientIp('1.2.3.4, 203.0.113.7, 10.0.0.2'), '203.0.113.7', 'zadnja javna adresa, ne izmišljena prva');
  assert.equal(clientIp(null, 'x'), 'x');
});
