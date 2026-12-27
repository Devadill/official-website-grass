import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { BACKUP_DIR, isBackupFilename } from '@/lib/backup';
import { requireSuperadmin } from '@/lib/session';
import { hitRateLimit } from '@/lib/rate-limit';
import { audit } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function GET(_req: Request, { params }: { params: Promise<{ filename: string }> }) {
  const user = await requireSuperadmin();
  const { filename } = await params;
  if (!isBackupFilename(filename)) return new NextResponse('Not found', { status: 404 });
  if (!await hitRateLimit(`backup-download:${user.id}`, 10, 60 * 60)) {
    return new NextResponse('Terlalu banyak permintaan unduh backup. Coba lagi nanti.', { status: 429 });
  }

  let data: Buffer;
  try {
    data = await readFile(path.join(BACKUP_DIR, filename));
  } catch {
    return new NextResponse('Not found', { status: 404 });
  }
  await audit(user.id, 'backup_download', 'backup', filename);
  return new NextResponse(new Uint8Array(data), {
    headers: {
      'Content-Type': 'application/sql; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
