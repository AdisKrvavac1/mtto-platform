import { Pool } from 'pg';
import { m0001_baseline } from './0001_baseline';
import { m0002_mfa } from './0002_mfa';
import { m0003_postgis } from './0003_postgis';
import { m0009_sectors } from './0009_sectors';
import { m0010_registries } from './0010_registries';
import { m0011_forms_cases } from './0011_forms_cases';
import { m0012_mail_outbox } from './0012_mail_outbox';
import { m0013_sprint8 } from './0013_sprint8';
import { m0014_sprint9 } from './0014_sprint9';
import { m0015_search } from './0015_search';
import { m0016_life_events } from './0016_life_events';
import { m0017_transparency } from './0017_transparency';
import { m0018_i18n } from './0018_i18n';
import { m0019_site_blocks } from './0019_site_blocks';
import { m0020_subscriptions } from './0020_subscriptions';
import { m0021_privacy } from './0021_privacy';
import { m0022_push } from './0022_push';
import { m0023_categorization } from './0023_categorization';
import { m0024_footer_links } from './0024_footer_links';
import { m0025_trade } from './0025_trade';
import { m0026_environment } from './0026_environment';
import { m0027_consultations } from './0027_consultations';
import { m0028_inspection } from './0028_inspection';
import { m0029_cms_f2 } from './0029_cms_f2';
import { m0030_calendar } from './0030_calendar';
import { m0031_staff } from './0031_staff';
import { m0032_user_modules } from './0032_user_modules';
import { m0033_notifications } from './0033_notifications';
import { m0034_calendar_repeat } from './0034_calendar_repeat';
import { m0035_cms_accent } from './0035_cms_accent';
import { m0036_tenant_features } from './0036_tenant_features';
import { m0037_transport } from './0037_transport';
import { m0038_tenant_delete } from './0038_tenant_delete';
import { m0039_maintenance } from './0039_maintenance';
import { m0040_security_incidents } from './0040_security_incidents';
import { m0041_contact_links } from './0041_contact_links';
import { m0008_document_center } from './0008_document_center';
import { m0007_post_workflow } from './0007_post_workflow';
import { m0006_tenants } from './0006_tenants';
import { m0005_rbac_audit } from './0005_rbac_audit';
import { m0004_file_storage } from './0004_file_storage';

/**
 * Verzionisane migracije baze (ADR 0002).
 * Svaka migracija se izvršava jednom, u transakciji, i bilježi u schema_migrations.
 * Nove promjene sheme idu ISKLJUČIVO kao nova datoteka s narednim brojem; postojeće se ne mijenjaju.
 */
/** optional: migracija koja može javiti MTTO_SKIP (npr. nedostaje proširenje baze) — tada se preskače bez greške. */
export type Migration = { id: string; up: string; optional?: boolean };

export const MIGRATIONS: Migration[] = [m0001_baseline, m0002_mfa, m0003_postgis, m0004_file_storage, m0005_rbac_audit, m0006_tenants, m0007_post_workflow, m0008_document_center, m0009_sectors, m0010_registries, m0011_forms_cases, m0012_mail_outbox, m0013_sprint8, m0014_sprint9, m0015_search, m0016_life_events, m0017_transparency, m0018_i18n, m0019_site_blocks, m0020_subscriptions, m0021_privacy, m0022_push, m0023_categorization, m0024_footer_links, m0025_trade, m0026_environment, m0027_consultations, m0028_inspection, m0029_cms_f2, m0030_calendar, m0031_staff, m0032_user_modules, m0033_notifications, m0034_calendar_repeat, m0035_cms_accent, m0036_tenant_features, m0037_transport, m0038_tenant_delete, m0039_maintenance, m0040_security_incidents, m0041_contact_links];

const LOCK_KEY = 72_031_001; // pg_advisory_lock: sprječava da dvije instance migriraju istovremeno

export async function migrate(pool: Pool, log: (m: string) => void = (m) => console.log(`[migracije] ${m}`)) {
  const c = await pool.connect();
  try {
    await c.query("SELECT set_config('app.tenant', '*', false)");
    await c.query('SELECT pg_advisory_lock($1)', [LOCK_KEY]);
    await c.query(`CREATE TABLE IF NOT EXISTS schema_migrations ("id" text PRIMARY KEY, "appliedAt" timestamptz NOT NULL DEFAULT now())`);
    const done = new Set((await c.query<{ id: string }>('SELECT "id" FROM schema_migrations')).rows.map((r) => r.id));
    for (const m of MIGRATIONS) {
      if (done.has(m.id)) continue;
      try {
        await c.query('BEGIN');
        await c.query(m.up);
        await c.query('INSERT INTO schema_migrations ("id") VALUES ($1)', [m.id]);
        await c.query('COMMIT');
        log(`primijenjena ${m.id}`);
      } catch (e) {
        await c.query('ROLLBACK');
        const msg = (e as Error).message ?? '';
        if (m.optional && msg.includes('MTTO_SKIP')) { log(`preskočena ${m.id}: ${msg.replace('MTTO_SKIP: ', '')}`); continue; }
        throw new Error(`Migracija ${m.id} nije uspjela: ${(e as Error).message}`);
      }
    }
  } finally {
    await c.query('SELECT pg_advisory_unlock($1)', [LOCK_KEY]).catch(() => {});
    await c.query("SELECT set_config('app.tenant', '', false)").catch(() => {});
    c.release();
  }
}
