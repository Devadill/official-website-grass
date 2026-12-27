import { describe, expect, it } from 'vitest';
import mysql from 'mysql2/promise';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { BACKUP_DIR, writeBackup } from '@/lib/backup';

const TABLES = [
  'users',
  'articles',
  'media_usages',
  'media',
  'settings',
  'members',
  'attendance_sessions',
  'attendance_records',
  'inventory_items',
  'inventory_batches',
  'inventory_movements',
  'org_positions',
  'galleries',
  'activities',
  'article_comments',
  'audit_logs',
];

/**
 * Uji pemulihan nyata. Sengaja opt-in lewat RESTORE_TEST_DATABASE_URL agar
 * `npm test` tidak pernah membuat atau menghapus database pada environment produksi.
 */
const adminUrl = process.env.RESTORE_TEST_DATABASE_URL;
const sourceUrl = process.env.DATABASE_URL;

describe.skipIf(!adminUrl || !sourceUrl)('backup restore', () => {
  it('restores a generated dump into a migrated disposable database', async () => {
    const testDb = `pmr_restore_${randomUUID().replace(/-/g, '')}`;
    const admin = await mysql.createConnection({ uri: adminUrl!, multipleStatements: true });
    const source = await mysql.createConnection({ uri: sourceUrl! });
    const sourceTarget = new URL(sourceUrl!);
    const adminTarget = new URL(adminUrl!);
    if (sourceTarget.hostname === adminTarget.hostname && sourceTarget.port === adminTarget.port && sourceTarget.pathname === adminTarget.pathname) {
      await source.end();
      await admin.end();
      throw new Error('RESTORE_TEST_DATABASE_URL harus menunjuk ke database terpisah dari DATABASE_URL.');
    }
    const testUrl = new URL(adminUrl!);
    testUrl.pathname = `/${testDb}`;

    try {
      await admin.query(`CREATE DATABASE \`${testDb}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
      const mig = spawnSync(process.execPath, ['scripts/migrate.mjs'], {
        cwd: process.cwd(),
        env: { ...process.env, DATABASE_URL: testUrl.toString() },
        encoding: 'utf8',
      });
      expect(mig.status, mig.stderr).toBe(0);

      const filename = await writeBackup();
      const dump = await readFile(path.join(BACKUP_DIR, filename), 'utf8');
      expect(dump).toContain('DELETE FROM `settings`;');
      expect(dump).toContain('SET FOREIGN_KEY_CHECKS = 0;');

      const target = await mysql.createConnection({ uri: testUrl.toString(), multipleStatements: true });
      // Baris sesi aktif mereferensikan users; restore harus tetap berhasil.
      await target.query(
        "INSERT INTO users (id, username, password_hash) VALUES (999, 'restore-probe', 'x')",
      );
      await target.query(
        "INSERT INTO sessions (id, user_id, expires_at, last_seen_at) VALUES (REPEAT('a', 64), 999, NOW(), NOW())",
      );
      await target.query(dump);

      for (const table of TABLES) {
        const [sourceRows] = await source.query(`SELECT COUNT(*) AS c FROM \`${table}\``);
        const [targetRows] = await target.query(`SELECT COUNT(*) AS c FROM \`${table}\``);
        expect((targetRows as Array<{ c: number }>)[0].c, table).toBe((sourceRows as Array<{ c: number }>)[0].c);
      }
      await target.end();
    } finally {
      await source.end();
      await admin.query(`DROP DATABASE IF EXISTS \`${testDb}\``);
      await admin.end();
    }
  }, 60_000);
});
