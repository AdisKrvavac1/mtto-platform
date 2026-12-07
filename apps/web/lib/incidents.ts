// F3-05: zajednički tipovi i oznake sigurnosnih incidenta za CMS (oznake dolaze i iz API-ja).
import type { Tone } from '@/components/admin/ui';

export type Deadline = { due: string; hoursLeft: number; overdue: boolean } | null;
export type Labels = { categories: Record<string, string>; severity: Record<string, string>; status: Record<string, string> };
export type IncidentRow = {
  id: string; number: string; source: 'PRIJAVA' | 'INTERNO'; title: string; category: string; severity: string | null; status: string;
  personalData: boolean; reporterEmail: string | null; detectedAt: string; createdAt: string; closedAt: string | null; deadline: Deadline;
};
export const STATUS_TONE: Record<string, Tone> = { NOVO: 'error', ANALIZA: 'warning', OBUZDANO: 'blue', RIJESENO: 'success', ZATVORENO: 'gray', ODBACENO: 'gray' };
export const SEVERITY_TONE: Record<string, Tone> = { KRITICNO: 'error', VISOKO: 'warning', SREDNJE: 'blue', NISKO: 'gray' };
export const short = (s?: string) => (s ?? '').split(':')[0];
export function deadlineText(d: Deadline) {
  if (!d) return '';
  if (d.overdue) return `Rok za Agenciju istekao prije ${Math.abs(Math.round(d.hoursLeft))} h`;
  return `Agencija: još ${d.hoursLeft < 1 ? 'manje od 1' : Math.floor(d.hoursLeft)} h`;
}
