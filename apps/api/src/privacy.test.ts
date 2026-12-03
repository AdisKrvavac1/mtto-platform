import 'reflect-metadata';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RULES, publicRules } from './privacy';

test('zaštita podataka: pravila čuvanja su potpuna i sigurna', () => {
  const keys = new Set<string>();
  for (const r of RULES) {
    assert.ok(!keys.has(r.key), `dupli ključ ${r.key}`); keys.add(r.key);
    assert.ok(r.data && r.purpose && r.keep, r.key);
    if (r.action === 'Brisanje' || r.action === 'Anonimizacija') {
      assert.ok(r.sql, `${r.key} nema SQL`);
      assert.match(r.sql!, /WHERE/, `${r.key} bez WHERE uslova`);
      assert.match(r.sql!, /interval|now\(\)/, `${r.key} bez vremenskog uslova`);
    } else assert.equal(r.sql, undefined, `${r.key}: ručno/trajno pravilo ne smije imati SQL`);
    assert.doesNotMatch(r.sql ?? '', /audit_log|\bcases\b|case_files/, `${r.key} dira trajne zapise`);
  }
  assert.ok(publicRules().every((r) => !('sql' in r)));
});
