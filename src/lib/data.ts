import { one, query, exec } from './db';
import { safeImageSrc, safeLink } from './urls';
import { unstable_cache } from 'next/cache';

export type Settings = {
  site_title: string;
  site_description: string;
  vision: string;
  mission: string[];
  contact_email: string;
  contact_phone: string;
  contact_address: string;
  social_instagram: string;
  social_facebook: string;
  social_youtube: string;
  home_gallery: string[];
  home_slideshow: string[];
};

export type Article = {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  content: string | null;
  category: string;
  tags: string;
  status: string;
  featured_image: string | null;
  published_at: Date | null;
  view_count: number;
};

export type Activity = {
  id: number;
  title: string;
  summary: string;
  location: string;
  starts_at: Date;
  ends_at: Date | null;
  published: number;
  gallery_id: number | null;
  gallery_title?: string | null;
  gallery_slug?: string | null;
};

export type Member = { name: string; class_name: string; position: string; tenure_start: Date | string | null; tenure_end: Date | string | null };
export type AdminMember = { id: number; name: string; class_name: string; position: string; status: string; join_date: Date | string | null; tenure_start: Date | string | null; tenure_end: Date | string | null };
export type Gallery = {
  id: number;
  title: string;
  slug: string;
  cover: string | null;
  photos: string[];
  event_date: Date | string | null;
  published: number;
};
export type OrgPosition = { group_key: string; title: string; name: string; avatar_url: string | null };
export type AdminOrgPosition = OrgPosition & { id: number; sort_order: number };
export type MediaItem = { id: number; filename: string; original_name: string; width: number | null; height: number | null; size: number; created_at: Date };
export type AdminUser = { id: number; username: string; role: string; status: string; must_change_password: number; last_login: Date | null; created_at: Date };
export type AdminAuditLog = { id: number; username: string | null; action: string; entity: string; entity_id: string | null; details: string; created_at: Date };
export type ArticleComment = { id: number; author_name: string; content: string; created_at: Date };
export type AdminArticleComment = ArticleComment & { article_id: number; article_title: string | null; article_slug: string | null };

