import { createHash, randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { exec, one } from './db';
import { hashPassword, needsRehash, verifyPassword } from './password';

const COOKIE = 'pmr_session';

export type SessionUser = {
  id: number;
  username: string;
  role: string;
  must_change_password: number;
};

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

export async function authenticate(username: string, password: string): Promise<SessionUser | null> {
  const user = await one<SessionUser & { password_hash: string }>(
    "SELECT id, username, role, must_change_password, password_hash FROM users WHERE username = ? AND status = 'active'",
    [username],
  );
  if (!user) {
    await hashPassword(password);
    return null;
  }
  const ok = await verifyPassword(password, user.password_hash);
  if (!ok) return null;

  if (needsRehash(user.password_hash)) {
    await exec('UPDATE users SET password_hash = ? WHERE id = ?', [await hashPassword(password), user.id]);
  }
  await exec('UPDATE users SET last_login = NOW() WHERE id = ?', [user.id]);
  return { id: user.id, username: user.username, role: user.role, must_change_password: user.must_change_password };
}

export async function createSession(userId: number, ipHash: string): Promise<void> {
  const token = randomBytes(32).toString('base64url');
  await exec(
    'INSERT INTO sessions (id, user_id, expires_at, last_seen_at, ip_hash) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 8 HOUR), NOW(), ?)',
    [sha256(token), userId, ipHash],
  );
  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 8 * 60 * 60,
  });
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return null;

  const row = await one<SessionUser & { sid: string }>(
    `SELECT s.id AS sid, u.id, u.username, u.role, u.must_change_password
       FROM sessions s
       JOIN users u ON u.id = s.user_id
      WHERE s.id = ?
        AND u.status = 'active'
        AND s.expires_at > NOW()
        AND s.last_seen_at > DATE_SUB(NOW(), INTERVAL 30 MINUTE)`,
    [sha256(token)],
  );
  if (!row) return null;

  await exec('UPDATE sessions SET last_seen_at = NOW() WHERE id = ?', [row.sid]);
  return { id: row.id, username: row.username, role: row.role, must_change_password: row.must_change_password };
}

export async function requireUser(opts: { allowPending?: boolean } = {}): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect('/admin/login');
  if (user.must_change_password === 1 && !opts.allowPending) redirect('/admin/password');
  return user;
}

export async function requireSuperadmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== 'superadmin') redirect('/admin');
  return user;
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) {
    await exec('DELETE FROM sessions WHERE id = ?', [sha256(token)]);
  }
  store.delete(COOKIE);
}

export async function currentSessionId(): Promise<string> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  return token ? sha256(token) : '';
}

export async function destroyOtherSessions(userId: number, keepId: string): Promise<void> {
  await exec('DELETE FROM sessions WHERE user_id = ? AND id <> ?', [userId, keepId]);
}

export async function destroyAllSessions(userId: number): Promise<void> {
  await exec('DELETE FROM sessions WHERE user_id = ?', [userId]);
}
