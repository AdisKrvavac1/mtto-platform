// Katalog modula (ADR 0037): stranica postoji samo kad je modul 'trgovina' uključen za instituciju.
import { requireFeature } from '@/lib/features.server';

export default async function FeatureLayout({ children }: { children: React.ReactNode }) {
  await requireFeature('trgovina');
  return children;
}
