'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Alert } from '@/components/alert';
import { Badge, EmptyState } from '../ui';
import { closeAttendanceSessionAction, createAttendanceSessionAction, openAttendanceSessionAction, rotateAttendanceTokenAction, updateAttendanceRecordAction } from '../attendance-actions';
import type { AttendanceSession, AttendanceSummary, NearbyCheckin } from '@/lib/attendance';

const input = 'rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink';

function localDate(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

function formatTime(value: string | null): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }).format(new Date(value));
}

export function AttendanceAdminClient({
  sessions,
  selected,
  records,
  nearbyCheckins,
  token,
  qrDataUrl,
  qrExpiresAt,
  month,
  error,
  notice,
  qrOriginAvailable,
}: {
  sessions: Array<AttendanceSession & { session_date: string }>;
  selected: (AttendanceSession & { session_date: string }) | null;
  records: AttendanceSummary[];
  nearbyCheckins: NearbyCheckin[];
  token: string;
  qrDataUrl: string;
  qrExpiresAt: number | null;
  month: string;
  error: string;
  notice: string;
  qrOriginAvailable: boolean;
}) {
  const [date, setDate] = useState(localDate());
  const [lastUpdated, setLastUpdated] = useState('');
  const [qrSecondsRemaining, setQrSecondsRemaining] = useState<number | null>(null);
  const [isRefreshing, startRefresh] = useTransition();
  const router = useRouter();

  useEffect(() => {
    setLastUpdated(new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Asia/Jakarta' }).format(new Date()));
  }, [sessions, records, token]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') router.refresh();
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [router]);

  useEffect(() => {
    if (selected?.status !== 'open' || !qrExpiresAt) {
      setQrSecondsRemaining(null);
      return;
    }
    const updateRemaining = () => {
      const remaining = Math.max(0, Math.ceil((qrExpiresAt - Date.now()) / 1000));
      setQrSecondsRemaining(remaining);
      if (remaining === 0) router.refresh();
    };
    updateRemaining();
    const timer = window.setInterval(updateRemaining, 1000);
    return () => window.clearInterval(timer);
  }, [qrExpiresAt, router, selected?.id, selected?.status]);
  const errorMessage = error === 'invalid_session' ? 'Isi data kegiatan dengan benar.' : error === 'invalid_record' ? 'Data presensi tidak valid.' : error === 'session_state' ? 'Status sesi sudah berubah. Muat ulang halaman untuk melihat kondisi terbaru.' : '';
  const noticeMessage = notice === 'session_created' ? 'Sesi berhasil dibuat.' : notice === 'session_open' ? 'Sesi dibuka dan QR siap diperbarui.' : notice === 'session_closed' ? 'Sesi ditutup; anggota tanpa check-in ditetapkan alpa.' : notice === 'qr_rotated' ? 'QR baru berhasil dibuat.' : notice === 'record_updated' ? 'Status presensi diperbarui.' : '';
  const qrTimeLabel = qrSecondsRemaining === null
    ? 'Waktu QR belum tersedia'
    : qrSecondsRemaining === 0
      ? 'QR kedaluwarsa · memperbarui…'
      : `QR kedaluwarsa dalam ${String(Math.floor(qrSecondsRemaining / 60)).padStart(2, '0')}:${String(qrSecondsRemaining % 60).padStart(2, '0')}`;

  return (
    <div className="space-y-5">
      {errorMessage && <Alert>{errorMessage}</Alert>}
      {noticeMessage && <Alert kind="success">{noticeMessage}</Alert>}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line/70 bg-surface/50 px-3 py-2">
        <p className="text-xs text-muted" aria-live="polite">{isRefreshing ? 'Memperbarui data…' : `Data diperbarui ${lastUpdated || '—'} WIB`}</p>
        <button type="button" onClick={() => startRefresh(() => router.refresh())} disabled={isRefreshing} className="btn-secondary min-h-9 px-3 py-1.5 text-xs disabled:cursor-wait disabled:opacity-60">
          <span aria-hidden="true" className={isRefreshing ? 'animate-spin' : ''}>↻</span>
          {isRefreshing ? 'Memperbarui…' : 'Perbarui data'}
        </button>
      </div>
      <form action={createAttendanceSessionAction} className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-semibold text-muted">Nama kegiatan<input name="title" required minLength={3} maxLength={150} className={`${input} mt-1.5 w-full`} /></label>
        <label className="text-xs font-semibold text-muted">Tanggal kegiatan<input name="session_date" type="date" required value={date} onChange={(event) => setDate(event.target.value)} className={`${input} mt-1.5 w-full`} /></label>
        <label className="text-xs font-semibold text-muted sm:col-span-2">Lokasi<input name="location" maxLength={255} placeholder="Lokasi kegiatan" className={`${input} mt-1.5 w-full`} /></label>
        <button className="btn-primary min-h-10 justify-center px-4 py-2 text-sm sm:col-span-2" type="submit">Buat sesi kegiatan</button>
      </form>

      {sessions.length ? <div className="flex flex-wrap gap-2" aria-label="Pilih sesi kegiatan">
        {sessions.map((session) => <a key={session.id} href={`/admin/presensi?month=${month}&id=${session.id}`} className={`rounded-lg border px-3 py-2 text-left text-xs ${selected?.id === session.id ? 'border-primary bg-primary-soft text-primary-dark' : 'border-line bg-white text-muted'}`}>
          <span className="block font-bold">{new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'Asia/Jakarta' }).format(new Date(`${session.session_date}T12:00:00+07:00`))}</span>
          <span>{session.title} · {session.status === 'open' ? 'Dibuka' : session.status === 'closed' ? 'Ditutup' : 'Terjadwal'}</span>
        </a>)}
      </div> : <EmptyState icon="calendar" title="Belum ada sesi bulan ini" description="Buat sesi kegiatan untuk mulai mencatat presensi." />}

      {selected && <section className="space-y-4 border-t border-line pt-4" aria-label="Detail sesi terpilih">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h3 className="font-display text-sm font-bold text-ink">{selected.title}</h3><p className="mt-1 text-xs text-muted">{selected.session_date} · {selected.location || 'Lokasi belum ditentukan'}</p></div>
          <Badge tone={selected.status === 'open' ? 'success' : selected.status === 'closed' ? 'neutral' : 'warning'} dot>{selected.status === 'open' ? 'Check-in dibuka' : selected.status === 'closed' ? 'Sesi ditutup' : 'Terjadwal'}</Badge>
        </div>
        <div className="flex flex-wrap gap-2">
          {selected.status === 'scheduled' && <form action={openAttendanceSessionAction}><input type="hidden" name="session_id" value={selected.id} /><input type="hidden" name="month" value={month} /><button className="btn-primary min-h-9 px-3 py-1.5 text-xs">Buka sesi</button></form>}
          {selected.status === 'open' && <form action={closeAttendanceSessionAction}><input type="hidden" name="session_id" value={selected.id} /><input type="hidden" name="month" value={month} /><button className="btn-secondary min-h-9 px-3 py-1.5 text-xs">Tutup sesi</button></form>}
          {selected.status === 'open' && <form id="attendance-rotate-form" action={rotateAttendanceTokenAction}><input type="hidden" name="session_id" value={selected.id} /><input type="hidden" name="month" value={month} /><button className="btn-secondary min-h-9 px-3 py-1.5 text-xs">{token ? 'Ganti QR sekarang' : 'Buat QR check-in'}</button></form>}
        </div>
        {selected.status === 'open' && <div className="grid gap-4 rounded-xl border border-primary/15 bg-primary-soft/40 p-4 sm:grid-cols-[180px_1fr] sm:items-center">
          {qrDataUrl ? <img src={qrDataUrl} alt="QR check-in kegiatan" width={180} height={180} className="mx-auto rounded-lg bg-white p-2" /> : <p className="text-xs text-muted">QR belum tersedia. Pastikan host request valid atau atur `APP_URL` ke alamat publik situs.</p>}
          <div className="text-xs leading-5 text-muted"><p className="font-bold text-ink">QR dinamis · valid 30 menit</p><p className="mt-1 font-semibold text-primary-dark" aria-live="polite">{qrTimeLabel}</p><p className="mt-1">QR diperbarui otomatis saat kedaluwarsa selama halaman ini terbuka. Jangan membagikan QR ke luar lokasi kegiatan.</p>{!qrOriginAvailable && <p className="mt-2 font-semibold text-amber-800">Konfigurasi URL situs diperlukan untuk check-in lewat QR.</p>}</div>
        </div>}
        <div className="space-y-3">
          <section aria-labelledby="nearby-checkins-heading" className="space-y-3 rounded-xl border border-amber-300/70 bg-amber-50/60 p-4">
            <div>
              <h4 id="nearby-checkins-heading" className="text-sm font-bold text-amber-950">Check-in berdekatan</h4>
              <p className="mt-1 text-xs leading-5 text-amber-900">Pasangan anggota yang memakai alamat jaringan sama dan check-in dalam rentang kurang dari 60 detik. Ini hanya tanda untuk ditinjau panitia, bukan bukti pelanggaran.</p>
            </div>
            {nearbyCheckins.length ? (
              <ul className="divide-y divide-amber-200">
                {nearbyCheckins.map((pair, index) => (
                  <li key={`${pair.first_name}-${pair.first_checked_in_at}-${pair.second_name}-${index}`} className="grid gap-1 py-2 text-xs text-amber-950 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
                    <span><strong>{pair.first_name}</strong>{pair.first_class_name ? ` · ${pair.first_class_name}` : ''} <span className="block text-amber-800">{formatTime(pair.first_checked_in_at)} WIB</span></span>
                    <span className="font-semibold text-amber-800">Alamat jaringan sama</span>
                    <span><strong>{pair.second_name}</strong>{pair.second_class_name ? ` · ${pair.second_class_name}` : ''} <span className="block text-amber-800">{formatTime(pair.second_checked_in_at)} WIB</span></span>
                  </li>
                ))}
              </ul>
            ) : <p role="status" className="text-xs text-amber-900">Belum ada pasangan check-in berdekatan yang terdeteksi.</p>}
          </section>
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wide text-muted">Daftar peserta · {records.length}</h4>
            {records.length ? records.map((record) => <form key={record.id} action={updateAttendanceRecordAction} className="grid gap-2 rounded-xl border border-line/70 p-3 sm:grid-cols-[1fr_130px_1fr_auto] sm:items-center">
              <input type="hidden" name="session_id" value={selected.id} /><input type="hidden" name="member_id" value={record.id} /><input type="hidden" name="month" value={month} />{token && <input type="hidden" name="token" value={token} />}
              <div><p className="text-sm font-semibold text-ink">{record.name}</p><p className="text-xs text-muted">{record.class_name || '—'} · Check-in {formatTime(record.checked_in_at)}</p></div>
              <select name="status" defaultValue={record.status} className={input}>{selected.status === 'open' && <option value="pending">Belum check-in</option>}<option value="present">Hadir</option><option value="excused">Izin</option><option value="absent">Alpa</option></select>
              <input name="notes" maxLength={500} defaultValue={record.notes} aria-label={`Catatan ${record.name}`} placeholder="Catatan (opsional)" className={input} />
              <button type="submit" className="btn-secondary min-h-9 px-3 py-1.5 text-xs">Simpan</button>
            </form>) : <p className="text-xs text-muted">Buka sesi untuk menyiapkan daftar presensi anggota aktif.</p>}
          </div>
        </div>
      </section>}
    </div>
  );
}
