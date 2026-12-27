import { mkdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import mysql from 'mysql2/promise';
import { hashPassword } from '../src/lib/password';
import { getE2EEnvironment } from './environment';
import { cleanE2EFixtures, E2E_GALLERY_SLUG, E2E_MEMBER_NAME } from './fixtures';

export default async function globalSetup() {
  const { databaseUrl, adminUsername, adminPassword, uploadDir } = getE2EEnvironment();
  const migration = spawnSync(process.execPath, ['scripts/migrate.mjs'], {
    cwd: process.cwd(),
    env: { ...process.env, DATABASE_URL: databaseUrl },
    encoding: 'utf8',
  });
  if (migration.error) throw migration.error;
  if (migration.status !== 0) throw new Error('Migrasi E2E gagal pada database disposable.');

  await mkdir(uploadDir, { recursive: true });
  const connection = await mysql.createConnection(databaseUrl);
  try {
    await cleanE2EFixtures(connection);
    const passwordHash = await hashPassword(adminPassword);
    const [userResult] = await connection.execute<mysql.ResultSetHeader>(
      `INSERT INTO users (username, password_hash, role, status, must_change_password)
       VALUES (?, ?, 'superadmin', 'active', 0)
       ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), role = 'superadmin',
         status = 'active', must_change_password = 0`,
      [adminUsername, passwordHash],
    );
    const [users] = await connection.execute<mysql.RowDataPacket[]>(
      'SELECT id FROM users WHERE username = ?',
      [adminUsername],
    );
    const userId = Number(users[0]?.id ?? userResult.insertId);
    await connection.execute('DELETE FROM audit_logs WHERE user_id = ?', [userId]);
    await connection.execute(
      'DELETE FROM sessions WHERE user_id = ?',
      [userId],
    );
    await connection.execute('DELETE FROM rate_limits WHERE k LIKE ?', [`login:user:${adminUsername}`]);
    await connection.execute(
      'INSERT INTO members (name, class_name, status, join_date) VALUES (?, ?, ?, CURDATE())',
      [E2E_MEMBER_NAME, 'E2E', 'active'],
    );
    await connection.execute(
      `INSERT INTO galleries (title, slug, photos, event_date, published)
       VALUES (?, ?, ?, CURDATE(), 1)`,
      [
        'E2E Playwright Gallery',
        E2E_GALLERY_SLUG,
        JSON.stringify([
          '/media/00000000-0000-4000-8000-000000000001.webp',
          '/media/00000000-0000-4000-8000-000000000002.webp',
        ]),
      ],
    );
  } finally {
    await connection.end();
  }
}
