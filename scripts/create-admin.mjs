import mysql from 'mysql2/promise';
import { randomBytes, scrypt as scryptCb } from 'node:crypto';

const url = process.env.DATABASE_URL;
const username = (process.env.ADMIN_USERNAME ?? '').trim();
if (!url || !username) {
  console.error('Set DATABASE_URL dan ADMIN_USERNAME (opsional ADMIN_PASSWORD, minimal 12 karakter).');
  process.exit(1);
}

const password = process.env.ADMIN_PASSWORD || randomBytes(12).toString('base64url');
if (password.length < 12) {
  console.error('ADMIN_PASSWORD minimal 12 karakter.');
  process.exit(1);
}

const N = 16384;
const R = 8;
const P = 1;
const KEYLEN = 64;
const salt = randomBytes(16);
const key = await new Promise((resolve, reject) =>
  scryptCb(password, salt, KEYLEN, { N, r: R, p: P, maxmem: 64 * 1024 * 1024 }, (err, derived) =>
    err ? reject(err) : resolve(derived),
  ),
);
const hash = `scrypt$${N}$${R}$${P}$${salt.toString('base64')}$${key.toString('base64')}`;

const conn = await mysql.createConnection(url);
try {
  const [result] = await conn.execute(
    "INSERT IGNORE INTO users (username, password_hash, role, must_change_password, status) VALUES (?, ?, 'superadmin', 1, 'active')",
    [username, hash],
  );
  if (result.affectedRows === 0) {
    console.log('Pengguna sudah ada. Tidak ada perubahan.');
  } else {
    console.log(`Admin "${username}" dibuat.`);
    if (!process.env.ADMIN_PASSWORD) console.log(`Password sementara: ${password}`);
    console.log('Anda akan diminta mengganti password saat login pertama.');
  }
} finally {
  await conn.end();
}
