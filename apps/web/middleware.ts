/**
 * F2-06: adrese s prefiksom jezika (/en/vijesti, /hr/...) prikazuju istu stranicu na odabranom jeziku.
 * Middleware skida prefiks (rewrite), prenosi jezik u zaglavlju i pamti izbor u kolačiću, pa i obični linkovi
 * na portalu ostaju na izabranom jeziku. /bs vraća na bosanski.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { LANG_COOKIE, RETIRED_PREFIXES, byPrefix } from './lib/i18n';
import { Limiter, clientIp, decide, ipTag, wafEnv } from './lib/waf';

// F4-15: aplikacijski WAF (lib/waf.ts, ADR 0042) radi na svim zahtjevima osim statičkih datoteka Next.js-a.
const limiter = new Limiter();
const env = wafEnv();
let logged = { t: 0, n: 0 };
function wafLog(rule: string, path: string, ip: string, action: string) {
  const t = Date.now();
  if (t - logged.t > 60_000) logged = { t, n: 0 };
  if (++logged.n > 60) return; // najviše 60 linija u minuti, da napad ne zatrpa logove
  console.log(JSON.stringify({ level: 'warn', msg: 'WAF', rule, action, mode: env.mode, path: path.slice(0, 200), ip: ipTag(ip), time: new Date(t).toISOString() }));
}

export function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const ip = clientIp(req.headers.get('x-forwarded-for'), (req as any).ip ?? 'nepoznato');
  const isStatic = !path.startsWith('/api/') && /\.[a-z0-9]{1,5}$/i.test(path);
  // lokalno (bez X-Forwarded-For) svi zahtjevi dijele isti „IP“, pa se broj ne ograničava; na Renderu zaglavlje uvijek postoji
  const local = !req.headers.get('x-forwarded-for') && process.env.NODE_ENV !== 'production';
  const isDoc = req.method === 'GET' && !path.startsWith('/api/') && !req.headers.get('rsc') && !req.headers.get('next-router-prefetch') && !isStatic;
  const v = decide({ method: req.method, path, search: req.nextUrl.search, ip, ua: req.headers.get('user-agent') ?? '', isPage: isDoc, isStatic: isStatic || local }, env, limiter);
  if (v.action !== 'allow') {
    wafLog(v.rule, path, ip, v.action);
    if (env.mode === 'block') {
      if (v.action === 'limit') return new NextResponse('Previše zahtjeva. Pokušajte ponovo za minutu.', { status: 429, headers: { 'Retry-After': String(v.retryAfter), 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
      const text = v.status === 404 ? 'Stranica nije pronađena.' : 'Zahtjev je odbijen.';
      return new NextResponse(text, { status: v.status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
    }
  }
  if (path.startsWith('/api/') || path.startsWith('/admin') || path.startsWith('/vendor') || path.startsWith('/hero') || path.startsWith('/favicon') || /\.[^/]*$/.test(path)) return NextResponse.next();
  const [, first, ...rest] = req.nextUrl.pathname.split('/');
  if (first && RETIRED_PREFIXES.includes(first.toLowerCase())) {
    const url = req.nextUrl.clone();
    url.pathname = `/${rest.join('/')}`;
    const res = NextResponse.redirect(url, 308);
    res.cookies.delete(LANG_COOKIE);
    return res;
  }
  const l = first ? byPrefix(first) : undefined;
  if (!l) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = `/${rest.join('/')}`;
  const h = new Headers(req.headers);
  h.set('x-mtto-lang', l.code);
  const res = NextResponse.rewrite(url, { request: { headers: h } });
  res.cookies.set(LANG_COOKIE, l.code, { path: '/', maxAge: 365 * 86400, sameSite: 'lax', secure: req.nextUrl.protocol === 'https:' });
  return res;
}

// WAF treba vidjeti sve osim statičkih datoteka Next.js-a; jezički prefiksi se obrađuju samo na stranicama portala (gore).
export const config = { matcher: ['/((?!_next/static|_next/image).*)'] };
