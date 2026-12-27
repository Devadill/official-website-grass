'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { clientIp, hashIp } from '@/lib/request';
import { hitRateLimit } from '@/lib/rate-limit';
import { recordMemberCheckin } from '@/lib/attendance';

export async function checkInAction(formData: FormData): Promise<void> {
  const parsed = z.object({
    sessionId: z.coerce.number().int().positive(),
    memberId: z.coerce.number().int().positive(),
    token: z.string().regex(/^[A-Za-z0-9_-]{40,50}$/),
  }).safeParse({
    sessionId: formData.get('session_id'),
    memberId: formData.get('member_id'),
    token: formData.get('token'),
  });
  if (!parsed.success) redirect('/presensi/gagal');

  const ip = await clientIp();
  if (!await hitRateLimit(`attendance:${parsed.data.sessionId}:${ip}`, 20, 15 * 60)) redirect('/presensi/gagal?reason=rate');
  const recorded = await recordMemberCheckin({
    ...parsed.data,
    sessionId: parsed.data.sessionId,
    ipHash: ip === 'unknown' ? null : hashIp(ip),
  });
  redirect(recorded ? '/presensi/berhasil' : '/presensi/gagal');
}
