/** Sprint 15, Trgovina: tipovi za kontrolne liste (F4-03) i pregled cijena (F4-04). */
export type ChecklistItem = { id: string; text: string; hint?: string; legal?: string; link?: string };
export type ChecklistSection = { title: string; items: ChecklistItem[] };
export type ChecklistSummary = { slug: string; title: string; description: string; sector: string | null; audience: string; verified: boolean; itemCount: number; updatedAt: string };
export type Checklist = Omit<ChecklistSummary, 'itemCount'> & { sections: ChecklistSection[]; legalNote: string };

export type ProductSummary = {
  proizvod: string; jedinica: string; kategorija: string | null; avg: number | null; min: number | null; max: number | null;
  n: number; dostupnost: number; prevAvg: number | null; change: number | null; history: { datum: string; avg: number | null }[];
};
export type Prices = {
  registry: { slug: string; name: string } | null; demo?: boolean; opcine: string[]; lastDate: string | null; dates: string[];
  products: ProductSummary[]; basket: { products: string[]; series: { datum: string; total: number }[] };
};
export const EMPTY_PRICES: Prices = { registry: null, opcine: [], lastDate: null, dates: [], products: [], basket: { products: [], series: [] } };
export const km = (n: number | null | undefined) => (n == null ? '—' : n.toFixed(2).replace('.', ','));
export const pct = (n: number | null | undefined) => (n == null ? '—' : `${n > 0 ? '+' : ''}${n.toFixed(1).replace('.', ',')} %`);
