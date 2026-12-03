/**
 * F4-12: otvoreni podaci i javni API (ADR 0023).
 * - GET /open-data/catalog: DCAT-AP katalog (JSON-LD) svih javnih skupova podataka, za portale otvorenih podataka i pretraživače.
 * - GET /openapi.json: OpenAPI 3.1 opis javnog API-ja (samo čitanje, bez prijave).
 * Licenca podataka nije određena: dok je Ministarstvo ne odredi, katalog je ne navodi (provjeriti s Ministarstvom).
 */
import { Controller, Get, Header } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Db, currentTenant } from './db';

const site = () => (process.env.PUBLIC_URL || 'https://mtto-platform.onrender.com').replace(/\/$/, '');

type Dist = { title: string; format: 'CSV' | 'JSON' | 'RSS'; url: string };
export type Dataset = { id: string; title: string; description: string; keywords: string[]; modified?: string | null; demo?: boolean; landing: string; distributions: Dist[] };

const MEDIA: Record<Dist['format'], string> = { CSV: 'text/csv', JSON: 'application/json', RSS: 'application/rss+xml' };
const EU_FORMAT: Record<Dist['format'], string> = {
  CSV: 'http://publications.europa.eu/resource/authority/file-type/CSV',
  JSON: 'http://publications.europa.eu/resource/authority/file-type/JSON',
  RSS: 'http://publications.europa.eu/resource/authority/file-type/RSS',
};

/** Stalni skupovi podataka (registri se dodaju iz baze). */
export function staticDatasets(base = site()): Dataset[] {
  const api = `${base}/api`;
  return [
    { id: 'objave', title: 'Objave Ministarstva', description: 'Vijesti, javni pozivi i saopćenja s datumom objave, vrstom i kratkim opisom.', keywords: ['vijesti', 'saopćenja', 'javni pozivi'], landing: `${base}/vijesti`, distributions: [{ title: 'JSON', format: 'JSON', url: `${api}/posts?limit=50` }, { title: 'RSS 2.0', format: 'RSS', url: `${base}/rss.xml` }] },
    { id: 'dokumenti', title: 'Dokumenti i propisi', description: 'Javni dokumenti Ministarstva s metapodacima (vrsta, broj, datum, sektor, status važenja).', keywords: ['propisi', 'dokumenti', 'rješenja'], landing: `${base}/propisi`, distributions: [{ title: 'JSON', format: 'JSON', url: `${api}/documents` }] },
    { id: 'javni-pozivi', title: 'Javni pozivi i korisnici sredstava', description: 'Javni pozivi za sufinansiranje s rokovima i, nakon odluke, listom korisnika i iznosa.', keywords: ['javni pozivi', 'sufinansiranje', 'transparentnost'], landing: `${base}/javni-pozivi`, distributions: [{ title: 'JSON', format: 'JSON', url: `${api}/calls` }] },
    { id: 'kvalitet-zraka', title: 'Kvalitet zraka po općinama HNK', description: 'Satne vrijednosti PM10, PM2,5, O3, NO2, SO2 i CO i evropski indeks kvaliteta zraka. Izvor: Copernicus CAMS (modelska procjena) i mjerenja koja uvozi Ministarstvo.', keywords: ['zrak', 'okoliš', 'CAMS'], landing: `${base}/zastita-okolisa/kvalitet-zraka`, distributions: [{ title: 'CSV (zadnjih 30 dana)', format: 'CSV', url: `${api}/air/export.csv` }, { title: 'JSON (trenutno stanje)', format: 'JSON', url: `${api}/air` }] },
    { id: 'eko-rizik', title: 'Eko-rizik HNK: sažetak', description: 'Satelitska žarišta požara, meteo upozorenja, prognoza protoka rijeka i klizišta u jednom sažetku.', keywords: ['požari', 'poplave', 'klizišta'], landing: `${base}/eko-rizik`, distributions: [{ title: 'JSON', format: 'JSON', url: `${api}/risk/summary` }] },
  ];
}

