/**
 * Multimedija: foto albumi. Fotografija je zapis u tabeli media (isti servis /media/:id kao slike objava)
 * s albumom, alt tekstom (obavezan za objavu), opisom, autorom i licencom. Album se objavljuje na /foto-albumi/[slug].
 * Fotografije javnih ličnosti i fotografije bez poznatog autora se ne objavljuju (pravilo projekta).
 */
import { BadRequestException, Body, Controller, Delete, Get, NotFoundException, Param, Patch, Post, Req, UploadedFiles, UseGuards, UseInterceptors } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { Db, id } from './db';
import { AuthGuard } from './auth';
import { Can } from './rbac';
import { AuditService } from './audit';
import { FileStore } from './storage';
import { sniffImage } from './risk';
import { slugify } from './util';
import { Feature } from './catalog';

const MAX_PHOTO = 8 * 1024 * 1024;
const MAX_BATCH = 20;
const PHOTO_COLS = `"id","fileName","mimeType","size","alt","caption","author","license","sort","createdAt"`;

export const LICENSES = ['Sva prava zadržana (MTTO HNK)', 'CC BY 4.0', 'CC BY-SA 4.0', 'Javno vlasništvo'] as const;

export function cleanPhotoMeta(b: any) {
  const d: Record<string, any> = {};
  for (const [k, max] of [['alt', 250], ['caption', 500], ['author', 120]] as const) if (b[k] !== undefined) d[k] = String(b[k] ?? '').trim().slice(0, max);
  if (b.license !== undefined) {
    const l = String(b.license ?? '');
    if (l && !(LICENSES as readonly string[]).includes(l)) throw new BadRequestException('Nepoznata licenca.');
    d.license = l;
  }
  if (b.sort !== undefined) d.sort = Math.max(0, Math.min(9999, parseInt(b.sort, 10) || 0));
  return d;
}

/** Album se može objaviti tek kad svaka fotografija ima alt tekst i autora. */
export function publishProblems(photos: { alt: string; author: string }[]) {
  const p: string[] = [];
  if (!photos.length) p.push('Album nema fotografija.');
  const noAlt = photos.filter((x) => x.alt.trim().length < 5).length;
  const noAuthor = photos.filter((x) => !x.author.trim()).length;
  if (noAlt) p.push(`${noAlt} fotografija nema opis za čitače ekrana (alt).`);
  if (noAuthor) p.push(`${noAuthor} fotografija nema upisanog autora.`);
  return p;
}

@Feature('mediji')
@Controller('albums')
export class PublicAlbumsController {
  constructor(private db: Db) {}
  @Get()
  list() {
    return this.db.q(`SELECT a."slug",a."title",a."description",a."place",a."sector",a."updatedAt",
      COALESCE(a."coverId",(SELECT m."id" FROM media m WHERE m."albumId"=a."id" ORDER BY m."sort",m."createdAt" LIMIT 1)) "coverId",
      (SELECT count(*)::int FROM media m WHERE m."albumId"=a."id") "photoCount"
      FROM media_albums a WHERE a."published" ORDER BY a."sort",a."updatedAt" DESC`);
  }
  @Get(':slug')
  async one(@Param('slug') slug: string) {
    const a = await this.db.one<any>(`SELECT "id","slug","title","description","place","sector","coverId","updatedAt" FROM media_albums WHERE "slug"=$1 AND "published"`, [slug]);
    if (!a) throw new NotFoundException('Album nije pronađen.');
    const photos = await this.db.q(`SELECT "id","alt","caption","author","license" FROM media WHERE "albumId"=$1 ORDER BY "sort","createdAt"`, [a.id]);
    const { id: _id, ...pub } = a;
    return { ...pub, coverId: a.coverId ?? (photos[0] as any)?.id ?? null, photos };
  }
}

@Controller('admin/albums')
@UseGuards(AuthGuard)
export class AlbumsAdminController {
  constructor(private db: Db, private audit: AuditService, private files: FileStore) {}

  @Get()
  @Can('mediji', 'read')
  list() {
    return this.db.q(`SELECT a.*, (SELECT count(*)::int FROM media m WHERE m."albumId"=a."id") "photoCount",
      COALESCE(a."coverId",(SELECT m."id" FROM media m WHERE m."albumId"=a."id" ORDER BY m."sort",m."createdAt" LIMIT 1)) "cover"
      FROM media_albums a ORDER BY a."sort",a."updatedAt" DESC`);
  }

