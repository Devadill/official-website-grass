'use server';

import { randomBytes } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { audit } from '@/lib/audit';
import { pool } from '@/lib/db';
import { validateMediaReferences } from '@/lib/media-security';
import { hashPassword } from '@/lib/password';
import { requireSuperadmin, requireUser } from '@/lib/session';
import { syncMediaUsages } from '@/lib/media-usages';
import { adminUsernameSchema, memberSchema, orgPositionSchema } from '@/lib/validation';
import type { FormState } from './actions';

function formString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === 'string' ? value.trim() : '';
}

function formId(formData: FormData): number | null {
  const value = formString(formData, 'id');
  if (!value) return null;
  if (!/^\d+$/.test(value)) return Number.NaN;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : Number.NaN;
}

function revalidateManagement(): void {
  revalidatePath('/', 'layout');
  revalidatePath('/admin');
}

export async function saveMemberAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = formId(formData);
  if (Number.isNaN(id)) return { error: 'ID anggota tidak valid.' };
  const parsed = memberSchema.safeParse({
    name: formString(formData, 'name'),
    class_name: formString(formData, 'class_name'),
    position: formString(formData, 'position'),
    status: formString(formData, 'status'),
    join_date: formString(formData, 'join_date'),
    tenure_start: formString(formData, 'tenure_start'),
    tenure_end: formString(formData, 'tenure_end'),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Input tidak valid.' };
  const m = parsed.data;
  if (id) {
    const result = await pool.execute(
      'UPDATE members SET name = ?, class_name = ?, position = ?, status = ?, join_date = ?, tenure_start = ?, tenure_end = ? WHERE id = ?',
      [m.name, m.class_name, m.position, m.status, m.join_date || null, m.tenure_start || null, m.tenure_end || null, id],
    );
    const [header] = result;
    if (!('affectedRows' in header) || header.affectedRows === 0) {
      const [rows] = await pool.execute('SELECT id FROM members WHERE id = ?', [id]);
      if (!(rows as unknown[]).length) return { error: 'Anggota tidak ditemukan.' };
    }
    await audit(user.id, 'member_update', 'member', String(id));
  } else {
    const [result] = await pool.execute(
      'INSERT INTO members (name, class_name, position, status, join_date, tenure_start, tenure_end) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [m.name, m.class_name, m.position, m.status, m.join_date || null, m.tenure_start || null, m.tenure_end || null],
    );
    const newId = 'insertId' in result ? result.insertId : 0;
    await audit(user.id, 'member_create', 'member', String(newId));
  }
  revalidateManagement();
  return { ok: 'Data anggota disimpan.' };
}

export async function deactivateMemberAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = formId(formData);
  if (!id || Number.isNaN(id)) return;
  const [result] = await pool.execute("UPDATE members SET status = 'inactive' WHERE id = ?", [id]);
  if ('affectedRows' in result && result.affectedRows > 0) {
    await audit(user.id, 'member_deactivate', 'member', String(id));
    revalidateManagement();
  }
}

export async function saveOrgPositionAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = formId(formData);
  if (Number.isNaN(id)) return { error: 'ID pengurus tidak valid.' };
  const parsed = orgPositionSchema.safeParse({
    group_key: formString(formData, 'group_key'),
    title: formString(formData, 'title'),
    name: formString(formData, 'name'),
    avatar_url: formString(formData, 'avatar_url'),
    sort_order: formString(formData, 'sort_order') || '0',
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Input tidak valid.' };
  const p = parsed.data;
  if (!(await validateMediaReferences([p.avatar_url]))) return { error: 'Avatar tidak ditemukan atau tidak valid.' };
  if (id) {
    const [result] = await pool.execute(
      'UPDATE org_positions SET group_key = ?, title = ?, name = ?, avatar_url = ?, sort_order = ? WHERE id = ?',
      [p.group_key, p.title, p.name, p.avatar_url || null, p.sort_order, id],
    );
    if ('affectedRows' in result && result.affectedRows === 0) {
      const [rows] = await pool.execute('SELECT id FROM org_positions WHERE id = ?', [id]);
      if (!(rows as unknown[]).length) return { error: 'Data pengurus tidak ditemukan.' };
    }
    await syncMediaUsages('org_position', id, [p.avatar_url]);
    await audit(user.id, 'org_position_update', 'org_position', String(id));
  } else {
    const [result] = await pool.execute(
      'INSERT INTO org_positions (group_key, title, name, avatar_url, sort_order) VALUES (?, ?, ?, ?, ?)',
      [p.group_key, p.title, p.name, p.avatar_url || null, p.sort_order],
    );
    const newId = 'insertId' in result ? result.insertId : 0;
    await syncMediaUsages('org_position', newId, [p.avatar_url]);
    await audit(user.id, 'org_position_create', 'org_position', String(newId));
  }
  revalidateManagement();
  return { ok: 'Data pengurus disimpan.' };
}

export async function deleteOrgPositionAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = formId(formData);
  if (!id || Number.isNaN(id)) return;
  const [result] = await pool.execute('DELETE FROM org_positions WHERE id = ?', [id]);
  if ('affectedRows' in result && result.affectedRows > 0) {
    await syncMediaUsages('org_position', id, []);
    await audit(user.id, 'org_position_delete', 'org_position', String(id));
    revalidateManagement();
  }
}

