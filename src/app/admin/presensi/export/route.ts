import { requireUser } from '@/lib/session';
import { getMonthlyAttendanceSummary } from '@/lib/attendance';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  await requireUser();
  const month = new URL(request.url).searchParams.get('month') ?? '';
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return new Response('Parameter bulan tidak valid.', { status: 400 });
  const rows = await getMonthlyAttendanceSummary(month);
  const safeCell = (value: string | number) => {
    const text = String(value ?? '');
    const protectedText = /^[\s\u0000-\u001f]*[=+@-]/.test(text) ? `'${text}` : text;
    return `"${protectedText.replace(/"/g, '""')}"`;
  };
  const csv = [
    ['Nama', 'Kelas', 'Jumlah sesi', 'Hadir', 'Izin', 'Alpa', 'Belum check-in'],
    ...rows.map((row) => [row.name, row.class_name, row.sessions, row.present, row.excused, row.absent, row.pending]),
  ].map((values) => values.map(safeCell).join(',')).join('\r\n');

  return new Response(`\uFEFF${csv}`, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="rekap-presensi-${month}.csv"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
