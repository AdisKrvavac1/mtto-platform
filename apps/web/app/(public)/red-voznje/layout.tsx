// Katalog modula (ADR 0037/0038): stranica postoji samo kad je modul 'promet' uključen za instituciju.
import { requireFeature } from '@/lib/features.server';

export default async function FeatureLayout({ children }: { children: React.ReactNode }) {
  await requireFeature('promet');
  return children;
}
