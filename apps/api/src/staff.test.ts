import 'reflect-metadata';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import { canManageSector, cleanEmployee, mapStaffHeader, noticeMail, rowToEmployee } from './staff';
import { isXlsx, readXlsx } from './xlsx';

const SECTORS = [{ key: 'Turizam', name: 'Turizam i ugostiteljstvo' }, { key: 'Trgovina', name: 'Trgovina' }];

test('zaposleni: provjera i zaglavlja', () => {
  assert.deepEqual(mapStaffHeader(['Ime', 'Prezime', 'E-mail', 'Funkcija', 'Sektor', 'Nešto']), ['firstName', 'lastName', 'email', 'jobTitle', 'sector', null]);
  assert.equal(mapStaffHeader(['Ime i prezime'])[0], 'name');
  const e = rowToEmployee(['Ana Marija Kovač', 'ANA@Example.com', 'turizam i ugostiteljstvo'], ['name', 'email', 'sector'], SECTORS);
  assert.equal(e.firstName, 'Ana Marija'); assert.equal(e.lastName, 'Kovač'); assert.equal(e.email, 'ana@example.com'); assert.equal(e.sector, 'Turizam');
  assert.throws(() => cleanEmployee({ firstName: 'Ana', email: 'nije-email' }, ['Turizam']), /e-mail/);
  assert.throws(() => cleanEmployee({ firstName: 'Ana', sector: 'Nepoznat' }, ['Turizam']), /sektor/);
  assert.equal(cleanEmployee({ firstName: 'Ana', active: 'ne' }, []).active, false);
});

test('zaposleni: prava rukovodioca', () => {
  const head = { sub: 'u', name: 'U', email: 'u@x.ba', role: 'UREDNIK', headOf: ['Turizam'] };
  assert.equal(canManageSector(head, 'Turizam'), true);
  assert.equal(canManageSector(head, 'Trgovina'), false);
  assert.equal(canManageSector(head, null), false);
  assert.equal(canManageSector({ ...head, role: 'ADMIN', headOf: [] }, null), true);
});

test('obavijest e-mailom', () => {
  const m = noticeMail({ title: 'Sastanak', body: 'Tekst', authorName: 'Ana' }, true);
  assert.equal(m.subject, 'Obavijest: Sastanak');
  assert.match(m.text, /admin\/postavke\?tab=obavijesti/);
  assert.doesNotMatch(noticeMail({ title: 'S', body: '', authorName: 'A' }, false).text, /admin\/postavke/);
});

/** Minimalni .xlsx (ZIP s deflate) za test čitača. */
function zip(files: Record<string, string>) {
  const locals: Buffer[] = []; const centrals: Buffer[] = []; let off = 0;
  for (const [name, text] of Object.entries(files)) {
    const raw = Buffer.from(text); const data = deflateRawSync(raw); const n = Buffer.from(name);
    const l = Buffer.alloc(30); l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(8, 8); l.writeUInt32LE(data.length, 18); l.writeUInt32LE(raw.length, 22); l.writeUInt16LE(n.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(8, 10); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(off, 42);
    locals.push(l, n, data); centrals.push(c, n); off += 30 + n.length + data.length;
  }
  const cd = Buffer.concat(centrals); const e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(Object.keys(files).length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16);
  return Buffer.concat([...locals, cd, e]);
}

test('xlsx: čitanje prvog lista', () => {
  const buf = zip({
    'xl/sharedStrings.xml': '<sst><si><t>Ime</t></si><si><t>Sektor</t></si><si><t>Ana &amp; Ivo</t></si><si><r><t>Tur</t></r><r><t>izam</t></r></si></sst>',
    'xl/worksheets/sheet1.xml': '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="s"><v>1</v></c></row><row r="2"><c r="A2" t="s"><v>2</v></c><c r="B2"><v>42</v></c><c r="C2" t="s"><v>3</v></c></row><row r="3"/></sheetData></worksheet>',
  });
  assert.equal(isXlsx(buf), true);
  assert.deepEqual(readXlsx(buf), [['Ime', '', 'Sektor'], ['Ana & Ivo', '42', 'Turizam']]);
  assert.equal(isXlsx(Buffer.from('Ime;Prezime')), false);
});

test('izgled po korisniku: samo dozvoljene vrijednosti', async () => {
  const { cleanUi } = await import('./staff');
  assert.deepEqual(cleanUi({ density: 'compact', startPage: '/admin/kalendar', calendarView: 'sedmica', accent: 'tamnoplava' }), { density: 'compact', startPage: '/admin/kalendar', calendarView: 'sedmica', accent: 'navy', theme: 'svijetla' });
  assert.deepEqual(cleanUi({ density: 'x', startPage: 'https://zlo.example', calendarView: 'godina' }), { density: 'normal', startPage: '/admin', calendarView: 'mjesec', theme: 'svijetla' });
});
