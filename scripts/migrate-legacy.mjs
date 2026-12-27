// Migrasi satu kali dari database v1 (grass_db) ke v2.
// Pakai LEGACY_DATABASE_URL (database hasil import dump), LEGACY_UPLOAD_DIR (assets/uploads lama),
// dan DATABASE_URL (database v2 yang sudah dimigrasi skema). Jalankan `yarn db:migrate` dulu.
import mysql from 'mysql2/promise';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const legacyUrl = process.env.LEGACY_DATABASE_URL;
const v2Url = process.env.DATABASE_URL;
const legacyUploads = process.env.LEGACY_UPLOAD_DIR ?? '';
const storage = process.env.UPLOAD_DIR?.trim() || path.join(process.cwd(), 'storage', 'uploads');

if (!legacyUrl || !v2Url) {
  console.error('Set LEGACY_DATABASE_URL dan DATABASE_URL.');
  process.exit(1);
}

const report = { articles: 0, media: 0, members: 0, org: 0, comments: 0, users: 0, skipped: [] };
const legacy = await mysql.createConnection(legacyUrl);
const v2 = await mysql.createConnection(v2Url);

async function tableExists(conn, name) {
  const [rows] = await conn.query('SELECT COUNT(*) AS c FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = ?', [name]);
  return rows[0].c > 0;
}

function slugify(text) {
  return String(text ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 200) || 'artikel';
}

function uniqueSlug(base, used) {
  let slug = base;
  let n = 2;
  while (used.has(slug)) slug = `${base}-${n++}`;
  used.add(slug);
  return slug;
}

