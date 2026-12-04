import { cache } from 'react';
import { notFound } from 'next/navigation';
import { apiSafe } from './api';

export type TenantInfo = { id: string; name: string; shortName: string; demo?: boolean; theme?: { logo?: string }; features?: string[] };

/** Institucija za ovu domenu (jednom po zahtjevu). */
export const getTenant = cache(() => apiSafe<TenantInfo | null>('/tenant', null));

/** Uključeni moduli institucije za ovu domenu. null = API ne zna (sve vidljivo). */
export const getFeatures = cache(async (): Promise<string[] | null> => {
  const t = await getTenant();
  return Array.isArray(t?.features) ? t!.features : null;
});

/** Stranica modula: ako modul nije uključen za instituciju, stranica ne postoji. */
export async function requireFeature(key: string) {
  const f = await getFeatures();
  if (f && !f.includes(key)) notFound();
}