  @Get(':id')
  @Can('mediji', 'read')
  async one(@Param('id') aid: string) {
    const a = await this.get(aid);
    const photos = await this.db.q(`SELECT ${PHOTO_COLS} FROM media WHERE "albumId"=$1 ORDER BY "sort","createdAt"`, [aid]);
    return { ...a, photos, licenses: LICENSES };
  }

  @Post()
  @Can('mediji', 'write')
  async create(@Body() b: any, @Req() req: any) {
    const title = String(b?.title ?? '').trim().slice(0, 200);
    if (title.length < 3) throw new BadRequestException('Naslov albuma je obavezan.');
    let slug = slugify(title).slice(0, 80) || 'album';
    if (await this.db.one(`SELECT 1 FROM media_albums WHERE "slug"=$1`, [slug])) slug = `${slug}-${Date.now().toString(36)}`;
    const a = await this.db.insert('media_albums', { id: id(), slug, title });
    await this.audit.log(req, { action: 'Kreirao/la foto album', entity: 'medij', entityId: a.id, target: title });
    return a;
  }

  @Patch(':id')
  @Can('mediji', 'write')
  async update(@Param('id') aid: string, @Body() b: any, @Req() req: any) {
    const before = await this.get(aid);
    const d: Record<string, any> = {};
    for (const [k, max] of [['title', 200], ['description', 1500], ['place', 160]] as const) if (b[k] !== undefined) d[k] = String(b[k] ?? '').trim().slice(0, max);
    if (d.title !== undefined && d.title.length < 3) throw new BadRequestException('Naslov albuma je obavezan.');
    if (b.slug !== undefined) {
      const slug = slugify(String(b.slug ?? '')).slice(0, 80);
      if (slug.length < 3) throw new BadRequestException('Adresa albuma mora imati bar 3 znaka.');
      if (slug !== before.slug && (await this.db.one(`SELECT 1 FROM media_albums WHERE "slug"=$1`, [slug]))) throw new BadRequestException('Album s tom adresom već postoji.');
      d.slug = slug;
    }
    if (b.sector !== undefined) d.sector = b.sector ? String(b.sector).slice(0, 80) : null;
    if (b.sort !== undefined) d.sort = Math.max(0, parseInt(b.sort, 10) || 0);
    if (b.coverId !== undefined) {
      if (b.coverId && !(await this.db.one(`SELECT 1 FROM media WHERE "id"=$1 AND "albumId"=$2`, [b.coverId, aid]))) throw new BadRequestException('Naslovna fotografija nije u ovom albumu.');
      d.coverId = b.coverId || null;
    }
    if (b.published !== undefined) {
      if (b.published) {
        const problems = publishProblems(await this.db.q<{ alt: string; author: string }>(`SELECT "alt","author" FROM media WHERE "albumId"=$1`, [aid]));
        if (problems.length) throw new BadRequestException(`Album još ne može na portal: ${problems.join(' ')}`);
      }
      d.published = !!b.published;
    }
    const after = await this.db.update('media_albums', aid, d, true);
    await this.audit.log(req, { action: d.published === true && !before.published ? 'Objavio/la foto album' : 'Uredio/la foto album', entity: 'medij', entityId: aid, target: after!.title, before, after });
    return this.one(aid);
  }

  @Delete(':id')
  @Can('mediji', 'delete')
  async remove(@Param('id') aid: string, @Req() req: any) {
    const a = await this.get(aid);
    // fotografije ostaju u multimediji (mogu biti u objavama); samo se odvajaju od albuma
    await this.db.q(`UPDATE media SET "albumId"=NULL WHERE "albumId"=$1`, [aid]);
    await this.db.q(`DELETE FROM media_albums WHERE "id"=$1`, [aid]);
    await this.audit.log(req, { action: 'Obrisao/la foto album', entity: 'medij', entityId: aid, target: a.title });
    return { ok: true };
  }

