'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { audit } from '@/lib/audit';
import { closeAttendanceSession, createAttendanceSession, getPublicCheckinSession, openAttendanceSession, rotateAttendanceToken, setAttendanceStatus } from '@/lib/attendance';
import { requireUser } from '@/lib/session';

const idSchema = z.coerce.number().int().positive();
const statusSchema = z.enum(['present', 'excused', 'absent', 'pending']);

export async function createAttendanceSessionAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const parsed = z.object({
    title: z.string().trim().min(3).max(150),
    sessionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
      const date = new Date(`${value}T00:00:00.000Z`);
      return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
    }),
    location: z.string().trim().max(255),
  }).safeParse({
    title: formData.get('title'),
    sessionDate: formData.get('session_date'),
    location: formData.get('location') ?? '',
  });
  if (!parsed.success) redirect('/admin/presensi?error=invalid_session');

  const id = await createAttendanceSession({ ...parsed.data, userId: user.id });
  await audit(user.id, 'attendance_session_create', 'attendance_session', String(id));
  revalidatePath('/admin/presensi');
  redirect(`/admin/presensi?month=${parsed.data.sessionDate.slice(0, 7)}&id=${id}&notice=session_created`);
}

export async function openAttendanceSessionAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const parsed = z.object({ sessionId: idSchema, month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/) }).safeParse({ sessionId: formData.get('session_id'), month: formData.get('month') });
  if (!parsed.success) redirect('/admin/presensi?error=invalid_session');
  let token = '';
  try {
    await openAttendanceSession(parsed.data.sessionId);
    token = await rotateAttendanceToken(parsed.data.sessionId);
  } catch {
    redirect(`/admin/presensi?month=${parsed.data.month}&id=${parsed.data.sessionId}&error=session_state`);
  }
  await audit(user.id, 'attendance_session_open', 'attendance_session', String(parsed.data.sessionId));
  revalidatePath('/admin/presensi');
  redirect(`/admin/presensi?month=${parsed.data.month}&id=${parsed.data.sessionId}&token=${encodeURIComponent(token)}&notice=session_open`);
}

export async function closeAttendanceSessionAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const parsed = z.object({ sessionId: idSchema, month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/) }).safeParse({ sessionId: formData.get('session_id'), month: formData.get('month') });
  if (!parsed.success) redirect('/admin/presensi?error=invalid_session');
  try {
    await closeAttendanceSession(parsed.data.sessionId);
  } catch {
    redirect(`/admin/presensi?month=${parsed.data.month}&id=${parsed.data.sessionId}&error=session_state`);
  }
  await audit(user.id, 'attendance_session_close', 'attendance_session', String(parsed.data.sessionId));
  revalidatePath('/admin/presensi');
  redirect(`/admin/presensi?month=${parsed.data.month}&id=${parsed.data.sessionId}&notice=session_closed`);
}

export async function rotateAttendanceTokenAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const parsed = z.object({ sessionId: idSchema, month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/) }).safeParse({ sessionId: formData.get('session_id'), month: formData.get('month') });
  if (!parsed.success) redirect('/admin/presensi?error=invalid_session');
  let token = '';
  try {
    token = await rotateAttendanceToken(parsed.data.sessionId);
  } catch {
    redirect(`/admin/presensi?month=${parsed.data.month}&id=${parsed.data.sessionId}&error=session_state`);
  }
  await audit(user.id, 'attendance_qr_rotate', 'attendance_session', String(parsed.data.sessionId));
  revalidatePath('/admin/presensi');
  redirect(`/admin/presensi?month=${parsed.data.month}&id=${parsed.data.sessionId}&token=${encodeURIComponent(token)}&notice=qr_rotated`);
}

export async function updateAttendanceRecordAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const parsed = z.object({
    sessionId: idSchema,
    month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
    memberId: idSchema,
    status: statusSchema,
    notes: z.string().trim().max(500),
    token: z.string().max(50).optional(),
  }).safeParse({
    sessionId: formData.get('session_id'),
    month: formData.get('month'),
    memberId: formData.get('member_id'),
    status: formData.get('status'),
    notes: formData.get('notes') ?? '',
    token: formData.get('token') || undefined,
  });
  if (!parsed.success) redirect('/admin/presensi?error=invalid_record');
  try {
    await setAttendanceStatus({ ...parsed.data, userId: user.id });
  } catch {
    redirect(`/admin/presensi?month=${parsed.data.month}&id=${parsed.data.sessionId}&error=session_state`);
  }
  await audit(user.id, 'attendance_record_update', 'attendance_record', `${parsed.data.sessionId}:${parsed.data.memberId}`);
  revalidatePath('/admin/presensi');
  const token = parsed.data.token && await getPublicCheckinSession(parsed.data.sessionId, parsed.data.token) ? `&token=${encodeURIComponent(parsed.data.token)}` : '';
  redirect(`/admin/presensi?month=${parsed.data.month}&id=${parsed.data.sessionId}${token}&notice=record_updated`);
}
