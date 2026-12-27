import mysql from 'mysql2/promise';
import { readFile } from 'node:fs/promises';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL belum diatur');
  process.exit(1);
}

/**
 * Kolom yang ditambahkan setelah rilis awal. MySQL tidak mendukung
 * `ADD COLUMN IF NOT EXISTS`, jadi keberadaan kolom diperiksa lebih dulu.
 */
const COLUMNS = [
  { table: 'inventory_items', column: 'archived', definition: 'TINYINT(1) NOT NULL DEFAULT 0' },
  { table: 'members', column: 'tenure_start', definition: 'DATE NULL AFTER join_date' },
  { table: 'members', column: 'tenure_end', definition: 'DATE NULL AFTER tenure_start' },
  { table: 'audit_logs', column: 'details', definition: "VARCHAR(1000) NOT NULL DEFAULT '' AFTER entity_id" },
  { table: 'activities', column: 'gallery_id', definition: 'INT UNSIGNED NULL AFTER published' },
  { table: 'attendance_records', column: 'ip_hash', definition: 'CHAR(64) NULL AFTER checked_in_at' },
  { table: 'page_views', column: 'view_date', definition: 'DATE NULL AFTER created_at' },
];

async function columnExists(conn, table, column) {
  const [rows] = await conn.execute(
    `SELECT 1 FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ? LIMIT 1`,
    [table, column],
  );
  return rows.length > 0;
}

async function constraintExists(conn, table, constraint) {
  const [rows] = await conn.execute(
    `SELECT 1 FROM information_schema.TABLE_CONSTRAINTS
      WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = ? AND CONSTRAINT_NAME = ? LIMIT 1`,
    [table, constraint],
  );
  return rows.length > 0;
}

async function indexExists(conn, table, index) {
  const [rows] = await conn.execute(
    `SELECT 1 FROM information_schema.STATISTICS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ? LIMIT 1`,
    [table, index],
  );
  return rows.length > 0;
}

async function columnIsNullable(conn, table, column) {
  const [rows] = await conn.execute(
    `SELECT IS_NULLABLE FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ? LIMIT 1`,
    [table, column],
  );
  return rows[0]?.IS_NULLABLE === 'YES';
}

function mediaFilenames(values) {
  const found = new Set();
  for (const value of values) {
    if (typeof value !== 'string') continue;
    for (const match of value.matchAll(/\/media\/([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.webp)/g)) {
      found.add(match[1]);
    }
  }
  return found;
}

async function backfillMediaUsages(conn) {
  const [mediaRows] = await conn.query('SELECT filename FROM media');
  const knownMedia = new Set(mediaRows.map((row) => row.filename));
  const usages = [];

  const collect = (entityType, entityId, values) => {
    for (const filename of mediaFilenames(values)) {
      if (knownMedia.has(filename)) usages.push([filename, entityType, entityId]);
    }
  };
  const insertCollected = async () => {
    for (let start = 0; start < usages.length; start += 500) {
      const batch = usages.slice(start, start + 500);
      const values = batch.map(() => '(?, ?, ?)').join(', ');
      await conn.execute(
        `INSERT IGNORE INTO media_usages (media_filename, entity_type, entity_id) VALUES ${values}`,
        batch.flat(),
      );
    }
    usages.length = 0;
  };

  let afterId = 0;
  while (true) {
    const [articles] = await conn.execute(
      'SELECT id, featured_image, content FROM articles WHERE id > ? ORDER BY id LIMIT 100',
      [afterId],
    );
    if (!articles.length) break;
    for (const article of articles) {
      afterId = article.id;
      collect('article', article.id, [article.featured_image, article.content]);
    }
    await insertCollected();
  }

  const [galleries] = await conn.query('SELECT id, cover, photos FROM galleries');
  for (const gallery of galleries) collect('gallery', gallery.id, [gallery.cover, gallery.photos]);
  const [settings] = await conn.query('SELECT id, home_gallery, home_slideshow FROM settings');
  for (const row of settings) collect('settings', row.id, [row.home_gallery, row.home_slideshow]);
  const [positions] = await conn.query('SELECT id, avatar_url FROM org_positions');
  for (const position of positions) collect('org_position', position.id, [position.avatar_url]);
  await insertCollected();

  await conn.query(
    `DELETE u FROM media_usages u
      WHERE (u.entity_type = 'article' AND NOT EXISTS (SELECT 1 FROM articles a WHERE a.id = u.entity_id))
         OR (u.entity_type = 'gallery' AND NOT EXISTS (SELECT 1 FROM galleries g WHERE g.id = u.entity_id))
         OR (u.entity_type = 'settings' AND NOT EXISTS (SELECT 1 FROM settings s WHERE s.id = u.entity_id))
         OR (u.entity_type = 'org_position' AND NOT EXISTS (SELECT 1 FROM org_positions o WHERE o.id = u.entity_id))`,
  );
}

const conn = await mysql.createConnection({ uri: url, multipleStatements: true });
try {
  const sql = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
  await conn.query(sql);

  for (const { table, column, definition } of COLUMNS) {
    if (await columnExists(conn, table, column)) continue;
    await conn.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`);
    console.log(`Kolom ${table}.${column} ditambahkan.`);
  }

  await conn.query('UPDATE page_views SET view_date = DATE(created_at) WHERE view_date IS NULL');
  if (await columnIsNullable(conn, 'page_views', 'view_date')) {
    await conn.query('ALTER TABLE page_views MODIFY COLUMN view_date DATE NOT NULL');
    console.log('Kolom page_views.view_date diisi dan diwajibkan.');
  }

  if (!(await indexExists(conn, 'attendance_records', 'idx_attendance_records_ip_time'))) {
    await conn.query('ALTER TABLE attendance_records ADD KEY idx_attendance_records_ip_time (ip_hash, checked_in_at)');
    console.log('Indeks attendance_records.ip_hash dan checked_in_at ditambahkan.');
  }
  if (!(await indexExists(conn, 'page_views', 'idx_page_views_date'))) {
    await conn.query('ALTER TABLE page_views ADD KEY idx_page_views_date (view_date)');
    console.log('Indeks page_views.view_date ditambahkan.');
  }

  await backfillMediaUsages(conn);

  if (!(await columnExists(conn, 'inventory_items', 'active_code'))) {
    await conn.query(
      'ALTER TABLE inventory_items ADD COLUMN active_code VARCHAR(100) GENERATED ALWAYS AS (IF(archived = 0, code, NULL)) STORED',
    );
    console.log('Kolom inventory_items.active_code ditambahkan.');
  }

  if (await indexExists(conn, 'inventory_items', 'uq_inventory_items_code')) {
    await conn.query('ALTER TABLE inventory_items DROP INDEX uq_inventory_items_code');
    console.log('Indeks unik lama inventory_items.code dihapus.');
  }

  if (!(await indexExists(conn, 'inventory_items', 'uq_inventory_items_active_code'))) {
    await conn.query('ALTER TABLE inventory_items ADD UNIQUE KEY uq_inventory_items_active_code (active_code)');
    console.log('Indeks unik inventory_items.active_code ditambahkan.');
  }

  if (!(await constraintExists(conn, 'activities', 'fk_activities_gallery'))) {
    await conn.query('ALTER TABLE activities ADD CONSTRAINT fk_activities_gallery FOREIGN KEY (gallery_id) REFERENCES galleries (id) ON DELETE SET NULL');
    console.log('Relasi activities.gallery_id ditambahkan.');
  }

  console.log('Migrasi skema selesai.');
} finally {
  await conn.end();
}
