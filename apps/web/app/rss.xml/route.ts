import { apiSafe, type PostListItem } from '@/lib/api';

/** F4-11: RSS 2.0 feed objava (/rss.xml, /rss.xml?type=JAVNI_POZIV). Bez kolačića i praćenja. */
export const dynamic = 'force-dynamic';
const TYPES: Record<string, string> = { VIJEST: 'Vijesti', JAVNI_POZIV: 'Javni pozivi i konkursi', SAOPCENJE: 'Saopćenja' };
const esc = (s: string) => String(s ?? '').replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]!);

export async function GET(req: Request) {
  const url = new URL(req.url);
  const type = url.searchParams.get('type') ?? '';
  const t = TYPES[type] ? type : '';
  const base = (process.env.PUBLIC_URL || `${url.protocol}//${url.host}`).replace(/\/$/, '');
  const data = await apiSafe<{ items: PostListItem[] }>(`/posts?limit=30${t ? `&type=${t}` : ''}`, { items: [] });
  const items = data.items.filter((p) => !/^test/i.test(p.title));
  const title = `MTTO HNK — ${t ? TYPES[t] : 'sve objave'}`;
  const self = `${base}/rss.xml${t ? `?type=${t}` : ''}`;
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${esc(title)}</title>
<link>${base}/vijesti${t ? `?type=${t}` : ''}</link>
<atom:link href="${esc(self)}" rel="self" type="application/rss+xml"/>
<description>Objave Ministarstva trgovine, turizma i zaštite okoliša Hercegovačko-neretvanskog kantona</description>
<language>bs</language>
${items[0] ? `<lastBuildDate>${new Date(items[0].publishedAt).toUTCString()}</lastBuildDate>` : ''}
${items.map((p) => `<item>
<title>${esc(p.title)}</title>
<link>${base}/vijesti/${esc(p.slug)}</link>
<guid isPermaLink="true">${base}/vijesti/${esc(p.slug)}</guid>
<pubDate>${new Date(p.publishedAt).toUTCString()}</pubDate>
<category>${esc(TYPES[p.type] ?? p.category)}</category>
${p.excerpt ? `<description>${esc(p.excerpt)}</description>` : ''}
</item>`).join('\n')}
</channel>
</rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=600' } });
}
