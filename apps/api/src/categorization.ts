/**
 * F4-01: tok kategorizacije smještajnog objekta, na postojećem predmetu iz obrasca „Zahtjev za kategorizaciju“.
 *
 * 1. Komisijski pregled: referent zakazuje termin i mjesto, upisuje članove komisije; podnosilac dobija obavještenje
 *    i vidi termin pri praćenju statusa. Nakon pregleda se upisuju nalaz i preporučena kategorija.
 * 2. Rješenje: kategorija, broj i datum rješenja, rok važenja. Objekt se upisuje u javni registar
 *    kategoriziranih smještajnih objekata ili se postojeći zapis obnavlja (rekategorizacija).
 * 3. Podsjetnik: 90 i 30 dana prije isteka kategorije podnosilac dobija e-mail; nakon isteka status u registru
 *    prelazi u „Istekla“.
 * Rokovi, sastav komisije i rok važenja kategorije određuju se propisom (provjeriti s Ministarstvom).
 */
import { BadRequestException, Body, Controller, Get, Injectable, NotFoundException, OnModuleInit, Param, Post, Req, UseGuards } from '@nestjs/common';
import { Db, id } from './db';
import { AuthGuard } from './auth';
import { AuditService } from './audit';
import { Can } from './rbac';
import { assertScope } from './sectors';
import { Field, parseDate, searchText, validateEntry } from './registry-core';
import { footer, queueMail } from './mail';
import { logJson } from './observability';
import { Feature } from './catalog';

export const CATEGORIZATION_FORM = 'zahtjev-za-kategorizaciju';
export const ACCOMMODATION_REGISTRY = 'ugostiteljski-objekti';
const RECOMMENDED = ['1', '2', '3', '4', '5', 'NE_ISPUNJAVA'] as const;
const STARS = ['1', '2', '3', '4', '5'];