/** DCAT-AP 3 katalog u JSON-LD obliku (čista funkcija, testira se bez baze). */
export function dcatCatalog(sets: Dataset[], publisher: string, base = site()) {
  return {
    '@context': { dcat: 'http://www.w3.org/ns/dcat#', dct: 'http://purl.org/dc/terms/', foaf: 'http://xmlns.com/foaf/0.1/', vcard: 'http://www.w3.org/2006/vcard/ns#' },
    '@id': `${base}/api/open-data/catalog`,
    '@type': 'dcat:Catalog',
    'dct:title': { '@language': 'bs', '@value': `Otvoreni podaci: ${publisher}` },
    'dct:description': { '@language': 'bs', '@value': 'Javni skupovi podataka portala Ministarstva, u mašinski čitljivom obliku.' },
    'dct:publisher': { '@type': 'foaf:Organization', 'foaf:name': publisher },
    'dct:language': { '@id': 'http://publications.europa.eu/resource/authority/language/BOS' },
    'foaf:homepage': { '@id': `${base}/otvoreni-podaci` },
    'dcat:service': { '@type': 'dcat:DataService', 'dct:title': 'Javni API', 'dcat:endpointURL': { '@id': `${base}/api` }, 'dcat:endpointDescription': { '@id': `${base}/api/openapi.json` } },
    'dcat:dataset': sets.map((d) => ({
      '@id': `${base}/otvoreni-podaci#${d.id}`,
      '@type': 'dcat:Dataset',
      'dct:identifier': d.id,
      'dct:title': { '@language': 'bs', '@value': d.demo ? `${d.title} (demo podaci)` : d.title },
      'dct:description': { '@language': 'bs', '@value': d.demo ? `${d.description} Sadrži demo podatke koji nisu službeni.` : d.description },
      'dcat:keyword': d.keywords,
      'dct:publisher': { '@type': 'foaf:Organization', 'foaf:name': publisher },
      'dcat:landingPage': { '@id': d.landing },
      ...(d.modified ? { 'dct:modified': { '@type': 'http://www.w3.org/2001/XMLSchema#dateTime', '@value': new Date(d.modified).toISOString() } } : {}),
      'dcat:distribution': d.distributions.map((x) => ({
        '@type': 'dcat:Distribution',
        'dct:title': x.title,
        'dcat:accessURL': { '@id': x.url },
        'dcat:downloadURL': { '@id': x.url },
        'dcat:mediaType': { '@id': `https://www.iana.org/assignments/media-types/${MEDIA[x.format]}` },
        'dct:format': { '@id': EU_FORMAT[x.format] },
      })),
    })),
  };
}

