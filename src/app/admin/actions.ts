'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import {
  authenticate,
  createSession,
  currentSessionId,
  destroyOtherSessions,
  destroySession,
  getSessionUser,
  requireUser,
} from '@/lib/session';
import { hitRateLimit } from '@/lib/rate-limit';
import { audit } from '@/lib/audit';
import { clientIp, hashIp } from '@/lib/request';
import { hashPassword, verifyPassword } from '@/lib/password';
import { exec, one } from '@/lib/db';
import { passwordSchema } from '@/lib/validation';
import { verifyTurnstileToken } from '@/lib/turnstile';

export type FormState = { error?: string; ok?: string; temporaryPassword?: string } | undefined;

const loginSchema = z.object({
  username: z.string().trim().min(1).max(100),
  password: z.string().min(1).max(200),
});

const GENERIC = 'Username atau password salah.';

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse({
    username: formData.get('username'),
    password: formData.get('password'),
  });
  if (!parsed.success) return { error: GENERIC };

  const ip = await clientIp();
  const turnstileOk = await verifyTurnstileToken(formData.get('cf-turnstile-response'), ip, 'login');
  if (!turnstileOk) return { error: 'Verifikasi keamanan gagal. Muat ulang halaman lalu coba lagi.' };

  const ipOk = await hitRateLimit(`login:ip:${ip}`, 20, 15 * 60);
  const userOk = await hitRateLimit(`login:user:${parsed.data.username.toLowerCase()}`, 5, 15 * 60);
  if (!ipOk || !userOk) return { error: 'Terlalu banyak percobaan. Coba lagi dalam 15 menit.' };

  const user = await authenticate(parsed.data.username, parsed.data.password);
  if (!user) {
    await audit(null, 'login_failed', 'user', parsed.data.username);
    return { error: GENERIC };
  }

  await createSession(user.id, hashIp(ip));
  await audit(user.id, 'login', 'user', String(user.id));
  redirect(user.must_change_password ? '/admin/password' : '/admin');
}

export async function logoutAction(): Promise<void> {
  const user = await getSessionUser();
  if (user) await audit(user.id, 'logout', 'user', String(user.id));
  await destroySession();
  redirect('/admin/login');
}

export async function changePasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser({ allowPending: true });
  const parsed = passwordSchema.safeParse({
    current: formData.get('current'),
    next: formData.get('next'),
    confirm: formData.get('confirm'),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Input tidak valid' };

  const row = await one<{ password_hash: string }>('SELECT password_hash FROM users WHERE id = ?', [user.id]);
  if (!row || !(await verifyPassword(parsed.data.current, row.password_hash))) {
    return { error: 'Password saat ini salah.' };
  }
  await exec('UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ?', [
    await hashPassword(parsed.data.next),
    user.id,
  ]);
  await destroyOtherSessions(user.id, await currentSessionId());
  await audit(user.id, 'password_change', 'user', String(user.id));
  return { ok: 'Password berhasil diganti.' };
}
