import { headers } from 'next/headers';
import { exec } from './db';
import { clientIp, hashIp } from './request';

function deviceOf(ua: string): string {
  const s = ua.toLowerCase();
  if (!s) return 'unknown';
  if (/ipad|tablet/.test(s)) return 'tablet';
  if (/mobile|android|iphone/.test(s)) return 'mobile';
  return 'desktop';
}

export async function recordPageView(requestedPath?: string): Promise<void> {
  try {
    const h = await headers();
    const path = (requestedPath ?? h.get('x-pathname') ?? '/').slice(0, 255);
    if (path.startsWith('/admin') || path.startsWith('/media')) return;

    let referrerHost: string | null = null;
    const referer = h.get('referer');
    if (referer) {
      try {
        referrerHost = new URL(referer).host.slice(0, 255);
      } catch {
        referrerHost = null;
      }
    }

    await exec(
      'INSERT INTO page_views (path, ip_hash, referrer_host, device, view_date) VALUES (?, ?, ?, ?, DATE(NOW()))',
      [path, hashIp(await clientIp()), referrerHost, deviceOf(h.get('user-agent') ?? '')],
    );
  } catch {
    // Tracking tidak boleh menggagalkan halaman.
  }
}
