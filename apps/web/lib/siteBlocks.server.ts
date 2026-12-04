/* Server: blok iz CMS-a spojen sa zadanim vrijednostima (bez sačuvanog sadržaja vrijedi izgled iz koda). */
import { apiSafe } from './api';
import { defaultsFor, merge, type FooterBlock, type HeaderBlock, type HomeBlock } from './siteBlocks';
import { getTenant } from './features.server';

type Map = { home: HomeBlock; header: HeaderBlock; footer: FooterBlock };

export async function getBlock<K extends keyof Map>(key: K): Promise<Map[K]> {
  const r = await apiSafe<{ data: unknown }>(`/site-blocks/${key}`, { data: null });
  // zadano po instituciji: MTTO svoj sadržaj, nova institucija neutralan (ADR 0037)
  const DEF = defaultsFor(await getTenant()) as unknown as Map;
  return merge(DEF[key], r.data);
}