/** OpenAPI 3.1 opis javnih ruta (samo čitanje). */
export function openApi(base = site()) {
  const str = { type: 'string' }, int = { type: 'integer' };
  const q = (name: string, description: string, schema: object = str) => ({ name, in: 'query', required: false, description, schema });
  const p = (name: string, description: string) => ({ name, in: 'path', required: true, description, schema: str });
  const json = (description: string) => ({ '200': { description, content: { 'application/json': { schema: { type: 'object' } } } } });
  const csv = (description: string) => ({ '200': { description, content: { 'text/csv': { schema: { type: 'string' } } } } });
  const nf = { '404': { description: 'Nije pronađeno' } };
  return {
    openapi: '3.1.0',
    info: { title: 'MTTO HNK — javni API', version: '1.0.0', description: 'Javni podaci portala Ministarstva trgovine, turizma i zaštite okoliša HNK. Samo čitanje, bez prijave. Ograničenje: 300 zahtjeva u minuti po IP adresi. Katalog skupova podataka (DCAT-AP): /open-data/catalog.' },
    servers: [{ url: `${base}/api` }],
    tags: [{ name: 'Objave' }, { name: 'Dokumenti' }, { name: 'Registri' }, { name: 'Javni pozivi' }, { name: 'Okoliš' }, { name: 'Katalog' }],
    paths: {
      '/posts': { get: { tags: ['Objave'], summary: 'Lista objava', parameters: [q('type', 'VIJEST, JAVNI_POZIV ili SAOPCENJE'), q('q', 'Pretraga po naslovu'), q('limit', 'Broj objava (do 50)', int), q('page', 'Stranica', int), q('sort', 'najstarije ili najcitanije')], responses: json('{ items, total, page, pages }') } },
      '/posts/{slug}': { get: { tags: ['Objave'], summary: 'Jedna objava s prilozima', parameters: [p('slug', 'Oznaka objave iz adrese')], responses: { ...json('Objava'), ...nf } } },
      '/documents': { get: { tags: ['Dokumenti'], summary: 'Javni dokumenti (do 200)', parameters: [q('docType', 'Vrsta dokumenta'), q('sector', 'Sektor'), q('status', 'Status važenja'), q('q', 'Pretraga po naslovu, broju ili ključnoj riječi')], responses: json('Lista dokumenata') } },
      '/documents/{id}/file': { get: { tags: ['Dokumenti'], summary: 'Datoteka dokumenta', parameters: [p('id', 'ID dokumenta')], responses: { '200': { description: 'Datoteka (PDF, DOCX…)' }, ...nf } } },
      '/registries': { get: { tags: ['Registri'], summary: 'Javni registri s brojem zapisa', responses: json('Lista registara') } },
      '/registries/{slug}': { get: { tags: ['Registri'], summary: 'Opis registra, javna polja i vrijednosti za filtere', parameters: [p('slug', 'Oznaka registra')], responses: { ...json('Registar'), ...nf } } },
      '/registries/{slug}/entries': { get: { tags: ['Registri'], summary: 'Zapisi registra', parameters: [p('slug', 'Oznaka registra'), q('q', 'Pretraga'), q('page', 'Stranica', int), q('limit', 'Broj zapisa', int)], responses: { ...json('{ items, total, page, limit }'), ...nf } } },
      '/registries/{slug}/entries/{id}': { get: { tags: ['Registri'], summary: 'Jedan zapis', parameters: [p('slug', 'Oznaka registra'), p('id', 'ID zapisa')], responses: { ...json('Zapis'), ...nf } } },
      '/registries/{slug}/export.csv': { get: { tags: ['Registri'], summary: 'Cijeli registar kao CSV', parameters: [p('slug', 'Oznaka registra')], responses: { ...csv('CSV, separator ;'), ...nf } } },
      '/calls': { get: { tags: ['Javni pozivi'], summary: 'Javni pozivi', parameters: [q('status', 'svi, otvoreni ili zatvoreni'), q('sector', 'Sektor')], responses: json('Lista poziva') } },
      '/calls/{slug}': { get: { tags: ['Javni pozivi'], summary: 'Poziv s listom korisnika (kad je objavljena)', parameters: [p('slug', 'Oznaka poziva')], responses: { ...json('Poziv'), ...nf } } },
      '/calls/{slug}/korisnici.csv': { get: { tags: ['Javni pozivi'], summary: 'Korisnici i iznosi kao CSV', parameters: [p('slug', 'Oznaka poziva')], responses: { ...csv('CSV'), ...nf } } },
      '/air': { get: { tags: ['Okoliš'], summary: 'Trenutni kvalitet zraka po općinama', responses: json('Stanje i prognoza') } },
      '/air/export.csv': { get: { tags: ['Okoliš'], summary: 'Satne vrijednosti kao CSV (najviše 400 dana)', parameters: [q('source', 'CAMS ili AMS'), q('point', 'Oznaka lokacije'), q('from', 'Od (GGGG-MM-DD)'), q('to', 'Do (GGGG-MM-DD)')], responses: csv('CSV, separator ;') } },
      '/risk/summary': { get: { tags: ['Okoliš'], summary: 'Sažetak eko-rizika (požari, upozorenja, rijeke, klizišta)', responses: json('Sažetak') } },
      '/open-data/catalog': { get: { tags: ['Katalog'], summary: 'DCAT-AP katalog skupova podataka (JSON-LD)', responses: { '200': { description: 'Katalog', content: { 'application/ld+json': { schema: { type: 'object' } } } } } } },
    },
  };
}

@Controller()
export class OpenDataController {
  constructor(private db: Db) {}

  @Get('open-data/catalog')
  @Header('Access-Control-Allow-Origin', '*')
  @Header('Content-Type', 'application/ld+json; charset=utf-8')
  @Header('Cache-Control', 'public, max-age=900')
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  async catalog() {
    const base = site();
    const t = await this.db.one<{ name: string }>(`SELECT "name" FROM tenants WHERE "id"=$1`, [currentTenant()]);
    const regs = await this.db.q<{ slug: string; name: string; description: string; sector: string | null; isDemo: boolean; modified: string | null }>(
      `SELECT r."slug", r."name", r."description", r."sector", r."isDemo", GREATEST(r."updatedAt", (SELECT max(e."updatedAt") FROM registry_entries e WHERE e."registryId"=r."id")) "modified" FROM registries r WHERE r."public" ORDER BY r."name"`,
    );
    const sets: Dataset[] = [
      ...staticDatasets(base),
      ...regs.map((r) => ({
        id: `registar-${r.slug}`, title: r.name, description: r.description || `Javni registar: ${r.name}.`, keywords: ['registar', ...(r.sector ? [r.sector] : [])],
        modified: r.modified, demo: r.isDemo, landing: `${base}/registri/${r.slug}`,
        distributions: [{ title: 'CSV', format: 'CSV' as const, url: `${base}/api/registries/${r.slug}/export.csv` }, { title: 'JSON', format: 'JSON' as const, url: `${base}/api/registries/${r.slug}/entries` }],
      })),
    ];
    return dcatCatalog(sets, t?.name ?? 'Ministarstvo trgovine, turizma i zaštite okoliša HNK', base);
  }

  @Get('openapi.json')
  @Header('Access-Control-Allow-Origin', '*')
  @Header('Cache-Control', 'public, max-age=3600')
  spec() {
    return openApi();
  }
}
