// Server-side pozivi prema NestJS API-ju.
const API = process.env.API_INTERNAL_URL || 'http://localhost:4000';

/** F2-06: objave se traže na jeziku posjetioca (API vraća prijevod ako postoji). */
async function withLang(path: string) {
  if (!path.startsWith('/posts')) return path;
  try {
    const { getLang } = await import('./lang.server');
    const { contentLang } = await import('./i18n');
    const l = contentLang(await getLang());
    return l ? `${path}${path.includes('?') ? '&' : '?'}lang=${l}` : path;
  } catch { return path; }
}

/**
 * Institucija (ADR 0037): API bira instituciju po domeni, pa server prosljeđuje domenu posjetioca.
 * Izvan zahtjeva (build, skripte) nema domene i API uzima zadanu instituciju.
 */
async function tenantHeaders(): Promise<Record<string, string>> {
  try {
    const { headers } = await import('next/headers');
    const h = await headers();
    const host = h.get('x-forwarded-host') ?? h.get('host');
    const out: Record<string, string> = host ? { 'X-Forwarded-Host': host.split(',')[0].trim() } : {};
    // sesija CMS-a (u izradi, ADR 0039): administrator platforme vidi portal i dok je za ostale zatvoren
    const cookie = h.get('cookie');
    if (cookie) out.Cookie = cookie;
    return out;
  } catch { return {}; }
}

export async function api<T = any>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${await withLang(path)}`, { cache: 'no-store', ...init, headers: { ...(await tenantHeaders()), ...(init?.headers as Record<string, string> | undefined) } });
  if (res.status === 404) throw Object.assign(new Error('Nije pronađeno'), { status: 404 });
  if (!res.ok) throw new Error(`API ${path}: ${res.status}`);
  return res.json();
}

export async function apiSafe<T>(path: string, fallback: T): Promise<T> {
  try {
    return await api<T>(path);
  } catch {
    return fallback;
  }
}

export type PostListItem = {
  id: string; slug: string; type: string; category: string; title: string; excerpt: string; coverImage: string | null;
  publishedAt: string; deadline: string | null; views: number; authorName: string; isDemo: boolean; attachmentCount?: number; pinned?: boolean;
};
export type Doc = {
  id: string; title: string; docType: string; sector: string; number: string | null; issuedAt: string | null; status: string;
  description: string; fileName: string; mimeType: string; size: number; downloads: number; isDemo: boolean; createdAt: string;
};
export type Permit = {
  id: string; registerNumber: string; operator: string; facility: string; activity: string; municipality: string; address: string;
  issuedAt: string; validUntil: string; status: string; description: string; lat: number | null; lng: number | null; isDemo: boolean; documents?: Doc[]; authority?: 'KANTON' | 'FEDERACIJA';
};
export type Facility = {
  id: string; name: string; kind: string; stars: number | null; municipality: string; address: string; rooms: number | null; beds: number | null;
  decisionNumber: string | null; decisionDate: string | null; lat: number | null; lng: number | null; isDemo: boolean;
  /** F2-13: rok važenja i status kategorije (registar „ugostiteljski-objekti“) */
  validUntil?: string | null; categoryStatus?: string | null;
};
export type MapPoint = { id: string; layer: 'TURIZAM' | 'ZASTICENO' | 'DOZVOLA' | 'PROJEKT'; name: string; description: string; lat: number; lng: number; link: string | null };
