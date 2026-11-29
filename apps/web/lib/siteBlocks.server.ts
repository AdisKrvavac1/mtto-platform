/* Server: blok iz CMS-a spojen sa zadanim vrijednostima (bez sačuvanog sadržaja vrijedi izgled iz koda). */
import { apiSafe } from './api';
import { DEFAULT_FOOTER, DEFAULT_HEADER, DEFAULT_HOME, merge, type FooterBlock, type HeaderBlock, type HomeBlock } from './siteBlocks';

const DEF = { home: DEFAULT_HOME, header: DEFAULT_HEADER, footer: DEFAULT_FOOTER };
type Map = { home: HomeBlock; header: HeaderBlock; footer: FooterBlock };

export async function getBlock<K extends keyof Map>(key: K): Promise<Map[K]> {
  const r = await apiSafe<{ data: unknown }>(`/site-blocks/${key}`, { data: null });
  return merge(DEF[key] as Map[K], r.data);
}
