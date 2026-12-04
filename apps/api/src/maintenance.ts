/**
 * Režim „U izradi“ (ADR 0039). Dok je uključen za instituciju, API odgovara samo administratoru platforme;
 * svima ostalima 503 s kodom MAINTENANCE. Prolaze samo zdravlje servisa, podatak o instituciji (portal iz njega
 * zna da prikaže stranicu „U izradi“), prijava i odjava, i izvještaji preglednika.
 */
import { CanActivate, ExecutionContext, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Db, currentTenant } from './db';
import { loadUser, readSession } from './auth';
import { tenantInfo } from './tenant';

const OPEN = ['/health', '/tenant', '/auth/login', '/auth/mfa/verify', '/auth/logout', '/csp-report', '/client-errors'];
export const maintenanceError = () => new ServiceUnavailableException({ statusCode: 503, code: 'MAINTENANCE', message: 'Portal je u izradi. Pristup ima samo administrator platforme.' });

export const openPath = (path: string) => OPEN.some((p) => path === p || path.startsWith(`${p}/`) || path.startsWith(`${p}?`));

@Injectable()
export class MaintenanceGuard implements CanActivate {
  constructor(private db: Db, private jwt: JwtService) {}
  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    if (ctx.getType() !== 'http') return true;
    const t = await tenantInfo(this.db, currentTenant());
    if (!t.maintenance) return true;
    const req = ctx.switchToHttp().getRequest();
    if (openPath(String(req.path ?? req.url ?? ''))) return true;
    try {
      const u = await loadUser(this.db, await readSession(this.jwt, req));
      if (u.platformAdmin) return true;
    } catch { /* bez sesije ili istekla: isto kao posjetilac */ }
    throw maintenanceError();
  }
}
