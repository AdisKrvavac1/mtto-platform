/**
 * Minimalni čitač .xlsx (prvi list, vrijednosti ćelija kao tekst) bez vanjskih paketa:
 * .xlsx je ZIP s XML-om; čitamo centralni direktorij, raspakujemo (deflate) sharedStrings.xml i prvi list.
 * Formule se ne računaju (uzima se spremljena vrijednost), datumi ostaju Excel brojevi.
 */
import { inflateRawSync } from 'node:zlib';

const MAX_UNZIPPED = 30 * 1024 * 1024;

function entries(buf: Buffer) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('Datoteka nije ispravan .xlsx.');
  const count = buf.readUInt16LE(eocd + 10); let p = buf.readUInt32LE(eocd + 16);
  const out = new Map<string, () => Buffer>();
  for (let n = 0; n < count && p + 46 <= buf.length; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    const method = buf.readUInt16LE(p + 10); const csize = buf.readUInt32LE(p + 20); const usize = buf.readUInt32LE(p + 24);
    const nlen = buf.readUInt16LE(p + 28); const xlen = buf.readUInt16LE(p + 30); const clen = buf.readUInt16LE(p + 32); const off = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nlen);
    out.set(name, () => {
      if (usize > MAX_UNZIPPED) throw new Error('Datoteka je prevelika.');
      const lnlen = buf.readUInt16LE(off + 26); const lxlen = buf.readUInt16LE(off + 28);
      const data = buf.subarray(off + 30 + lnlen + lxlen, off + 30 + lnlen + lxlen + csize);
      if (method === 0) return Buffer.from(data);
      if (method === 8) return inflateRawSync(data, { maxOutputLength: MAX_UNZIPPED });
      throw new Error('Nepodržana kompresija u .xlsx.');
    });
    p += 46 + nlen + xlen + clen;
  }
  return out;
}

const unxml = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&amp;/g, '&');
const colIndex = (ref: string) => { const m = /^([A-Z]+)/.exec(ref); let n = 0; for (const c of m?.[1] ?? 'A') n = n * 26 + (c.charCodeAt(0) - 64); return n - 1; };

export function isXlsx(buf: Buffer) { return buf.length > 4 && buf.readUInt32LE(0) === 0x04034b50; }

export function readXlsx(buf: Buffer): string[][] {
  const z = entries(buf);
  const shared: string[] = [];
  const ss = z.get('xl/sharedStrings.xml');
  if (ss) for (const si of ss().toString('utf8').match(/<si>[\s\S]*?<\/si>/g) ?? []) shared.push(unxml((si.match(/<t[^>]*>([\s\S]*?)<\/t>/g) ?? []).map((t) => t.replace(/<[^>]+>/g, '')).join('')));
  const sheetName = [...z.keys()].filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort((a, b) => parseInt(a.replace(/\D/g, ''), 10) - parseInt(b.replace(/\D/g, ''), 10))[0];
  if (!sheetName) throw new Error('U datoteci nema lista s podacima.');
  const xml = z.get(sheetName)!().toString('utf8');
  const rows: string[][] = [];
  for (const r of xml.match(/<row[^>]*>[\s\S]*?<\/row>|<row[^>]*\/>/g) ?? []) {
    const row: string[] = [];
    for (const c of r.match(/<c [^>]*?(?:\/>|>[\s\S]*?<\/c>)/g) ?? []) {
      const ref = /r="([A-Z]+\d+)"/.exec(c)?.[1] ?? ''; const t = /t="(\w+)"/.exec(c)?.[1];
      let v = '';
      if (t === 'inlineStr') v = unxml((c.match(/<t[^>]*>([\s\S]*?)<\/t>/g) ?? []).map((x) => x.replace(/<[^>]+>/g, '')).join(''));
      else { const raw = /<v>([\s\S]*?)<\/v>/.exec(c)?.[1]; if (raw != null) v = t === 's' ? shared[+raw] ?? '' : unxml(raw); }
      row[ref ? colIndex(ref) : row.length] = v;
    }
    rows.push(Array.from(row, (x) => x ?? ''));
  }
  return rows.filter((r) => r.some((x) => x.trim()));
}
