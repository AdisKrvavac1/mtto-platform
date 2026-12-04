// Katalog modula (ADR 0037): stranica postoji samo kad je modul 'inspekcija' uključen za instituciju.
import { requireFeature } from '@/lib/features.server';

export default async function FeatureLayout({ children }: { children: React.ReactNode }) {
  await requireFeature('inspekcija');
  return children;
}
