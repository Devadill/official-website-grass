import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import QRCode from 'qrcode';
import { getMonthlyAttendanceSummary, getAttendanceRecords, getNearbyCheckins, getPublicCheckinSession, listAttendanceSessions, rotateAttendanceToken } from '@/lib/attendance';
import { requireUser } from '@/lib/session';
import { appOrigin } from '@/lib/urls';
import { EmptyState, PageHeader, Panel, TableShell, Td, Th } from '../ui';
import { AttendanceAdminClient } from './presensi-client';

export const metadata: Metadata = { title: 'Presensi Kegiatan', robots: { index: false, follow: false } };

const monthValue = (value: string | undefined) => {
  if (value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value)) return value;
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit' }).format(new Date());
};

export default async function PresensiPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const params = await searchParams;
  const month = monthValue(params.month);
  const sessions = await listAttendanceSessions(month);
  const selectedId = Number(params.id);
  const selected = sessions.find((session) => session.id === selectedId) ?? sessions[0] ?? null;
  const records = selected ? await getAttendanceRecords(selected.id) : [];
  const nearbyCheckins = selected ? await getNearbyCheckins(selected.id) : [];
  const summary = await getMonthlyAttendanceSummary(month);
  const requestedToken = params.token ?? '';
  let activeToken = selected?.status === 'open' && requestedToken
    ? await getPublicCheckinSession(selected.id, requestedToken)
    : null;
  let token = requestedToken;
  if (selected?.status === 'open' && !activeToken) {
    token = await rotateAttendanceToken(selected.id);
    activeToken = await getPublicCheckinSession(selected.id, token);
  }
  const qrExpiresAt = activeToken?.qr_expires_at_ms ?? null;
  const requestHeaders = await headers();
  const forwardedProto = requestHeaders.get('x-forwarded-proto')?.split(',')[0].trim() ?? null;
  const origin = appOrigin(process.env.APP_URL, requestHeaders.get('host'), forwardedProto, process.env.NODE_ENV === 'production')
    || appOrigin(process.env.NEXT_PUBLIC_SITE_URL, null, null, process.env.NODE_ENV === 'production');
  if (selected?.status === 'open' && token && token !== requestedToken) {
    redirect(`/admin/presensi?month=${encodeURIComponent(month)}&id=${selected.id}&token=${encodeURIComponent(token)}`);
  }
  const checkinUrl = selected && token && origin ? `${origin}/presensi/check-in/${selected.id}?token=${encodeURIComponent(token)}` : '';
  const qrDataUrl = checkinUrl ? await QRCode.toDataURL(checkinUrl, { width: 280, margin: 2, errorCorrectionLevel: 'M' }) : '';
  const monthLabel = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date(`${month}-01T00:00:00+07:00`));

  return (
    <>
      <PageHeader title="Presensi Kegiatan" description="QR check-in mandiri berlaku 30 menit. QR yang dibagikan atau pemilihan nama anggota lain tetap dapat disalahgunakan; sistem ini tidak membuktikan lokasi maupun identitas peserta." />
      <div className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(300px,0.7fr)]">
        <Panel title="Sesi Kegiatan" description="Buat sesi khusus, lalu buka check-in saat kegiatan berlangsung.">
          <AttendanceAdminClient
            sessions={sessions}
            selected={selected}
            records={records}
            nearbyCheckins={nearbyCheckins}
            token={token}
            qrDataUrl={qrDataUrl}
            qrExpiresAt={qrExpiresAt}
            month={month}
            error={params.error ?? ''}
            notice={params.notice ?? ''}
            qrOriginAvailable={Boolean(origin)}
          />
        </Panel>
        <Panel title={`Rekap ${monthLabel}`} description="Rekap ini hanya tersedia setelah admin masuk.">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <form method="get" className="flex items-center gap-2">
              <label htmlFor="attendance-month" className="text-xs font-semibold text-muted">Bulan</label>
              <input id="attendance-month" type="month" name="month" defaultValue={month} className="rounded-lg border border-line px-2.5 py-2 text-sm" />
              <button type="submit" className="btn-secondary min-h-9 px-3 py-1.5 text-xs">Tampilkan</button>
            </form>
            <a href={`/admin/presensi/export?month=${month}`} className="btn-primary min-h-9 px-3 py-1.5 text-xs">Unduh CSV</a>
          </div>
          {summary.length ? (
            <TableShell label="Rekap presensi bulanan" minWidth="min-w-[590px]">
              <thead><tr><Th>Nama</Th><Th>Kelas</Th><Th>Sesi</Th><Th>Hadir</Th><Th>Izin</Th><Th>Alpa</Th><Th>Belum</Th></tr></thead>
              <tbody>{summary.map((row) => <tr key={row.member_id}><Td className="font-semibold">{row.name}</Td><Td>{row.class_name || '—'}</Td><Td>{Number(row.sessions)}</Td><Td>{Number(row.present)}</Td><Td>{Number(row.excused)}</Td><Td>{Number(row.absent)}</Td><Td>{Number(row.pending)}</Td></tr>)}</tbody>
            </TableShell>
          ) : <EmptyState icon="calendar" title="Belum ada data bulan ini" description="Rekap akan terisi setelah sesi latihan dibuat dan presensi dicatat." />}
        </Panel>
      </div>
    </>
  );
}
