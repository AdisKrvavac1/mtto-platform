/**
 * F4-15: aplikacijski WAF na ulazu u platformu (Next.js middleware, prije stranica i /api). ADR 0042.
 *
 * Render ispred svakog servisa ima Cloudflare zaštitu od DDoS-a na mrežnom nivou, ali bez pravila koja možemo
 * podesiti. Ovaj sloj dodaje ono što nam treba na nivou aplikacije, bez troška i bez novog servisa:
 *  - odbija skenere i poznate napadačke putanje (WordPress admin, .env, .git, phpMyAdmin…) i alate (sqlmap, nikto…),
 *  - odbija putanje s prolaskom kroz direktorije, nul-bajtom i tipične obrasce SQL injekcije, XSS-a i Log4Shell-a u adresi,
 *  - ograničava broj zahtjeva po IP-u za stranice (SSR je skup) i za sve ukupno; API ima i svoja ograničenja (300/min),
 *  - IP koji više puta okine pravilo blokira se privremeno.
 * Tijelo zahtjeva se ne pregleda: API koristi parametrizovane upite, provjeru unosa i čišćenje HTML-a.
 * Stara WordPress adresa /wp-content/uploads/ NIJE blokirana (preusmjerenja pri migraciji, F3-01).
 *
 * Režim: WAF_MODE=block (zadano) | log (samo bilježi, npr. za pentest) | off.
 * Dodatno: WAF_BLOCK_IPS (zarezom odvojeni IPv4/IPv6 ili IPv4 CIDR), WAF_ALLOW_IPS (bez ograničenja broja zahtjeva, npr. javna
 * adresa Ministarstva iza koje radi više službenika; pravila protiv napada i dalje važe), WAF_PAGE_LIMIT (zadano 300) i
 * WAF_TOTAL_LIMIT (zadano 1500) zahtjeva u minuti po IP-u, bez statičkih datoteka.
 */

export type Verdict = { action: 'allow' } | { action: 'block'; status: number; rule: string } | { action: 'limit'; rule: string; retryAfter: number };
export type WafEnv = { mode: 'block' | 'log' | 'off'; blockIps: string[]; allowIps: string[]; pageLimit: number; totalLimit: number };
/** isPage: dokument stranice (SSR); isStatic: datoteka iz public/ (ne broji se, ali se pregleda). */
export type Req = { method: string; path: string; search: string; ip: string; ua: string; isPage: boolean; isStatic?: boolean };

