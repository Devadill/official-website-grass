import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';

const testUrl = process.env.TEST_DATABASE_URL;
const fixture = randomUUID().replace(/-/g, '');

describe.skipIf(!testUrl)('database integration', () => {
  let db: typeof import('@/lib/db');
  let attendance: typeof import('@/lib/attendance');
  let inventory: typeof import('@/lib/inventory');
  let data: typeof import('@/lib/data');
  let mediaUsages: typeof import('@/lib/media-usages');
  let rateLimit: typeof import('@/lib/rate-limit');
  let userId = 0;
  let memberId = 0;
  let secondMemberId = 0;
  let sessionId = 0;
  let articleId = 0;
  let commentId = 0;
  let pageViewId = 0;
  let mediaFilename = '';
  let equipmentId = 0;
  let equipmentBatchId = 0;
  let medicineId = 0;
  let medicineBatchId = 0;

  beforeAll(async () => {
    if (!testUrl) return;
    const target = new URL(testUrl);
    const databaseName = decodeURIComponent(target.pathname.slice(1));
    if (!/(^|[_-])(test|testing|disposable)([_-]|$)/i.test(databaseName)) {
      throw new Error('Nama database TEST_DATABASE_URL harus menandakan target test/disposable.');
    }
    if (process.env.DATABASE_URL) {
      const source = new URL(process.env.DATABASE_URL);
      if (source.hostname === target.hostname && source.port === target.port && source.pathname === target.pathname) {
        throw new Error('TEST_DATABASE_URL harus berbeda dari DATABASE_URL.');
      }
    }

    for (let attempt = 0; attempt < 2; attempt += 1) {
      const migration = spawnSync(process.execPath, ['scripts/migrate.mjs'], {
        cwd: process.cwd(),
        env: { ...process.env, DATABASE_URL: testUrl },
        encoding: 'utf8',
      });
      if (migration.status !== 0) throw new Error(`Migrasi idempoten pada TEST_DATABASE_URL gagal (percobaan ${attempt + 1}).`);
    }

    process.env.DATABASE_URL = testUrl;
    [db, attendance, inventory, data, mediaUsages, rateLimit] = await Promise.all([
      import('@/lib/db'),
      import('@/lib/attendance'),
      import('@/lib/inventory'),
      import('@/lib/data'),
      import('@/lib/media-usages'),
      import('@/lib/rate-limit'),
    ]);

    const user = await db.exec(
      'INSERT INTO users (username, password_hash) VALUES (?, ?)',
      [`it_${fixture}`, 'integration-test-hash'],
    );
    userId = user.insertId;
    const member = await db.exec(
      "INSERT INTO members (name, class_name, status) VALUES (?, ?, 'active')",
      [`Anggota ${fixture}`, 'XI'],
    );
    memberId = member.insertId;
    const secondMember = await db.exec(
      "INSERT INTO members (name, class_name, status) VALUES (?, ?, 'active')",
      [`Anggota kedua ${fixture}`, 'XI'],
    );
    secondMemberId = secondMember.insertId;
    const token = `integration-${fixture}`;
    const session = await db.exec(
      `INSERT INTO attendance_sessions (title, session_date, status, opened_at, qr_token_hash, qr_expires_at)
       VALUES (?, CURDATE(), 'open', NOW(), ?, DATE_ADD(NOW(), INTERVAL 30 MINUTE))`,
      [`Sesi ${fixture}`, attendance.attendanceTokenHash(token)],
    );
    sessionId = session.insertId;
    await db.exec(
      "INSERT INTO attendance_records (session_id, member_id, status) VALUES (?, ?, 'pending')",
      [sessionId, memberId],
    );
    await db.exec(
      "INSERT INTO attendance_records (session_id, member_id, status) VALUES (?, ?, 'pending')",
      [sessionId, secondMemberId],
    );

    mediaFilename = `${fixture.slice(0, 8)}-${fixture.slice(8, 12)}-4${fixture.slice(13, 16)}-a${fixture.slice(17, 20)}-${fixture.slice(20, 32)}.webp`;
    await db.exec(
      'INSERT INTO media (filename, original_name, mime, size) VALUES (?, ?, ?, ?)',
      [mediaFilename, 'integration.webp', 'image/webp', 1],
    );
    const article = await db.exec(
      `INSERT INTO articles (slug, title, status, featured_image, content, published_at)
       VALUES (?, ?, 'published', ?, ?, NOW())`,
      [`it-${fixture}`, 'Artikel integrasi', `/media/${mediaFilename}`, `<p><img src="/media/${mediaFilename}"></p>`],
    );
    articleId = article.insertId;
    await mediaUsages.syncMediaUsages('article', articleId, [`/media/${mediaFilename}`, `<img src="/media/${mediaFilename}">`]);
    const comment = await db.exec(
      `INSERT INTO article_comments (article_id, author_name, content, status)
       VALUES (?, ?, 'Komentar integrasi', 'pending')`,
      [articleId, `Komentar ${fixture}`],
    );
    commentId = comment.insertId;
    const pageView = await db.exec(
      `INSERT INTO page_views (path, device, view_date) VALUES ('/integration-test', 'unknown', CURDATE())`,
    );
    pageViewId = pageView.insertId;

    const equipment = await db.exec(
      `INSERT INTO inventory_items (code, name, kind, category, unit, min_stock, location, description, medicine_type, usage_notes, storage_notes)
       VALUES (?, 'Peralatan integrasi', 'equipment', 'Uji', 'unit', 0, '', '', '', '', '')`,
      [`EQ-${fixture}`],
    );
    equipmentId = equipment.insertId;
    const equipmentBatch = await db.exec(
      `INSERT INTO inventory_batches (item_id, batch_number, received_date, quantity, condition_notes)
       VALUES (?, ?, CURDATE(), 3, '')`,
      [equipmentId, `B-EQ-${fixture}`],
    );
    equipmentBatchId = equipmentBatch.insertId;

    const medicine = await db.exec(
      `INSERT INTO inventory_items (code, name, kind, category, unit, min_stock, location, description, medicine_type, usage_notes, storage_notes)
       VALUES (?, 'Obat integrasi', 'medicine', 'Uji', 'strip', 0, '', '', 'tablet', 'uji', '')`,
      [`MD-${fixture}`],
    );
    medicineId = medicine.insertId;
    const medicineBatch = await db.exec(
      `INSERT INTO inventory_batches (item_id, batch_number, expiry_date, received_date, quantity, condition_notes)
       VALUES (?, ?, '2099-12-31', CURDATE(), 3, '')`,
      [medicineId, `B-MD-${fixture}`],
    );
    medicineBatchId = medicineBatch.insertId;
  }, 60_000);

  afterAll(async () => {
    if (!db || !userId) return;
    await db.exec('DELETE FROM rate_limits WHERE k = ?', [`it:${fixture}`]);
    await db.exec('DELETE FROM audit_logs WHERE user_id = ?', [userId]);
    await db.exec('DELETE FROM inventory_movements WHERE batch_id IN (?, ?)', [equipmentBatchId, medicineBatchId]);
    await db.exec('DELETE FROM inventory_batches WHERE id IN (?, ?)', [equipmentBatchId, medicineBatchId]);
    await db.exec('DELETE FROM inventory_items WHERE id IN (?, ?)', [equipmentId, medicineId]);
    await db.exec('DELETE FROM attendance_records WHERE session_id = ?', [sessionId]);
    await db.exec('DELETE FROM attendance_sessions WHERE id = ?', [sessionId]);
    await db.exec('DELETE FROM members WHERE id = ?', [memberId]);
    await db.exec('DELETE FROM members WHERE id = ?', [secondMemberId]);
    await db.exec('DELETE FROM media_usages WHERE entity_type = ? AND entity_id = ?', ['article', articleId]);
    await db.exec('DELETE FROM article_comments WHERE id = ?', [commentId]);
    await db.exec('DELETE FROM articles WHERE id = ?', [articleId]);
    await db.exec('DELETE FROM media WHERE filename = ?', [mediaFilename]);
    await db.exec('DELETE FROM page_views WHERE id = ?', [pageViewId]);
    await db.exec('DELETE FROM users WHERE id = ?', [userId]);
    await db.pool.end();
  });

  it('records check-ins and reports shared-IP pairs only when less than 60 seconds apart', async () => {
    const ipHash = 'a'.repeat(64);
    const recorded = await attendance.recordMemberCheckin({
      sessionId,
      memberId,
      token: `integration-${fixture}`,
      ipHash,
    });
    expect(recorded).toBe(true);
    expect(await attendance.recordMemberCheckin({
      sessionId,
      memberId: secondMemberId,
      token: `integration-${fixture}`,
      ipHash,
    })).toBe(true);

    expect(await attendance.getNearbyCheckins(sessionId)).toHaveLength(1);
    await db.exec(
      `UPDATE attendance_records SET checked_in_at = CASE member_id
         WHEN ? THEN '2026-12-26 12:00:00'
         WHEN ? THEN '2026-12-26 12:01:00'
       END WHERE session_id = ?`,
      [memberId, secondMemberId, sessionId],
    );
    expect(await attendance.getNearbyCheckins(sessionId)).toHaveLength(0);

    const record = await db.one<{ status: string; ip_hash: string }>(
      'SELECT status, ip_hash FROM attendance_records WHERE session_id = ? AND member_id = ?',
      [sessionId, memberId],
    );
    expect(record).toEqual({ status: 'present', ip_hash: ipHash });
  });

  it('reports the relation-backed article media usage', async () => {
    const items = await data.listAdminMedia();
    expect(items.find((item) => item.filename === mediaFilename)).toMatchObject({ usageCount: 1, inUse: true });
    expect(await data.mediaInUse(mediaFilename)).toBe(true);
  });

  it('keeps comments pending until approved and aggregates the indexed view date', async () => {
    const pending = await data.listPendingArticleComments();
    expect(pending.find((comment) => comment.id === commentId)).toMatchObject({
      author_name: `Komentar ${fixture}`,
      article_id: articleId,
    });
    expect((await data.listApprovedArticleComments(articleId)).some((comment) => comment.id === commentId)).toBe(false);

    await db.exec("UPDATE article_comments SET status = 'approved' WHERE id = ?", [commentId]);
    expect((await data.listApprovedArticleComments(articleId)).some((comment) => comment.id === commentId)).toBe(true);

    const pageViewDate = await db.one<{ date: string }>(
      "SELECT DATE_FORMAT(view_date, '%Y-%m-%d') AS date FROM page_views WHERE id = ?",
      [pageViewId],
    );
    const dailyViews = await data.viewsPerDay();
    expect(dailyViews.find((row) => row.date === pageViewDate?.date)?.views).toBeGreaterThan(0);
  });

  it('applies weighted rate-limit costs for uploads', async () => {
    expect(await rateLimit.hitRateLimit(`it:${fixture}`, 2, 60, 2)).toBe(true);
    expect(await rateLimit.hitRateLimit(`it:${fixture}`, 2, 60)).toBe(false);
  });

  it('moves equipment and medicine stock using MySQL transactions', async () => {
    const actor = { userId, ipHash: 'b'.repeat(64) };
    const equipmentMove = await inventory.moveEquipmentStock({
      item_id: equipmentId,
      direction: 'out',
      quantity: 1,
      reason: 'Tes integrasi',
      organization: '',
    }, actor);
    const medicineMove = await inventory.moveInventoryStock({
      batch_id: medicineBatchId,
      direction: 'out',
      quantity: 1,
      reason: 'Tes integrasi',
      purpose: 'use',
    }, actor);

    expect(equipmentMove).toHaveProperty('id');
    expect(medicineMove).toHaveProperty('id');
    const equipmentStock = await db.one<{ quantity: number }>('SELECT quantity FROM inventory_batches WHERE id = ?', [equipmentBatchId]);
    const medicineStock = await db.one<{ quantity: number }>('SELECT quantity FROM inventory_batches WHERE id = ?', [medicineBatchId]);
    expect(Number(equipmentStock?.quantity)).toBe(2);
    expect(Number(medicineStock?.quantity)).toBe(2);
  });
});
