/**
 * Kontrolna ploča po ulozi (ADR 0034): metrike za odabrani period uz poređenje s prethodnim periodom,
 * mjerači (rokovi u e-pisarnici, izvršenje plana inspekcije, pročitanost internih obavijesti),
 * kretanje po danima/sedmicama i aktivnost iz dnevnika. Samo moduli koje korisnik smije vidjeti.
 */
import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { Db } from './db';
import { AuthGuard } from './auth';
import { Can, allowedModule, can, type Module } from './rbac';
import { InspectionResultsController } from './inspection';

export const PERIODS = [7, 30, 90] as const;
/** Promjena u postocima prema prethodnom periodu (null kad nema osnove za poređenje). */
export function change(cur: number, prev: number): number | null {
  if (!prev) return cur ? null : 0;
  return Math.round(((cur - prev) / prev) * 100);
}

@Controller('admin/overview')
@UseGuards(AuthGuard)
export class OverviewController {
  constructor(private db: Db) {}

  @Get()
  @Can('kontrolna', 'read')
  async overview(@Query('days') d: string, @Req() req: any) {
    const days = (PERIODS as readonly number[]).includes(Number(d)) ? Number(d) : 30;
    const u = req.user; const ok = (m: Module) => can(u.role, m, 'read') && allowedModule(u.role, u.modules, m);
    const P = [days];
    // [trenutni, prethodni] broj u periodu za kolonu datuma
    const pair = async (table: string, col: string, extra = '') => {
      const r = await this.db.one<{ cur: number; prev: number }>(`SELECT count(*) FILTER (WHERE "${col}" >= now() - make_interval(days => $1))::int cur,
        count(*) FILTER (WHERE "${col}" < now() - make_interval(days => $1) AND "${col}" >= now() - make_interval(days => $1 * 2))::int prev
        FROM ${table} WHERE "${col}" >= now() - make_interval(days => $1 * 2) ${extra}`, P).catch(() => ({ cur: 0, prev: 0 }));
      return r ?? { cur: 0, prev: 0 };
    };
    const metrics: { key: string; label: string; value: number; prev: number; change: number | null; href: string; hint?: string }[] = [];
    const push = (key: string, label: string, r: { cur: number; prev: number }, href: string, hint?: string) => metrics.push({ key, label, value: r.cur, prev: r.prev, change: change(r.cur, r.prev), href, hint });
    if (ok('objave')) push('objave', 'Objavljeno', await pair('posts', 'publishedAt', `AND "status"='OBJAVLJENO'`), '/admin/objave');
    if (ok('predmeti')) {
      push('predmeti', 'Zaprimljeni predmeti', await pair('cases', 'receivedAt'), '/admin/predmeti');
      push('zatvoreni', 'Riješeni predmeti', await pair('cases', 'closedAt'), '/admin/predmeti');
    }
    if (ok('dokumenti')) push('dokumenti', 'Novi dokumenti', await pair('documents', 'createdAt'), '/admin/dokumenti');
    if (ok('eko')) push('eko', 'Prijave građana', await pair('eco_reports', 'createdAt'), '/admin/eko-rizik');
    if (ok('pretplate')) push('pretplate', 'Novi pretplatnici', await pair('subscribers', 'confirmedAt'), '/admin/pretplatnici');
    if (ok('objave')) {
      const c = await pair('consultation_comments', 'createdAt').catch(() => ({ cur: 0, prev: 0 }));
      if (c.cur || c.prev) push('primjedbe', 'Primjedbe u konsultacijama', c, '/admin/konsultacije');
    }

    const gauges: { key: string; label: string; value: number | null; detail: string; href: string }[] = [];
    if (ok('predmeti')) {
      const r = await this.db.one<{ n: number; onTime: number; open: number; overdue: number }>(`SELECT count(*) FILTER (WHERE "closedAt" >= now() - make_interval(days => $1))::int n,
        count(*) FILTER (WHERE "closedAt" >= now() - make_interval(days => $1) AND "closedAt" <= "dueAt")::int "onTime",
        count(*) FILTER (WHERE "status" IN ('ZAPRIMLJEN','U_OBRADI','DOPUNA'))::int open,
        count(*) FILTER (WHERE "status" IN ('ZAPRIMLJEN','U_OBRADI','DOPUNA') AND "dueAt" < now())::int overdue FROM cases`, P);
      gauges.push({ key: 'rokovi', label: 'Predmeti riješeni u roku', value: r?.n ? Math.round((100 * r.onTime) / r.n) : null, detail: r?.n ? `${r.onTime} od ${r.n} riješenih · ${r.overdue} otvorenih s isteklim rokom` : `Nema riješenih u periodu · ${r?.open ?? 0} otvorenih`, href: '/admin/predmeti' });
    }
    if (ok('registri')) {
      const res = await new InspectionResultsController(this.db).results(String(new Date().getFullYear())).catch(() => null);
      const t = res?.total;
      gauges.push({ key: 'inspekcija', label: `Izvršenje plana inspekcije ${res?.year ?? ''}`.trim(), value: t?.izvrsenje ?? null, detail: t?.planirano ? `${t.nadzora ?? 0} od ${t.planirano} planiranih nadzora${res?.demo ? ' (demo podaci)' : ''}` : 'Plan nadzora nije unesen', href: '/admin/registri' });
    }
    {
      const mine = u.role === 'ADMIN' ? '' : `AND n."authorId"=$2`;
      const r = await this.db.one<{ total: number; read: number; notices: number }>(`SELECT count(*)::int total, count(r."readAt")::int read, count(DISTINCT n."id")::int notices
        FROM notices n JOIN notice_recipients r ON r."noticeId"=n."id" JOIN employees e ON e."id"=r."employeeId"
        WHERE n."createdAt" >= now() - make_interval(days => $1) ${mine} AND EXISTS (SELECT 1 FROM users x WHERE lower(x."email")=lower(e."email") AND x."active")`, u.role === 'ADMIN' ? P : [days, u.sub]).catch(() => null);
      if (r?.notices) gauges.push({ key: 'obavijesti', label: u.role === 'ADMIN' ? 'Pročitanost internih obavijesti' : 'Pročitanost vaših obavijesti', value: r.total ? Math.round((100 * r.read) / r.total) : null, detail: `${r.read} od ${r.total} primalaca s nalogom · ${r.notices} obavijesti`, href: '/admin/postavke?tab=obavijesti' });
    }

    // kretanje: po danu (7, 30) ili sedmici (90)
    const step = days === 90 ? 'week' : 'day';
    const series: { label: string; key: string; points: { t: string; n: number }[] }[] = [];
    const ser = async (key: string, label: string, table: string, col: string, extra = '') => {
      const pts = await this.db.q<{ t: string; n: number }>(`SELECT to_char(g, 'YYYY-MM-DD') t, coalesce(x.n,0)::int n FROM generate_series(date_trunc('${step}', now() - make_interval(days => $1 - 1)), date_trunc('${step}', now()), interval '1 ${step}') g
        LEFT JOIN (SELECT date_trunc('${step}', "${col}") d, count(*) n FROM ${table} WHERE "${col}" >= now() - make_interval(days => $1 + 7) ${extra} GROUP BY 1) x ON x.d = g ORDER BY g`, P).catch(() => []);
      series.push({ key, label, points: pts });
    };
    if (ok('objave')) await ser('objave', 'Objave', 'posts', 'publishedAt', `AND "status"='OBJAVLJENO'`);
    if (ok('predmeti')) await ser('predmeti', 'Predmeti', 'cases', 'receivedAt');
    if (ok('eko')) await ser('eko', 'Prijave', 'eco_reports', 'createdAt');

    const activity = await this.db.q(`SELECT "id","userName","action","target","entity","entityId","createdAt" FROM audit_log
      WHERE "createdAt" >= now() - make_interval(days => $1) ${can(u.role, 'dnevnik', 'read') ? '' : `AND "userId"=$2`} ORDER BY "createdAt" DESC LIMIT 12`, can(u.role, 'dnevnik', 'read') ? P : [days, u.sub]);

    const upcoming = await this.db.q(`SELECT e."id",e."title",e."kind",e."startsAt",e."allDay",e."location" FROM calendar_events e
      WHERE NOT e."archived" AND e."startsAt" >= date_trunc('day', now()) AND e."startsAt" < now() + interval '7 days'
        AND (e."ownerId"=$1 OR e."visibility"='JAVNO' OR EXISTS (SELECT 1 FROM calendar_event_users p WHERE p."eventId"=e."id" AND p."userId"=$1)) ORDER BY e."startsAt" LIMIT 5`, [u.sub]);

    // karta: prijave građana u periodu i dozvole koje ističu u 90 dana (samo s koordinatama)
    const places: { id: string; kind: 'PRIJAVA' | 'DOZVOLA'; title: string; sub: string; lat: number; lng: number; href: string }[] = [];
    if (ok('eko')) places.push(...await this.db.q<any>(`SELECT "id",'PRIJAVA' "kind","code"||' · '||"municipality" "title","status" "sub","lat","lng",'/admin/eko-rizik' "href" FROM eco_reports
      WHERE "lat" IS NOT NULL AND "lng" IS NOT NULL AND "createdAt" >= now() - make_interval(days => $1) ORDER BY "createdAt" DESC LIMIT 200`, P).catch(() => []));
    if (ok('registri')) places.push(...await this.db.q<any>(`SELECT "id",'DOZVOLA' "kind","operator" "title",'Ističe '||to_char("validUntil",'DD.MM.YYYY.') "sub","lat","lng",'/admin/registri/okolisne-dozvole' "href" FROM permits
      WHERE "lat" IS NOT NULL AND "lng" IS NOT NULL AND "status" IN ('VAZECA','U_OBNOVI') AND "validUntil" < now() + interval '90 days' ORDER BY "validUntil" LIMIT 100`).catch(() => []));

    return { days, step, places, metrics, gauges, series, activity, upcoming, scope: can(u.role, 'dnevnik', 'read') ? 'sve' : 'moje' };
  }
}