export function lines(text: string | null | undefined): string[] {
  return (text ?? '')
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function toSettings(r: Record<string, any>): Settings {
  const images = (text: string | null | undefined) =>
    lines(text)
      .map((l) => safeImageSrc(l))
      .filter((x): x is string => x !== null);
  return {
    site_title: r.site_title ?? 'PMR Wira SMK Negeri 2 Banyumas',
    site_description: r.site_description ?? '',
    vision: r.vision ?? '',
    mission: lines(r.mission),
    contact_email: r.contact_email ?? '',
    contact_phone: r.contact_phone ?? '',
    contact_address: r.contact_address ?? '',
    social_instagram: safeLink(r.social_instagram) ?? '',
    social_facebook: safeLink(r.social_facebook) ?? '',
    social_youtube: safeLink(r.social_youtube) ?? '',
    home_gallery: images(r.home_gallery),
    home_slideshow: images(r.home_slideshow),
  };
}

export async function getSettings(): Promise<Settings> {
  return getCachedSettings();
}

const getCachedSettings = unstable_cache(
  async () => toSettings((await one<Record<string, any>>('SELECT * FROM settings WHERE id = 1')) ?? {}),
  ['site-settings'],
  { tags: ['site-settings'] },
);

export async function getSettingsRaw(): Promise<Record<string, any>> {
  return (await one<Record<string, any>>('SELECT * FROM settings WHERE id = 1')) ?? {};
}

const LIKE_ESCAPE = (s: string) => s.replace(/[\\%_]/g, (m) => `\\${m}`);
export async function listPublishedArticles(opts: { q?: string; category?: string; page: number; perPage: number }) {
  const where = [PUBLIC_ARTICLE_WHERE];
  const params: unknown[] = [];
  if (opts.q) {
    where.push('(title LIKE ? OR excerpt LIKE ?)');
    const like = `%${LIKE_ESCAPE(opts.q)}%`;
    params.push(like, like);
  }
  if (opts.category) {
    where.push('category = ?');
    params.push(opts.category);
  }
  const w = where.join(' AND ');
  const perPage = Math.min(Math.max(Math.floor(opts.perPage), 1), 50);
  const page = Math.max(Math.floor(opts.page), 1);
  const total = (await one<{ c: number }>(`SELECT COUNT(*) AS c FROM articles WHERE ${w}`, params))?.c ?? 0;
  const rows = await query<Article>(
    `SELECT id, slug, title, excerpt, category, tags, featured_image, published_at, view_count, status, content
       FROM articles WHERE ${w} ORDER BY published_at DESC LIMIT ${perPage} OFFSET ${(page - 1) * perPage}`,
    params,
  );
  return { rows, total, pages: Math.max(1, Math.ceil(total / perPage)), page };
}

export async function listAdminArticles(opts: { q?: string; status?: string; category?: string; page: number; perPage: number }): Promise<{ rows: Article[]; total: number; pages: number; page: number; categories: string[] }> {
  const where: string[] = [];
  const params: unknown[] = [];
  if (opts.q?.trim()) {
    where.push('(title LIKE ? OR excerpt LIKE ? OR slug LIKE ?)');
    const like = `%${LIKE_ESCAPE(opts.q.trim())}%`;
    params.push(like, like, like);
  }
  if (opts.status && opts.status !== 'all') {
    if (opts.status === 'draft' || opts.status === 'published' || opts.status === 'scheduled') {
      where.push('status = ?');
      params.push(opts.status);
    }
  }
  if (opts.category?.trim()) {
    where.push('category = ?');
    params.push(opts.category.trim());
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const perPage = Math.min(Math.max(Math.floor(Number(opts.perPage) || 1), 1), 50);
  const page = Math.min(Math.max(Math.floor(Number(opts.page) || 1), 1), 1_000_000);
  const offset = (page - 1) * perPage;
  const total = Number((await one<{ c: number }>(`SELECT COUNT(*) AS c FROM articles ${whereSql}`, params))?.c ?? 0);
  const rows = await query<Article>(
    `SELECT id, slug, title, excerpt, content, category, tags, status, featured_image, published_at, view_count
       FROM articles ${whereSql} ORDER BY updated_at DESC, id DESC LIMIT ${perPage} OFFSET ${offset}`,
    params,
  );
  const categoryRows = await query<{ category: string }>("SELECT DISTINCT category FROM articles WHERE category <> '' ORDER BY category");
  return { rows, total, pages: Math.max(1, Math.ceil(total / perPage)), page, categories: categoryRows.map((row) => row.category) };
}

export async function listCategories(): Promise<string[]> {
  const rows = await query<{ category: string }>(
    `SELECT DISTINCT category FROM articles WHERE ${PUBLIC_ARTICLE_WHERE} AND category <> '' ORDER BY category`,
  );
  return rows.map((r) => r.category);
}

const PUBLIC_ARTICLE_WHERE = "status IN ('published', 'scheduled') AND published_at IS NOT NULL AND published_at <= NOW()";

export async function getPublishedArticle(slug: string): Promise<Article | null> {
  return one<Article>(`SELECT * FROM articles WHERE slug = ? AND ${PUBLIC_ARTICLE_WHERE}`, [slug]);
}

export async function listApprovedArticleComments(articleId: number): Promise<ArticleComment[]> {
  return query<ArticleComment>(
    `SELECT id, author_name, content, created_at FROM article_comments
      WHERE article_id = ? AND status = 'approved'
      ORDER BY created_at ASC, id ASC LIMIT 100`,
    [articleId],
  );
}

export async function listPendingArticleComments(): Promise<AdminArticleComment[]> {
  return query<AdminArticleComment>(
    `SELECT c.id, c.article_id, c.author_name, c.content, c.created_at,
            a.title AS article_title, a.slug AS article_slug
       FROM article_comments c
       LEFT JOIN articles a ON a.id = c.article_id
      WHERE c.status = 'pending'
      ORDER BY c.created_at ASC, c.id ASC LIMIT 500`,
  );
}

export async function getLatestArticles(limit: number): Promise<Article[]> {
  return query<Article>(
    `SELECT id, slug, title, excerpt, category, featured_image, published_at, view_count, tags, status, content FROM articles WHERE ${PUBLIC_ARTICLE_WHERE} ORDER BY published_at DESC LIMIT ${Math.floor(limit)}`,
  );
}

export async function getRelatedArticles(category: string, excludeId: number, limit: number): Promise<Article[]> {
  return query<Article>(
    `SELECT id, slug, title, excerpt, category, featured_image, published_at, view_count, tags, status, content FROM articles
      WHERE ${PUBLIC_ARTICLE_WHERE} AND id <> ? AND category = ? ORDER BY published_at DESC LIMIT ${Math.floor(limit)}`,
    [excludeId, category],
  );
}

export async function incrementViews(id: number): Promise<void> {
  await exec('UPDATE articles SET view_count = view_count + 1 WHERE id = ?', [id]);
}

const ACTIVITY_COLUMNS = 'a.id, a.title, a.summary, a.location, a.starts_at, a.ends_at, a.published, a.gallery_id';

/** Agenda terpublikasi yang belum berakhir, urut kronologis. */
export async function listUpcomingActivities(limit = 20): Promise<Activity[]> {
  return query<Activity>(
    `SELECT ${ACTIVITY_COLUMNS}, g.title AS gallery_title, g.slug AS gallery_slug FROM activities a
      LEFT JOIN galleries g ON g.id = a.gallery_id AND g.published = 1
      WHERE a.published = 1 AND COALESCE(a.ends_at, a.starts_at) >= NOW()
      ORDER BY a.starts_at ASC LIMIT ${Math.floor(limit)}`,
  );
}

export async function listPublishedActivitiesForMonth(month: string): Promise<Activity[]> {
  return query<Activity>(
    `SELECT ${ACTIVITY_COLUMNS}, g.title AS gallery_title, g.slug AS gallery_slug FROM activities a
      LEFT JOIN galleries g ON g.id = a.gallery_id AND g.published = 1
      WHERE a.published = 1 AND a.starts_at >= ? AND a.starts_at < DATE_ADD(?, INTERVAL 1 MONTH)
      ORDER BY a.starts_at ASC LIMIT 500`,
    [`${month}-01 00:00:00`, `${month}-01 00:00:00`],
  );
}

export async function listAdminActivities(): Promise<Activity[]> {
  return query<Activity>(`SELECT ${ACTIVITY_COLUMNS} FROM activities a ORDER BY a.starts_at DESC, a.id DESC LIMIT 500`);
}

export async function listArticleRevisions(articleId: number) {
  return query<{ id: number; title: string; excerpt: string; content: string | null; category: string; tags: string; status: string; featured_image: string | null; published_at: Date | null; created_at: Date; username: string | null }>(
    `SELECT r.id, r.title, r.excerpt, r.content, r.category, r.tags, r.status, r.featured_image, r.published_at, r.created_at, u.username
       FROM article_revisions r LEFT JOIN users u ON u.id = r.saved_by
       WHERE r.article_id = ? ORDER BY r.created_at DESC, r.id DESC LIMIT 30`,
    [articleId],
  );
}

export async function searchAdminContents(term: string) {
  const q = term.trim().slice(0, 100);
  const like = `%${LIKE_ESCAPE(q)}%`;
  const [articles, media, activities, galleries, inventory, members, attendance, positions] = await Promise.all([
    query<{ id: number; title: string; slug: string; status: string }>(
      'SELECT id, title, slug, status FROM articles WHERE title LIKE ? OR excerpt LIKE ? OR slug LIKE ? ORDER BY updated_at DESC LIMIT 10', [like, like, like]),
    query<{ id: number; filename: string; original_name: string }>(
      'SELECT id, filename, original_name FROM media WHERE filename LIKE ? OR original_name LIKE ? ORDER BY id DESC LIMIT 10', [like, like]),
    query<{ id: number; title: string; starts_at: Date; published: number }>(
      'SELECT id, title, starts_at, published FROM activities WHERE title LIKE ? OR summary LIKE ? OR location LIKE ? ORDER BY starts_at DESC LIMIT 10', [like, like, like]),
    query<{ id: number; title: string; slug: string; published: number }>(
      'SELECT id, title, slug, published FROM galleries WHERE title LIKE ? OR slug LIKE ? ORDER BY event_date DESC LIMIT 10', [like, like]),
    query<{ id: number; code: string; name: string; kind: 'equipment' | 'medicine'; category: string; location: string }>(
      `SELECT id, code, name, kind, category, location FROM inventory_items
        WHERE archived = 0 AND (code LIKE ? OR name LIKE ? OR category LIKE ? OR location LIKE ? OR medicine_type LIKE ? OR usage_notes LIKE ?)
        ORDER BY name, id LIMIT 10`, [like, like, like, like, like, like]),
    query<{ id: number; name: string; class_name: string; position: string; status: string }>(
      'SELECT id, name, class_name, position, status FROM members WHERE name LIKE ? OR class_name LIKE ? OR position LIKE ? ORDER BY name, id LIMIT 10', [like, like, like]),
    query<{ id: number; title: string; session_date: string; location: string; status: string }>(
      `SELECT id, title, DATE_FORMAT(session_date, '%Y-%m-%d') AS session_date, location, status FROM attendance_sessions
        WHERE title LIKE ? OR location LIKE ? ORDER BY session_date DESC, id DESC LIMIT 10`, [like, like]),
    query<{ id: number; group_key: string; title: string; name: string }>(
      'SELECT id, group_key, title, name FROM org_positions WHERE title LIKE ? OR name LIKE ? OR group_key LIKE ? ORDER BY group_key, sort_order, id LIMIT 10', [like, like, like]),
  ]);
  return { articles, media, activities, galleries, inventory, members, attendance, positions };
}

const GALLERY_COLUMNS = 'id, title, slug, cover, photos, event_date, published';

function toGallery(row: Gallery & { photos: string | null }): Gallery {
  let photos: string[] = [];
  if (row.photos) {
    try {
      const parsed: unknown = JSON.parse(row.photos);
      if (Array.isArray(parsed)) photos = parsed.filter((item): item is string => typeof item === 'string');
    } catch {
      photos = lines(row.photos);
    }
  }
  return { ...row, photos };
}

/** Album terpublikasi, terbaru lebih dulu. */
export async function listPublishedGalleries(limit = 24): Promise<Gallery[]> {
  const rows = await query<Gallery & { photos: string | null }>(
    `SELECT ${GALLERY_COLUMNS} FROM galleries WHERE published = 1 ORDER BY event_date DESC, id DESC LIMIT ${Math.floor(limit)}`,
  );
  return rows.map(toGallery);
}

export async function listAdminGalleries(): Promise<Gallery[]> {
  const rows = await query<Gallery & { photos: string | null }>(
    `SELECT ${GALLERY_COLUMNS} FROM galleries ORDER BY event_date DESC, id DESC LIMIT 500`,
  );
  return rows.map(toGallery);
}

export async function listPublishedGalleryOptions(): Promise<Array<Pick<Gallery, 'id' | 'title'>>> {
  return query<Pick<Gallery, 'id' | 'title'>>('SELECT id, title FROM galleries WHERE published = 1 ORDER BY event_date DESC, title LIMIT 500');
}

export async function getGalleryById(id: number): Promise<Gallery | null> {
  const row = await one<Gallery & { photos: string | null }>(`SELECT ${GALLERY_COLUMNS} FROM galleries WHERE id = ?`, [id]);
  return row ? toGallery(row) : null;
}

export async function getPublishedGallery(slug: string): Promise<Gallery | null> {
  const row = await one<Gallery & { photos: string | null }>(
    `SELECT ${GALLERY_COLUMNS} FROM galleries WHERE slug = ? AND published = 1`,
    [slug],
  );
  return row ? toGallery(row) : null;
}

export async function listMembers(): Promise<Member[]> {
  return query<Member>(
    "SELECT name, class_name, position, tenure_start, tenure_end FROM members WHERE status = 'active' ORDER BY name",
  );
}

export async function listOrgPositions(): Promise<OrgPosition[]> {
  return query<OrgPosition>('SELECT group_key, title, name, avatar_url FROM org_positions ORDER BY group_key, sort_order, id');
}

export async function homeCounts(): Promise<{ articles: number; members: number; activities: number }> {
  const a = await one<{ c: number }>(`SELECT COUNT(*) AS c FROM articles WHERE ${PUBLIC_ARTICLE_WHERE}`);
  const m = await one<{ c: number }>("SELECT COUNT(*) AS c FROM members WHERE status = 'active'");
  const activities = await one<{ c: number }>('SELECT COUNT(*) AS c FROM activities WHERE published = 1');
  return { articles: a?.c ?? 0, members: m?.c ?? 0, activities: activities?.c ?? 0 };
}

export async function listAllArticles(): Promise<Article[]> {
  const rows = await query<Article>(
    `SELECT id, slug, title, category, status, published_at, view_count, updated_at FROM articles ORDER BY updated_at DESC LIMIT 500`,
  );
  return rows;
}

export async function getArticleById(id: number): Promise<Article | null> {
  return one<Article>('SELECT * FROM articles WHERE id = ?', [id]);
}

/** Daftar ringan untuk pemilih media di form admin; tanpa perhitungan pemakaian. */
export async function listMediaOptions(): Promise<Array<Pick<MediaItem, 'filename' | 'original_name'>>> {
  return query<Pick<MediaItem, 'filename' | 'original_name'>>(
    'SELECT filename, original_name FROM media ORDER BY id DESC LIMIT 500',
  );
}

export async function listAdminMembers(): Promise<AdminMember[]> {
  return query<AdminMember>(
    'SELECT id, name, class_name, position, status, join_date, tenure_start, tenure_end FROM members ORDER BY join_date DESC, name, id',
  );
}

export async function listAdminOrgPositions(): Promise<AdminOrgPosition[]> {
  return query<AdminOrgPosition>('SELECT id, group_key, title, name, avatar_url, sort_order FROM org_positions ORDER BY group_key, sort_order, id');
}

export async function listOrgGroupKeys(): Promise<string[]> {
  const rows = await query<{ group_key: string }>('SELECT DISTINCT group_key FROM org_positions ORDER BY group_key');
  return rows.map((row) => row.group_key);
}

export async function listAdminMedia(q?: string): Promise<Array<MediaItem & { usageCount: number; inUse: boolean }>> {
  const where: string[] = [];
  const params: unknown[] = [];
  if (q?.trim()) {
    where.push('(m.filename LIKE ? OR m.original_name LIKE ?)');
    const like = `%${LIKE_ESCAPE(q.trim())}%`;
    params.push(like, like);
  }
  const rows = await query<MediaItem & { usageCount: number | string }>(
    `SELECT m.id, m.filename, m.original_name, m.width, m.height, m.size, m.created_at,
       (SELECT COUNT(*) FROM media_usages u WHERE u.media_filename = m.filename) AS usageCount
       FROM media m ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
       ORDER BY m.id DESC LIMIT 500`,
    params,
  );
  return rows.map((row) => {
    const usageCount = Number(row.usageCount) || 0;
    return { ...row, usageCount, inUse: usageCount > 0 };
  });
}

export async function listAdminUsers(): Promise<AdminUser[]> {
  return query<AdminUser>('SELECT id, username, role, status, must_change_password, last_login, created_at FROM users ORDER BY id');
}

export async function listAdminAuditLogs(opts: { page: number; perPage: number }): Promise<{ rows: AdminAuditLog[]; total: number; pages: number; page: number }> {
  const perPage = Math.min(Math.max(Math.floor(Number(opts.perPage) || 1), 1), 100);
  const page = Math.min(Math.max(Math.floor(Number(opts.page) || 1), 1), 1_000_000);
  const offset = (page - 1) * perPage;
  const total = Number((await one<{ c: number }>('SELECT COUNT(*) AS c FROM audit_logs'))?.c ?? 0);
  const rows = await query<AdminAuditLog>(
    `SELECT a.id, u.username, a.action, a.entity, a.details,
       CASE WHEN LOWER(a.action) REGEXP '(login|password|credential|auth)' THEN NULL ELSE a.entity_id END AS entity_id,
       a.created_at
       FROM audit_logs a LEFT JOIN users u ON u.id = a.user_id
       ORDER BY a.created_at DESC, a.id DESC LIMIT ${perPage} OFFSET ${offset}`,
  );
  return { rows, total, pages: Math.max(1, Math.ceil(total / perPage)), page };
}

export async function mediaByFilename(filename: string) {
  return one<{ id: number }>('SELECT id FROM media WHERE filename = ?', [filename]);
}

export async function mediaInUse(filename: string): Promise<boolean> {
  const usage = await one<{ found: number }>(
    'SELECT 1 AS found FROM media_usages WHERE media_filename = ? LIMIT 1',
    [filename],
  );
  return Boolean(usage);
}

export async function dashboardStats() {
  const articles = await one<{ total: number; published: number; scheduled: number }>(
    "SELECT COUNT(*) AS total, SUM(status = 'published') AS published, SUM(status = 'scheduled') AS scheduled FROM articles",
  );
  const media = await one<{ c: number }>('SELECT COUNT(*) AS c FROM media');
  const views = await one<{ c: number }>('SELECT COUNT(*) AS c FROM page_views WHERE created_at > DATE_SUB(NOW(), INTERVAL 30 DAY)');
  const activities = await one<{ c: number }>(
    'SELECT COUNT(*) AS c FROM activities WHERE published = 1 AND COALESCE(ends_at, starts_at) >= NOW()',
  );
  return {
    articles: Number(articles?.total ?? 0),
    published: Number(articles?.published ?? 0),
    scheduled: Number(articles?.scheduled ?? 0),
    media: media?.c ?? 0,
    views30d: views?.c ?? 0,
    upcomingActivities: Number(activities?.c ?? 0),
  };
}

/** Kunjungan harian 30 hari terakhir, termasuk hari tanpa kunjungan (nilai 0). */
export async function viewsPerDay(days = 30): Promise<Array<{ date: string; views: number }>> {
  const span = Math.min(Math.max(Math.floor(days), 1), 90);
  const today = jakartaDateParts(new Date());
  const start = new Date(Date.UTC(today.year, today.month - 1, today.day - (span - 1)));
  const startKey = start.toISOString().slice(0, 10);
  const rows = await query<{ d: string; c: number | string }>(
    `SELECT DATE_FORMAT(view_date, '%Y-%m-%d') AS d, COUNT(*) AS c
       FROM page_views
      WHERE view_date >= ?
      GROUP BY view_date`,
    [startKey],
  );
  const counts = new Map(rows.map((row) => [row.d, Number(row.c)]));
  const out: Array<{ date: string; views: number }> = [];
  for (let i = span - 1; i >= 0; i -= 1) {
    const day = new Date(Date.UTC(today.year, today.month - 1, today.day - i));
    const key = day.toISOString().slice(0, 10);
    out.push({ date: key, views: counts.get(key) ?? 0 });
  }
  return out;
}

/** Komponen tanggal Asia/Jakarta, tidak bergantung zona waktu server. */
function jakartaDateParts(date: Date): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? '0');
  return { year: get('year'), month: get('month'), day: get('day') };
}

/** Artikel terpopuler berdasarkan view_count. */
export async function topArticles(limit = 5): Promise<Array<{ id: number; title: string; slug: string; view_count: number }>> {
  return query<{ id: number; title: string; slug: string; view_count: number }>(
    `SELECT id, title, slug, view_count FROM articles
      WHERE ${PUBLIC_ARTICLE_WHERE}
      ORDER BY view_count DESC, published_at DESC LIMIT ${Math.floor(limit)}`,
  );
}

export { formatDate } from '@/lib/format';
