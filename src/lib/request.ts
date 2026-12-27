import { createHash } from 'node:crypto';
import { headers } from 'next/headers';

export async function clientIp(): Promise<string> {
  const h = await headers();
  if (process.env.TRUST_PROXY === '1') {
    const forwarded = h.get('x-forwarded-for');
    if (forwarded) return forwarded.split(',')[0].trim().slice(0, 45);
  }
  return 'unknown';
}

export function hashIp(ip: string): string {
  // Salt harian mengikuti tanggal WIB agar batas hari tidak bergeser 7 jam dari UTC.
  const day = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  return createHash('sha256')
    .update(`${process.env.IP_HASH_SALT ?? ''}|${day}|${ip}`)
    .digest('hex');
}