const site = () => (process.env.PUBLIC_URL || 'https://mtto-platform.onrender.com').replace(/\/$/, '');
const fmtDate = (d: string | Date) => new Date(d).toLocaleDateString('bs-BA', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Sarajevo' }).replace(/\.$/, '');
const fmtDateTime = (d: string | Date) => new Date(d).toLocaleString('bs-BA', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Sarajevo' });
export const starsLabel = (k: string) => `${k} ${k === '1' ? 'zvjezdica' : Number(k) < 5 ? 'zvjezdice' : 'zvjezdica'}`;

/* ───────── Čiste funkcije (testirane) ───────── */

export type InspectionInput = { scheduledAt: Date; location: string; members: string[] };
export function cleanInspection(b: any, now = new Date()): InspectionInput {
  const at = new Date(String(b?.scheduledAt ?? ''));
  if (isNaN(at.getTime())) throw new BadRequestException('Unesite datum i vrijeme pregleda.');
  if (at.getTime() < now.getTime() - 86400_000) throw new BadRequestException('Termin pregleda je u prošlosti.');
  if (at.getTime() > now.getTime() + 366 * 86400_000) throw new BadRequestException('Termin pregleda je dalje od godinu dana.');
  const location = String(b?.location ?? '').trim().slice(0, 300);
  if (location.length < 3) throw new BadRequestException('Unesite mjesto pregleda (adresu objekta).');
  const raw: string[] = Array.isArray(b?.members) ? b.members : String(b?.members ?? '').split(/[\n,;]+/);
  const members = [...new Set(raw.map((m) => String(m).trim().slice(0, 120)).filter(Boolean))].slice(0, 10);
  if (!members.length) throw new BadRequestException('Upišite barem jednog člana komisije.');
  return { scheduledAt: at, location, members };
}

export type DecisionInput = { kategorija: string; rjesenje: string; datumRjesenja: string; vrijediDo: string };
export function cleanDecision(b: any): DecisionInput {
  const kategorija = String(b?.kategorija ?? '');
  if (!STARS.includes(kategorija)) throw new BadRequestException('Odaberite kategoriju (1 do 5 zvjezdica).');
  const rjesenje = String(b?.rjesenje ?? '').trim().slice(0, 80);
  if (rjesenje.length < 3) throw new BadRequestException('Unesite broj rješenja.');
  const datumRjesenja = parseDate(String(b?.datumRjesenja ?? ''));
  const vrijediDo = parseDate(String(b?.vrijediDo ?? ''));
  if (!datumRjesenja) throw new BadRequestException('Unesite datum rješenja.');
  if (!vrijediDo) throw new BadRequestException('Unesite do kada kategorija vrijedi.');
  if (vrijediDo <= datumRjesenja) throw new BadRequestException('Rok važenja mora biti nakon datuma rješenja.');
  return { kategorija, rjesenje, datumRjesenja, vrijediDo };
}

/** Podaci za registar: objekt iz zahtjeva + kategorija iz rješenja. */
export function registryData(caseData: Record<string, any>, d: DecisionInput) {
  return {
    naziv: caseData.nazivObjekta, vrsta: caseData.vrsta, opcina: caseData.opcina, adresa: caseData.adresa,
    jedinice: caseData.jedinice, lezaji: caseData.lezaji,
    kategorija: d.kategorija, rjesenje: d.rjesenje, datumRjesenja: d.datumRjesenja, vrijediDo: d.vrijediDo, status: 'Važeća',
  };
}

/** Koji podsjetnik ide danas: '90', '30', 'ISTEKLA' ili ništa. Datumi kao YYYY-MM-DD. */
export function reminderKind(validTo: string, today: string): '90' | '30' | 'ISTEKLA' | null {
  const days = Math.round((Date.parse(`${validTo}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400_000);
  if (isNaN(days)) return null;
  if (days < 0) return 'ISTEKLA';
  if (days <= 30) return '30';
  if (days <= 90) return '90';
  return null;
}

export function reminderMail(kind: '90' | '30' | 'ISTEKLA', e: { naziv: string; kategorija: string; vrijediDo: string; rjesenje: string }) {
  const zahtjev = `${site()}/e-usluge/obrasci/${CATEGORIZATION_FORM}`;
  if (kind === 'ISTEKLA') return {
    subject: `Kategorija objekta „${e.naziv}“ je istekla`,
    text: [`Poštovani,`, '', `kategorija objekta „${e.naziv}“ (${starsLabel(e.kategorija)}, rješenje ${e.rjesenje}) istekla je ${fmtDate(e.vrijediDo)}.`,
      'U javnom registru objekt je sada označen kao objekt s isteklom kategorijom.', '', `Novi zahtjev za kategorizaciju: ${zahtjev}`, footer()].join('\n'),
  };
  return {
    subject: `Kategorija objekta „${e.naziv}“ ističe ${fmtDate(e.vrijediDo)}`,
    text: [`Poštovani,`, '', `kategorija objekta „${e.naziv}“ (${starsLabel(e.kategorija)}, rješenje ${e.rjesenje}) vrijedi do ${fmtDate(e.vrijediDo)}, za ${kind} dana ili manje.`,
      'Da objekt ne ostane bez kategorije, zahtjev za novu kategorizaciju podnesite na vrijeme.', '', `Zahtjev: ${zahtjev}`, footer()].join('\n'),
  };
}

/* ───────── CMS ───────── */

type CaseRow = { id: string; number: string; sector: string | null; status: string; data: Record<string, any>; applicantEmail: string | null; registryEntryId: string | null; isDemo: boolean; slug: string };
type Reg = { id: string; name: string; fields: Field[]; titleField: string | null };

@Feature('inspekcija')
@Controller('admin/cases/:id/categorization')
@UseGuards(AuthGuard)
export class CategorizationController {
  constructor(private db: Db, private audit: AuditService) {}

  private async load(cid: string) {
    const k = await this.db.one<CaseRow>(
      `SELECT c."id",c."number",c."sector",c."status",c."data",c."applicantEmail",c."registryEntryId",c."isDemo",f."slug" FROM cases c JOIN forms f ON f."id"=c."formId" WHERE c."id"=$1`, [cid]);
    if (!k) throw new NotFoundException('Predmet nije pronađen.');
    if (k.slug !== CATEGORIZATION_FORM) throw new BadRequestException('Predmet nije zahtjev za kategorizaciju.');
    return k;
  }
  private registry() {
    return this.db.one<Reg>(`SELECT "id","name","fields","titleField" FROM registries WHERE "slug"=$1`, [ACCOMMODATION_REGISTRY]);
  }
  private event(k: CaseRow, req: any, kind: string, note: string, isPublic: boolean) {
    return this.db.insert('case_events', { id: id(), caseId: k.id, kind, note, public: isPublic, actorId: req.user.sub, actorName: req.user.name }, `"id"`);
  }

  @Get()
  @Can('predmeti', 'read')
  async get(@Param('id') cid: string) {
    const k = await this.load(cid);
    const reg = await this.registry();
    const [inspections, entry, candidates] = await Promise.all([
      this.db.q(`SELECT * FROM categorization_inspections WHERE "caseId"=$1 ORDER BY "scheduledAt"`, [cid]),
      k.registryEntryId ? this.db.one(`SELECT "id","data","status" FROM registry_entries WHERE "id"=$1`, [k.registryEntryId]) : null,
      // rekategorizacija: postojeći zapisi s istim nazivom u istoj općini
      reg && !k.registryEntryId && k.data.nazivObjekta
        ? this.db.q(`SELECT "id","data" FROM registry_entries WHERE "registryId"=$1 AND "status"='AKTIVAN' AND lower("data"->>'naziv')=lower($2) AND COALESCE("data"->>'opcina','')=COALESCE($3,'') LIMIT 5`,
          [reg.id, String(k.data.nazivObjekta), k.data.opcina ?? null])
        : [],
    ]);
    return { inspections, entry, candidates, registry: reg ? { id: reg.id, name: reg.name } : null, done: inspections.some((i: any) => i.status === 'OBAVLJEN') };
  }

  @Post('inspections')
  @Can('predmeti', 'write')
  async schedule(@Param('id') cid: string, @Body() b: any, @Req() req: any) {
    const k = await this.load(cid);
    assertScope(req.user, k.sector, 'predmete');
    if (!['ZAPRIMLJEN', 'U_OBRADI', 'DOPUNA'].includes(k.status)) throw new BadRequestException('Predmet je zatvoren.');
    const i = cleanInspection(b);
    if (await this.db.one(`SELECT 1 FROM categorization_inspections WHERE "caseId"=$1 AND "status"='PLANIRAN'`, [cid]))
      throw new BadRequestException('Pregled je već zakazan. Upišite nalaz ili otkažite postojeći termin.');
    await this.db.insert('categorization_inspections', { id: id(), caseId: cid, scheduledAt: i.scheduledAt, location: i.location, members: i.members, createdBy: req.user.sub }, `"id"`);
    if (k.status === 'ZAPRIMLJEN') {
      await this.db.q(`UPDATE cases SET "status"='U_OBRADI',"updatedAt"=now() WHERE "id"=$1`, [cid]);
      await this.db.insert('case_events', { id: id(), caseId: cid, kind: 'STATUS', fromStatus: 'ZAPRIMLJEN', toStatus: 'U_OBRADI', note: 'Predmet je u obradi.', public: true, actorId: req.user.sub, actorName: req.user.name }, `"id"`);
    }
    const note = `Zakazan komisijski pregled objekta: ${fmtDateTime(i.scheduledAt)}, ${i.location}. Molimo da odgovorna osoba bude prisutna i da su dostupni svi smještajni kapaciteti.`;
    await this.event(k, req, 'PREGLED', note, true);
    await this.event(k, req, 'BILJESKA', `Komisija: ${i.members.join(', ')}`, false);
    if (k.applicantEmail) await queueMail(this.db, {
      to: k.applicantEmail, ref: k.id, subject: `Predmet ${k.number}: zakazan pregled objekta`,
      text: ['Poštovani,', '', note, '', 'Ako termin ne odgovara, javite se Ministarstvu odgovorom na ovu poruku što prije.', '',
        `Predmet: ${k.number}`, `Status i historija: ${site()}/e-usluge/status?broj=${encodeURIComponent(k.number)}`, footer()].join('\n'),
    });
    await this.audit.log(req, { action: 'Zakazao/la komisijski pregled', entity: 'predmeti', entityId: cid, target: `${k.number}: ${fmtDateTime(i.scheduledAt)}` });
    return this.get(cid);
  }

  /** Nalaz pregleda (OBAVLJEN) ili otkazivanje termina (OTKAZAN). */
  @Post('inspections/:iid')
  @Can('predmeti', 'write')
  async record(@Param('id') cid: string, @Param('iid') iid: string, @Body() b: any, @Req() req: any) {
    const k = await this.load(cid);
    assertScope(req.user, k.sector, 'predmete');
    const ins = await this.db.one<{ status: string; scheduledAt: string }>(`SELECT "status","scheduledAt" FROM categorization_inspections WHERE "id"=$1 AND "caseId"=$2`, [iid, cid]);
    if (!ins) throw new NotFoundException('Pregled nije pronađen.');
    if (ins.status !== 'PLANIRAN') throw new BadRequestException('Pregled je već zaključen.');
    const status = String(b?.status ?? '');
    const findings = String(b?.findings ?? '').trim().slice(0, 8000);
    if (status === 'OBAVLJEN') {
      const recommended = String(b?.recommended ?? '');
      if (!(RECOMMENDED as readonly string[]).includes(recommended)) throw new BadRequestException('Odaberite preporuku komisije.');
      if (findings.length < 10) throw new BadRequestException('Upišite nalaz komisije (najmanje 10 znakova).');
      if (new Date(ins.scheduledAt).getTime() > Date.now() + 3600_000) throw new BadRequestException('Nalaz se upisuje nakon termina pregleda.');
      await this.db.q(`UPDATE categorization_inspections SET "status"='OBAVLJEN',"recommended"=$2,"findings"=$3,"updatedAt"=now() WHERE "id"=$1`, [iid, recommended, findings]);
      await this.event(k, req, 'PREGLED', 'Komisijski pregled je obavljen. Slijedi izrada rješenja.', true);
      await this.event(k, req, 'BILJESKA', `Preporuka komisije: ${recommended === 'NE_ISPUNJAVA' ? 'objekt ne ispunjava uslove' : starsLabel(recommended)}.\n${findings}`, false);
    } else if (status === 'OTKAZAN') {
      if (findings.length < 5) throw new BadRequestException('Upišite razlog otkazivanja.');
      await this.db.q(`UPDATE categorization_inspections SET "status"='OTKAZAN',"findings"=$2,"updatedAt"=now() WHERE "id"=$1`, [iid, findings]);
      await this.event(k, req, 'PREGLED', `Termin pregleda ${fmtDateTime(ins.scheduledAt)} je otkazan. Novi termin javljamo naknadno.`, true);
      await this.event(k, req, 'BILJESKA', `Razlog otkazivanja: ${findings}`, false);
    } else throw new BadRequestException('Nepoznat ishod pregleda.');
    await this.audit.log(req, { action: status === 'OBAVLJEN' ? 'Upisao/la nalaz komisijskog pregleda' : 'Otkazao/la komisijski pregled', entity: 'predmeti', entityId: cid, target: k.number });
    return this.get(cid);
  }

  /** Rješenje: upis ili obnova zapisa u registru smještajnih objekata. Status predmeta referent mijenja zasebno. */
  @Post('decision')
  @Can('predmeti', 'write')
  async decide(@Param('id') cid: string, @Body() b: any, @Req() req: any) {
    const k = await this.load(cid);
    assertScope(req.user, k.sector, 'predmete');
    if (!['ZAPRIMLJEN', 'U_OBRADI', 'DOPUNA'].includes(k.status)) throw new BadRequestException('Predmet je zatvoren. Ponovo ga otvorite ako treba izmijeniti rješenje.');
    if (!(await this.db.one(`SELECT 1 FROM categorization_inspections WHERE "caseId"=$1 AND "status"='OBAVLJEN'`, [cid])))
      throw new BadRequestException('Prije rješenja upišite nalaz komisijskog pregleda.');
    const d = cleanDecision(b);
    const reg = await this.registry();
    if (!reg) throw new BadRequestException('Registar kategoriziranih smještajnih objekata ne postoji.');
    const targetId = k.registryEntryId ?? (b?.entryId ? String(b.entryId) : null);
    const before = targetId ? await this.db.one<{ id: string; data: Record<string, any> }>(`SELECT "id","data" FROM registry_entries WHERE "id"=$1 AND "registryId"=$2`, [targetId, reg.id]) : null;
    if (targetId && !before) throw new BadRequestException('Odabrani zapis registra ne postoji.');
    const { data, errors } = validateEntry(reg.fields, registryData(k.data, d), { previous: before?.data });
    if (errors.length) throw new BadRequestException(errors.map((e) => `${e.label}: ${e.message}`).join('; '));
    if (await this.db.one(`SELECT 1 FROM registry_entries WHERE "registryId"=$1 AND "data"->>'rjesenje'=$2 AND "id" <> COALESCE($3,'')`, [reg.id, d.rjesenje, before?.id ?? null]))
      throw new BadRequestException(`Rješenje ${d.rjesenje} je već upisano u registar uz drugi objekt.`);
    const entryId = await this.db.tx(async (c) => {
      let eid = before?.id;
      if (eid) await c.query(`UPDATE registry_entries SET "data"=$2,"searchText"=$3,"status"='AKTIVAN',"updatedAt"=now() WHERE "id"=$1`, [eid, JSON.stringify(data), searchText(reg.fields, data, reg.titleField)]);
      else {
        eid = id();
        await c.query(`INSERT INTO registry_entries ("id","registryId","data","searchText","createdBy","isDemo") VALUES ($1,$2,$3,$4,$5,$6)`, [eid, reg.id, JSON.stringify(data), searchText(reg.fields, data, reg.titleField), req.user.sub, k.isDemo]);
      }
      await c.query(`UPDATE cases SET "registryEntryId"=$2,"updatedAt"=now() WHERE "id"=$1`, [cid, eid]);
      await c.query(`UPDATE registries SET "updatedAt"=now() WHERE "id"=$1`, [reg.id]);
      await c.query(`INSERT INTO case_events ("id","caseId","kind","note","public","actorId","actorName") VALUES ($1,$2,'RJESENJE',$3,true,$4,$5)`,
        [id(), cid, `Utvrđena kategorija: ${starsLabel(d.kategorija)}. Rješenje ${d.rjesenje} od ${fmtDate(d.datumRjesenja)}, vrijedi do ${fmtDate(d.vrijediDo)}. Objekt je upisan u javni registar kategoriziranih smještajnih objekata.`, req.user.sub, req.user.name]);
      return eid;
    });
    await this.audit.log(req, { action: before ? 'Obnovio/la kategoriju objekta iz predmeta' : 'Upisao/la objekt u registar iz predmeta', entity: 'registri', entityId: entryId, target: `${data.naziv}: ${starsLabel(d.kategorija)} (${k.number})`, before: before?.data, after: data });
    return this.get(cid);
  }
}

/* ───────── Podsjetnici i istek ───────── */

@Injectable()
export class CategorizationScheduler implements OnModuleInit {
  constructor(private db: Db) {}
  onModuleInit() {
    if (process.env.NODE_ENV === 'test') return;
    setInterval(() => {
      const hm = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Europe/Sarajevo' }).format(new Date());
      if (hm.startsWith('06:')) this.run().catch((e) => logJson('error', 'Podsjetnici za kategorije nisu uspjeli', { error: e?.message }));
    }, 10 * 60_000).unref();
  }

  async run(today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Sarajevo' })) {
    let mailed = 0, expired = 0;
    await this.db.system(() => this.db.withLock(727050, async () => {
      const rows = await this.db.q<{ id: string; tenantId: string; data: Record<string, any> }>(
        `SELECT e."id",e."tenantId",e."data" FROM registry_entries e JOIN registries r ON r."id"=e."registryId"
          WHERE r."slug"=$1 AND e."status"='AKTIVAN' AND e."data"->>'status'='Važeća' AND e."data"->>'vrijediDo' IS NOT NULL AND (e."data"->>'vrijediDo')::date <= ($2::date + 90)`,
        [ACCOMMODATION_REGISTRY, today]);
      for (const e of rows) {
        const kind = reminderKind(e.data.vrijediDo, today);
        if (!kind) continue;
        const to = (await this.db.one<{ applicantEmail: string | null }>(
          `SELECT "applicantEmail" FROM cases WHERE "registryEntryId"=$1 AND "applicantEmail" IS NOT NULL ORDER BY "receivedAt" DESC LIMIT 1`, [e.id]))?.applicantEmail ?? null;
        const fresh = await this.db.one(
          `INSERT INTO categorization_reminders ("tenantId","entryId","validTo","kind","sentTo") VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING RETURNING 1`,
          [e.tenantId, e.id, e.data.vrijediDo, kind, to]);
        if (kind === 'ISTEKLA') {
          await this.db.q(`UPDATE registry_entries SET "data"=jsonb_set("data",'{status}','"Istekla"'),"updatedAt"=now() WHERE "id"=$1`, [e.id]);
          expired++;
        }
        if (!fresh || !to) continue;
        const m = reminderMail(kind, { naziv: e.data.naziv, kategorija: e.data.kategorija, vrijediDo: e.data.vrijediDo, rjesenje: e.data.rjesenje });
        await this.db.q(`INSERT INTO mail_outbox ("id","tenantId","to","subject","text","replyTo","ref") VALUES ($1,$2,$3,$4,$5,$6,$7)`,
          [id(), e.tenantId, to, m.subject, m.text, process.env.MAIL_REPLY_TO ?? null, `kategorija:${e.id}:${kind}`]);
        mailed++;
      }
    }));
    if (mailed || expired) logJson('info', 'Podsjetnici za kategorije', { mailed, expired });
    return { mailed, expired };
  }
}