  /** Grupno učitavanje (do 20 fotografija po 8 MB); format se provjerava po sadržaju datoteke. */
  @Post(':id/photos')
  @Can('mediji', 'write')
  @UseInterceptors(FilesInterceptor('files', MAX_BATCH, { limits: { fileSize: MAX_PHOTO, files: MAX_BATCH } }))
  async upload(@Param('id') aid: string, @UploadedFiles() up: Express.Multer.File[] = [], @Body() b: any, @Req() req: any) {
    const a = await this.get(aid);
    if (!up.length) throw new BadRequestException('Odaberite fotografije (JPG, PNG ili WEBP, do 8 MB).');
    const typed = up.map((f) => ({ f, type: sniffImage(f.buffer) }));
    const bad = typed.filter((t) => !t.type).map((t) => t.f.originalname);
    if (bad.length) throw new BadRequestException(`Nisu JPG, PNG ni WEBP: ${bad.join(', ')}`);
    const meta = cleanPhotoMeta({ author: b?.author, license: b?.license });
    const start = (await this.db.one<{ n: number }>(`SELECT COALESCE(max("sort"),0) n FROM media WHERE "albumId"=$1`, [aid]))!.n;
    let i = 0;
    for (const { f, type } of typed) {
      const stored = await this.files.put('mediji', f.buffer, type!);
      const name = Buffer.from(f.originalname, 'latin1').toString('utf8').replace(/[^\p{L}\p{N}._ -]/gu, '_').slice(0, 120) || 'fotografija';
      await this.db.insert('media', { id: id(), fileName: name, mimeType: type, size: f.size, ...stored, albumId: aid, sort: start + ++i, ...meta }, `"id"`);
    }
    await this.db.q(`UPDATE media_albums SET "updatedAt"=now() WHERE "id"=$1`, [aid]);
    await this.audit.log(req, { action: 'Učitao/la fotografije u album', entity: 'medij', entityId: aid, target: `${a.title}: ${up.length}` });
    return this.one(aid);
  }

  @Patch(':id/photos/:mid')
  @Can('mediji', 'write')
  async photo(@Param('id') aid: string, @Param('mid') mid: string, @Body() b: any) {
    await this.get(aid);
    const d = cleanPhotoMeta(b ?? {});
    if (!Object.keys(d).length) return this.one(aid);
    const r = await this.db.q(`UPDATE media SET ${Object.keys(d).map((k, i) => `"${k}"=$${i + 3}`).join(',')} WHERE "id"=$1 AND "albumId"=$2 RETURNING "id"`, [mid, aid, ...Object.values(d)]);
    if (!r.length) throw new NotFoundException('Fotografija nije u ovom albumu.');
    return this.one(aid);
  }

  /** Uklanja fotografiju iz albuma i briše je ako je nigdje drugdje ne koristimo (nije naslovna slika objave). */
  @Delete(':id/photos/:mid')
  @Can('mediji', 'delete')
  async removePhoto(@Param('id') aid: string, @Param('mid') mid: string, @Req() req: any) {
    const a = await this.get(aid);
    const m = await this.db.one<any>(`SELECT "id","fileName","storageKey" FROM media WHERE "id"=$1 AND "albumId"=$2`, [mid, aid]);
    if (!m) throw new NotFoundException('Fotografija nije u ovom albumu.');
    if (a.coverId === mid) await this.db.q(`UPDATE media_albums SET "coverId"=NULL WHERE "id"=$1`, [aid]);
    const used = await this.db.one(`SELECT 1 FROM posts WHERE "coverImage" LIKE $1 OR "body" LIKE $1 LIMIT 1`, [`%/api/media/${mid}%`]);
    if (used) await this.db.q(`UPDATE media SET "albumId"=NULL WHERE "id"=$1`, [mid]);
    else await this.db.q(`DELETE FROM media WHERE "id"=$1`, [mid]);
    await this.audit.log(req, { action: 'Uklonio/la fotografiju iz albuma', entity: 'medij', entityId: aid, target: `${a.title}: ${m.fileName}` });
    return this.one(aid);
  }

  private async get(aid: string) {
    const a = await this.db.one<any>(`SELECT * FROM media_albums WHERE "id"=$1`, [aid]);
    if (!a) throw new NotFoundException('Album nije pronađen.');
    return a;
  }
}
