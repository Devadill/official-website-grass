import { rm } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import mysql from 'mysql2/promise';
import { getE2EEnvironment } from './environment';
import { cleanE2EFixtures } from './fixtures';

export default async function globalTeardown() {
  const { databaseUrl, adminUsername, uploadDir } = getE2EEnvironment();
  const resolvedTempDir = path.resolve(os.tmpdir());
  if (path.dirname(uploadDir) !== resolvedTempDir || !path.basename(uploadDir).startsWith('website-pmr-e2e-')) {
    throw new Error('Direktori unggahan E2E di luar jalur sementara yang diizinkan.');
  }

  const connection = await mysql.createConnection(databaseUrl);
  try {
    await cleanE2EFixtures(connection);
    const [users] = await connection.execute<mysql.RowDataPacket[]>(
      'SELECT id FROM users WHERE username = ?',
      [adminUsername],
    );
    if (users.length) {
      await connection.execute('DELETE FROM audit_logs WHERE user_id = ?', [users[0].id]);
      await connection.execute('DELETE FROM sessions WHERE user_id = ?', [users[0].id]);
      await connection.execute('DELETE FROM users WHERE id = ?', [users[0].id]);
    }
    await connection.execute('DELETE FROM rate_limits WHERE k LIKE ?', [`login:user:${adminUsername}`]);
  } finally {
    await connection.end();
  }
  await rm(uploadDir, { recursive: true, force: true });
}
