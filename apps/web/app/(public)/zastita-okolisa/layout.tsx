// Katalog modula (ADR 0037): stranica postoji samo kad je modul 'okolis' uključen za instituciju.
import { requireFeature } from '@/lib/features.server';

export default async function FeatureLayout({ children }: { children: React.ReactNode }) {
  await requireFeature('okolis');
  return children;
}