export function wafEnv(e: Record<string, string | undefined> = process.env): WafEnv {
  const mode = (['block', 'log', 'off'] as const).find((m) => m === String(e.WAF_MODE ?? '').trim().toLowerCase()) ?? 'block';
  const num = (v: string | undefined, d: number) => { const n = Number(v); return Number.isFinite(n) && n >= 10 ? Math.floor(n) : d; };
  const list = (v: string | undefined) => String(v ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  return { mode, blockIps: list(e.WAF_BLOCK_IPS), allowIps: list(e.WAF_ALLOW_IPS), pageLimit: num(e.WAF_PAGE_LIMIT, 300), totalLimit: num(e.WAF_TOTAL_LIMIT, 1500) };
}

const METHODS = new Set(['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']);
/** Putanje koje portal nema, a skeneri ih traže. Odgovor je 404, kao da ne postoje. */
const SCANNER_PATH = /^\/\.(?:env|git|svn|hg|aws|ssh|docker|DS_Store|htaccess|htpasswd|vscode|idea)(?:\/|$|\.)|^\/(?:wp-admin|wp-login\.php|xmlrpc\.php|wp-config|wp-includes|phpmyadmin|pma|myadmin|adminer|cgi-bin|server-status|actuator|boaform|HNAP1|owa|ecp|autodiscover|solr|jenkins|manager\/html|telescope|_ignition|vendor\/phpunit|console)(?:\/|$|\.)|\.(?:php\d?|asp|aspx|jsp|cgi|pl|sql|bak|old|swp|ini|log|sh|tar|gz|zip|7z|rar)$/i;
/** Vlastite datoteke koje smiju imati „sumnjiv“ nastavak: API (dokumenti, izvozi) i stari WordPress prilozi (preusmjerenja, F3-01). */
const OWN_FILES = /^\/(?:api|_next|wp-content\/uploads)\//;
const TRAVERSAL = /(?:\.\.[/\\]|[/\\]\.\.(?:$|[/\\])|%2e%2e|%252e|\.\.%2f|%c0%ae|%00|\x00)/i;
/** Obrasci napada u adresi (putanja i upit, nakon dekodiranja). Namjerno uski, da obične pretrage prolaze. */
const ATTACK: [string, RegExp][] = [
  ['xss', /<\s*(?:script|iframe|svg|img|body|object|embed)\b|javascript\s*:|\bon(?:error|load|mouseover|focus)\s*=/i],
  ['sqli', /\bunion\b[\s\S]{0,40}\bselect\b|\bselect\b[\s\S]{0,60}\bfrom\b[\s\S]{0,60}\b(?:information_schema|pg_catalog|pg_user)\b|['"]\s*(?:or|and)\s+['"]?\d+['"]?\s*=\s*['"]?\d+|\b(?:sleep|pg_sleep|benchmark)\s*\(|;\s*(?:drop|truncate|alter)\s+table\b|\bwaitfor\s+delay\b/i],
  ['rce', /\$\{\s*(?:jndi|env|sys|java)\s*:|\{\{.*\}\}.*\b(?:constructor|__proto__)\b|(?:^|[;&|`])\s*(?:cat|wget|curl|bash|sh)\s+[/\w]/i],
  ['lfi', /(?:^|[=/])(?:etc\/(?:passwd|shadow|hosts)|proc\/self\/|windows\/win\.ini|boot\.ini)/i],
];
const BAD_UA = /\b(?:sqlmap|nikto|nmap|masscan|zgrab|acunetix|nessus|openvas|nuclei|wpscan|dirbuster|gobuster|ffuf|feroxbuster|wfuzz|hydra|fimap|commix|jaeles|xsstrike)\b/i;

function decode(s: string) {
  let out = s;
  for (let i = 0; i < 2; i++) { try { const d = decodeURIComponent(out.replace(/\+/g, ' ')); if (d === out) break; out = d; } catch { break; } }
  return out;
}

const ipv4 = (ip: string) => { const m = ip.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/); return m ? m.slice(1).reduce((a, x) => a * 256 + Number(x), 0) : null; };
export function ipListed(ip: string, list: string[]) {
  const n = ipv4(ip.replace(/^::ffff:/, ''));
  return list.some((r) => {
    if (!r.includes('/')) return r.toLowerCase() === ip.toLowerCase() || r === ip.replace(/^::ffff:/, '');
    const [base, bits] = r.split('/'); const b = ipv4(base); const k = Number(bits);
    if (n == null || b == null || !(k >= 0 && k <= 32)) return false;
    const size = 2 ** (32 - k);
    return Math.floor(n / size) === Math.floor(b / size);
  });
}

/** Pravila bez stanja: šta odbiti bez obzira na broj zahtjeva. */
export function inspect(r: Req, env: Pick<WafEnv, 'blockIps'>): Verdict {
  if (env.blockIps.length && ipListed(r.ip, env.blockIps)) return { action: 'block', status: 403, rule: 'ip-lista' };
  if (!METHODS.has(r.method.toUpperCase())) return { action: 'block', status: 405, rule: 'metoda' };
  if (r.path.length + r.search.length > 4096) return { action: 'block', status: 414, rule: 'duga-adresa' };
  if (BAD_UA.test(r.ua)) return { action: 'block', status: 403, rule: 'alat-skener' };
  if (TRAVERSAL.test(r.path) || TRAVERSAL.test(r.search)) return { action: 'block', status: 400, rule: 'putanja' };
  const path = decode(r.path);
  if (TRAVERSAL.test(path)) return { action: 'block', status: 400, rule: 'putanja' };
  if (SCANNER_PATH.test(path) && !OWN_FILES.test(path)) return { action: 'block', status: 404, rule: 'skener-putanja' };
  const target = `${path} ${decode(r.search)}`;
  for (const [rule, re] of ATTACK) if (re.test(target)) return { action: 'block', status: 403, rule };
  return { action: 'allow' };
}

/** Brojači po IP-u u memoriji procesa (jedna instanca na Renderu). Klizni prozor od jedne minute. */
export class Limiter {
  private hits = new Map<string, { t: number; pages: number; total: number }>();
  private strikes = new Map<string, { t: number; n: number }>();
  private banned = new Map<string, number>();
  private now: () => number;
  private strikeLimit: number;
  private banMs: number;
  constructor(now: () => number = Date.now, strikeLimit = 15, banMs = 15 * 60_000) { this.now = now; this.strikeLimit = strikeLimit; this.banMs = banMs; }

  /** Da li je IP privremeno blokiran (vraća sekunde do isteka). */
  bannedFor(ip: string) { const u = this.banned.get(ip); if (!u) return 0; if (u <= this.now()) { this.banned.delete(ip); return 0; } return Math.ceil((u - this.now()) / 1000); }

  /** Okinuto pravilo: nakon strikeLimit u 5 minuta IP ide na privremenu blokadu. Vraća true kad je upravo blokiran. */
  strike(ip: string) {
    const t = this.now(); const s = this.strikes.get(ip);
    const cur = s && t - s.t < 5 * 60_000 ? { t: s.t, n: s.n + 1 } : { t, n: 1 };
    this.strikes.set(ip, cur);
    if (cur.n >= this.strikeLimit) { this.banned.set(ip, t + this.banMs); this.strikes.delete(ip); return true; }
    return false;
  }

  /** Broji zahtjev; vraća pravilo koje je prekoračeno ili null. */
  count(ip: string, isPage: boolean, env: Pick<WafEnv, 'pageLimit' | 'totalLimit'>): { rule: string; retryAfter: number } | null {
    const t = this.now(); let h = this.hits.get(ip);
    if (!h || t - h.t >= 60_000) { h = { t, pages: 0, total: 0 }; this.hits.set(ip, h); }
    h.total++; if (isPage) h.pages++;
    const retryAfter = Math.max(1, Math.ceil((h.t + 60_000 - t) / 1000));
    if (h.total > env.totalLimit) return { rule: 'previse-zahtjeva', retryAfter };
    if (isPage && h.pages > env.pageLimit) return { rule: 'previse-stranica', retryAfter };
    if (this.hits.size > 50_000) this.sweep(t);
    return null;
  }

  private sweep(t: number) {
    for (const [k, v] of this.hits) if (t - v.t >= 60_000) this.hits.delete(k);
    for (const [k, v] of this.strikes) if (t - v.t >= 5 * 60_000) this.strikes.delete(k);
    for (const [k, v] of this.banned) if (v <= t) this.banned.delete(k);
  }
}

/** Cijela odluka za jedan zahtjev. */
export function decide(r: Req, env: WafEnv, lim: Limiter): Verdict {
  if (env.mode === 'off') return { action: 'allow' };
  const ban = lim.bannedFor(r.ip);
  if (ban) return { action: 'block', status: 403, rule: 'privremena-blokada' };
  const v = inspect(r, env);
  if (v.action === 'block') { if (v.rule !== 'ip-lista') lim.strike(r.ip); return v; }
  if (r.isStatic || (env.allowIps.length && ipListed(r.ip, env.allowIps))) return { action: 'allow' };
  const over = lim.count(r.ip, r.isPage, env);
  if (over) { lim.strike(r.ip); return { action: 'limit', ...over }; }
  return { action: 'allow' };
}

const PRIVATE = /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|::1$|fc|fd|fe80:|::ffff:127\.|::ffff:10\.|::ffff:192\.168\.)/i;
/** Isto kao API (security.ts): zadnja javna adresa u X-Forwarded-For, koju je dodao Render. */
export function clientIp(xff: string | null, fallback = 'nepoznato') {
  const chain = String(xff ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  for (let i = chain.length - 1; i >= 0; i--) if (!PRIVATE.test(chain[i])) return chain[i];
  return chain[0] || fallback;
}

/** Kratak, nepovratan otisak IP-a za logove (bez punih adresa). */
export function ipTag(ip: string) {
  let h = 2166136261;
  for (let i = 0; i < ip.length; i++) { h ^= ip.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16).padStart(8, '0');
}
