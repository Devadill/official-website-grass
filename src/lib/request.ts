import { createHash } from 'node:crypto';
import { headers } from 'next/headers';

export async function clientIp(): Promise<string> {
  const h = await headers();
  if (process.env.TRUST_PROXY === '1') {
    if (process.env.TRUST_PROXY_MODE === 'cloudflare') {
      const cfIp = h.get('cf-connecting-ip')?.trim();
      if (cfIp && isIpv4OrIpv6(cfIp)) return cfIp.slice(0, 45);
    }

    const trustedList = (process.env.TRUSTED_PROXY_IPS ?? '')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean);
    const forwarded = h.get('x-forwarded-for');
    if (forwarded && trustedList.length > 0) {
      const candidates = forwarded.split(',').map((value) => value.trim());
      const candidate = candidates.find((value) => isIpv4OrIpv6(value));
      if (candidate) return candidate.slice(0, 45);
    }
  }
  return 'unknown';
}

function isIpv4OrIpv6(value: string): boolean {
  return /^[0-9a-fA-F:.]+$/.test(value) && (value.includes('.') || value.includes(':'));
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