function toDate(v) {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

// 1) Media: re-encode file lama ke WebP dan simpan nama baru
const mediaMap = new Map();
if (await tableExists(legacy, 'media')) {
  const [rows] = await legacy.query('SELECT * FROM media');
  for (const m of rows) {
    const src = path.join(legacyUploads, path.basename(m.file_path || m.filename || ''));
    try {
      const input = await readFile(src);
      const data = await sharp(input, { limitInputPixels: 40_000_000 }).rotate().resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
      const filename = `${randomUUID()}.webp`;
      await mkdir(storage, { recursive: true });
      await writeFile(path.join(storage, filename), data.data, { flag: 'wx' });
      await v2.execute(
        'INSERT INTO media (filename, original_name, mime, size, width, height) VALUES (?, ?, ?, ?, ?, ?)',
        [filename, String(m.original_name ?? '').slice(0, 255), 'image/webp', data.data.length, data.info.width, data.info.height],
      );
      mediaMap.set(`/${(m.file_path || '').replace(/^\/+/, '')}`, `/media/${filename}`);
      mediaMap.set(path.basename(m.file_path || m.filename || ''), `/media/${filename}`);
      report.media++;
    } catch (err) {
      report.skipped.push(`media ${m.id}: ${err.message}`);
    }
  }
}

function mapImage(value) {
  if (!value) return null;
  const v = String(value).trim();
  if (mediaMap.has(v)) return mediaMap.get(v);
  if (mediaMap.has(path.basename(v))) return mediaMap.get(path.basename(v));
  return null;
}

// 2) Users (hash bcrypt dipertahankan, di-rehash saat login)
if (await tableExists(legacy, 'users')) {
  const [rows] = await legacy.query('SELECT * FROM users');
  for (const u of rows) {
    const hash = u.password || '';
    if (!hash.startsWith('$2')) {
      report.skipped.push(`user ${u.username}: hash bukan bcrypt, dilewati (buat ulang dengan db:create-admin)`);
      continue;
    }
    const [res] = await v2.execute(
      "INSERT IGNORE INTO users (username, password_hash, role, status, must_change_password, last_login) VALUES (?, ?, 'superadmin', 'active', 1, ?)",
      [u.username, hash, toDate(u.last_login)],
    );
    report.users += res.affectedRows;
  }
}

// 3) Articles
if (await tableExists(legacy, 'articles')) {
  const [rows] = await legacy.query('SELECT * FROM articles ORDER BY id');
  const used = new Set();
  const idMap = new Map();
  for (const a of rows) {
    const slug = uniqueSlug(a.slug ? slugify(a.slug) : slugify(a.title), used);
    const status = a.status === 'published' ? 'published' : 'draft';
    const published = toDate(a.created_at) ?? new Date();
    const [res] = await v2.execute(
      `INSERT INTO articles (slug, title, excerpt, content, category, tags, status, featured_image, published_at, view_count, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        slug,
        String(a.title ?? '').slice(0, 255),
        String(a.excerpt ?? a.meta_description ?? '').slice(0, 500),
        a.content ?? '',
        String(a.category ?? '').slice(0, 50),
        String(a.tags ?? '').slice(0, 500),
        status,
        mapImage(a.featured_image),
        status === 'published' ? published : null,
        Number(a.view_count ?? 0),
        published,
      ],
    );
    idMap.set(a.id, res.insertId);
    report.articles++;
    if (a.featured_image && !mapImage(a.featured_image)) report.skipped.push(`artikel ${a.id}: gambar utama tidak dipindah (${a.featured_image})`);
  }

  if (await tableExists(legacy, 'article_comments')) {
    const [comments] = await legacy.query('SELECT * FROM article_comments');
    for (const c of comments) {
      const articleId = idMap.get(c.article_id);
      if (!articleId) continue;
      await v2.execute(
        'INSERT INTO article_comments (article_id, author_name, author_email, content, status, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        [articleId, String(c.author_name ?? '').slice(0, 100), c.author_email ?? null, c.content ?? '', c.status === 'approved' ? 'approved' : 'pending', toDate(c.created_at) ?? new Date()],
      );
      report.comments++;
    }
  }
}

// 4) Settings (baris terbaru)
if (await tableExists(legacy, 'settings')) {
  const [rows] = await legacy.query('SELECT * FROM settings ORDER BY id DESC LIMIT 1');
  const s = rows[0];
  if (s) {
    const gallery = String(s.home_gallery ?? '')
      .split(/\r?\n/).map((l) => mapImage(l.trim())).filter(Boolean).join('\n');
    const slideshow = String(s.home_slideshow ?? '')
      .split(/\r?\n/).map((l) => mapImage(l.trim())).filter(Boolean).join('\n');
    await v2.execute(
      `UPDATE settings SET site_title=?, site_description=?, vision=?, mission=?, contact_email=?, contact_phone=?, contact_address=?,
         social_instagram=?, social_facebook=?, social_youtube=?, home_gallery=?, home_slideshow=? WHERE id = 1`,
      [
        s.site_title ?? '', s.site_description ?? '', s.vision ?? '', s.mission ?? '',
        s.contact_email ?? '', s.contact_phone ?? '', s.contact_address ?? '',
        s.social_instagram ?? '', s.social_facebook ?? '', s.social_youtube ?? '',
        gallery, slideshow,
      ],
    );
  }
}

// 5) Members
if (await tableExists(legacy, 'members')) {
  const [rows] = await legacy.query('SELECT * FROM members');
  for (const m of rows) {
    await v2.execute(
      'INSERT INTO members (name, class_name, position, status, join_date) VALUES (?, ?, ?, ?, ?)',
      [String(m.name).slice(0, 255), String(m.class ?? '').slice(0, 100), String(m.position ?? '').slice(0, 100), m.status === 'inactive' ? 'inactive' : 'active', m.join_date ?? null],
    );
    report.members++;
  }
}

// 6) Struktur organisasi
if (await tableExists(legacy, 'org_positions')) {
  const [rows] = await legacy.query('SELECT * FROM org_positions ORDER BY id');
  for (const p of rows) {
    await v2.execute(
      'INSERT INTO org_positions (group_key, title, name, avatar_url, sort_order) VALUES (?, ?, ?, ?, ?)',
      [String(p.position_group).slice(0, 30), String(p.title).slice(0, 100), String(p.name).slice(0, 255), mapImage(p.avatar_url), Number(p.sort_order ?? 0)],
    );
    report.org++;
  }
}

// Verifikasi: jumlah baris
const counts = {};
for (const t of ['articles', 'media', 'members', 'org_positions', 'article_comments', 'users']) {
  const [r] = await v2.query(`SELECT COUNT(*) AS c FROM ${t}`);
  counts[t] = r[0].c;
}

await legacy.end();
await v2.end();

console.log(JSON.stringify({ migrated: report, totalsInV2: counts }, null, 2));