export async function createAdminAccountAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requireSuperadmin();
  const usernameParsed = adminUsernameSchema.safeParse(formString(formData, 'username'));
  if (!usernameParsed.success) return { error: usernameParsed.error.issues[0]?.message ?? 'Username tidak valid.' };

  const temporaryPassword = randomBytes(18).toString('base64url');
  const passwordHash = await hashPassword(temporaryPassword);
  const connection = await pool.getConnection();
  let newId = 0;
  try {
    await connection.beginTransaction();
    const [result] = await connection.execute(
      "INSERT INTO users (username, password_hash, role, status, must_change_password) VALUES (?, ?, 'admin', 'active', 1)",
      [usernameParsed.data, passwordHash],
    );
    newId = 'insertId' in result ? result.insertId : 0;
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'ER_DUP_ENTRY') {
      return { error: 'Username tersebut sudah digunakan.' };
    }
    throw error;
  } finally {
    connection.release();
  }
  await audit(actor.id, 'admin_account_create', 'user', String(newId));
  revalidateManagement();
  return { ok: 'Akun admin berhasil dibuat.', temporaryPassword };
}

export async function resetAdminPasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requireSuperadmin();
  const id = formId(formData);
  if (!id || Number.isNaN(id)) return { error: 'ID akun tidak valid.' };
  if (id === actor.id) return { error: 'Anda tidak dapat mereset password sendiri dari sini. Gunakan halaman ubah password.' };

  const temporaryPassword = randomBytes(18).toString('base64url');
  const passwordHash = await hashPassword(temporaryPassword);
  const connection = await pool.getConnection();
  let found = false;
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute('SELECT id, role FROM users WHERE id = ? FOR UPDATE', [id]);
    const target = (rows as Array<{ id: number; role: string }>)[0];
    if (!target || target.role !== 'admin') {
      await connection.rollback();
      return { error: 'Akun admin tidak ditemukan.' };
    }
    await connection.execute('UPDATE users SET password_hash = ?, must_change_password = 1 WHERE id = ?', [passwordHash, id]);
    await connection.execute('DELETE FROM sessions WHERE user_id = ?', [id]);
    await connection.commit();
    found = true;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  if (!found) return { error: 'Akun admin tidak ditemukan.' };
  await audit(actor.id, 'admin_password_reset', 'user', String(id));
  revalidateManagement();
  return { ok: 'Password sementara berhasil dibuat.', temporaryPassword };
}

export async function setAdminAccountStatusAction(formData: FormData): Promise<void> {
  const actor = await requireSuperadmin();
  const id = formId(formData);
  const status = formString(formData, 'status');
  if (!id || Number.isNaN(id) || (status !== 'active' && status !== 'inactive')) {
    redirect('/admin/akun?error=not-found');
  }
  if (id === actor.id && status === 'inactive') redirect('/admin/akun?error=self');

  const connection = await pool.getConnection();
  let changed = false;
  let errorCode: 'not-found' | 'last-superadmin' | 'update-failed' | null = null;
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute('SELECT id, role, status FROM users ORDER BY id FOR UPDATE');
    const users = rows as Array<{ id: number; role: string; status: string }>;
    const target = users.find((row) => row.id === id);
    if (!target) {
      await connection.rollback();
      errorCode = 'not-found';
    } else if (status === 'inactive' && target.role === 'superadmin' && target.status === 'active' &&
      users.filter((row) => row.role === 'superadmin' && row.status === 'active').length <= 1) {
      await connection.rollback();
      errorCode = 'last-superadmin';
    } else {
      if (target.status !== status) {
        await connection.execute('UPDATE users SET status = ? WHERE id = ?', [status, id]);
        if (status === 'inactive') await connection.execute('DELETE FROM sessions WHERE user_id = ?', [id]);
        changed = true;
      }
      await connection.commit();
    }
  } catch {
    await connection.rollback().catch(() => undefined);
    errorCode = 'update-failed';
  } finally {
    connection.release();
  }

  if (errorCode) redirect(`/admin/akun?error=${errorCode}`);
  if (changed) {
    await audit(actor.id, status === 'active' ? 'admin_account_activate' : 'admin_account_deactivate', 'user', String(id));
    revalidateManagement();
  }
  redirect('/admin/akun?updated=1');
}
