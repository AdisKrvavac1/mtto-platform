/** F4-07: javne konsultacije. */
export type Phase = 'NAJAVLJENA' | 'OTVORENA' | 'ZATVORENA' | 'IZVJESTAJ';
export const PHASE: Record<Phase, { label: string; tone: 'blue' | 'success' | 'gray' | 'brand' }> = {
  NAJAVLJENA: { label: 'Najavljene', tone: 'blue' }, OTVORENA: { label: 'U toku', tone: 'success' }, ZATVORENA: { label: 'Rok istekao, izvještaj u izradi', tone: 'gray' }, IZVJESTAJ: { label: 'Izvještaj objavljen', tone: 'brand' },
};
export const KINDS: Record<string, string> = { PROPIS: 'Nacrt propisa', PLAN: 'Plan ili strategija', DOZVOLA: 'Zahtjev za okolišnu dozvolu', OSTALO: 'Ostalo' };
export const COMMENT_STATUS: Record<string, { label: string; tone: 'gray' | 'success' | 'warning' | 'error' | 'blue' }> = {
  PRIMLJENA: { label: 'Primljena', tone: 'gray' }, PRIHVACENA: { label: 'Prihvaćena', tone: 'success' }, DJELIMICNO: { label: 'Djelimično prihvaćena', tone: 'warning' },
  ODBIJENA: { label: 'Nije prihvaćena', tone: 'error' }, NIJE_PREDMET: { label: 'Nije predmet konsultacija', tone: 'blue' },
};
export type ConsultationSummary = { slug: string; title: string; kind: string; kindLabel: string; summary: string; sector: string | null; opensAt: string; closesAt: string; reportPublishedAt: string | null; isDemo: boolean; commentCount: number; phase: Phase };
export type PublicComment = { id: string; author: string; section: string; text: string; status: string; statusLabel: string; response: string; createdAt: string };
export type Consultation = ConsultationSummary & {
  body: string; documents: { label: string; url: string }[]; reportSummary: string; permit: { id: string; registerNumber: string; operator: string; facility: string; municipality: string } | null;
  stats: Record<string, number> | null; comments: PublicComment[];
};
