import { spawnSync } from 'node:child_process';

if (!process.env.DATABASE_URL || !process.env.RESTORE_TEST_DATABASE_URL) {
  console.error('DATABASE_URL dan RESTORE_TEST_DATABASE_URL wajib diatur untuk verifikasi restore.');
  process.exit(1);
}

const source = new URL(process.env.DATABASE_URL);
const target = new URL(process.env.RESTORE_TEST_DATABASE_URL);
if (source.hostname === target.hostname && source.port === target.port && source.pathname === target.pathname) {
  console.error('RESTORE_TEST_DATABASE_URL harus menunjuk ke database terpisah dari sumber.');
  process.exit(1);
}

const result = spawnSync(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', 'tests/backup-restore.test.ts'], {
  cwd: process.cwd(),
  env: process.env,
  stdio: 'inherit',
});
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);
