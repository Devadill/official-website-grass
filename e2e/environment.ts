import path from 'node:path';

export function getE2EEnvironment() {
  const databaseUrl = process.env.E2E_DATABASE_URL?.trim();
  const adminUsername = process.env.E2E_ADMIN_USERNAME?.trim();
  const adminPassword = process.env.E2E_ADMIN_PASSWORD;
  const uploadDir = process.env.E2E_UPLOAD_DIR;

  if (!databaseUrl) throw new Error('E2E_DATABASE_URL wajib diatur untuk tes Playwright.');
  if (!adminUsername || !/^[a-zA-Z0-9._-]{3,100}$/.test(adminUsername)) {
    throw new Error('E2E_ADMIN_USERNAME wajib berisi 3-100 karakter huruf, angka, titik, garis bawah, atau tanda hubung.');
  }
  if (!adminPassword || adminPassword.length < 12 || adminPassword.length > 200) {
    throw new Error('E2E_ADMIN_PASSWORD wajib berisi 12-200 karakter.');
  }
  if (!uploadDir) throw new Error('Direktori unggahan E2E belum dikonfigurasi.');

  let target: URL;
  try {
    target = new URL(databaseUrl);
  } catch {
    throw new Error('E2E_DATABASE_URL harus berupa URL MySQL valid.');
  }

  const databaseName = decodeURIComponent(target.pathname.replace(/^\/+/, ''));
  if (target.protocol !== 'mysql:') {
    throw new Error('E2E_DATABASE_URL harus memakai skema mysql://.');
  }
  if (!/(^|[_-])(test|testing|disposable)([_-]|$)/i.test(databaseName)) {
    throw new Error('Nama database E2E_DATABASE_URL harus menandakan target test/disposable.');
  }

  for (const sourceValue of [process.env.DATABASE_URL, process.env.TEST_DATABASE_URL]) {
    if (!sourceValue) continue;
    const source = new URL(sourceValue);
    if (source.hostname === target.hostname && source.port === target.port && source.pathname === target.pathname) {
      throw new Error('E2E_DATABASE_URL harus berbeda dari DATABASE_URL dan TEST_DATABASE_URL.');
    }
  }

  const resolvedUploadDir = path.resolve(uploadDir);
  if (!path.basename(resolvedUploadDir).startsWith('website-pmr-e2e-')) {
    throw new Error('Direktori unggahan E2E tidak memenuhi batas aman.');
  }

  return { databaseUrl, adminUsername, adminPassword, uploadDir: resolvedUploadDir };
}
