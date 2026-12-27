import type { Metadata } from 'next';
import { getPublicCheckinSession, listActiveAttendanceMembers } from '@/lib/attendance';
import { checkInAction } from './actions';

export const metadata: Metadata = { title: 'Check-in Presensi', robots: { index: false, follow: false } };

export default async function MemberCheckinPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const sessionId = Number(id);
  const token = query.token ?? '';
  if (!Number.isSafeInteger(sessionId) || sessionId < 1 || !/^[A-Za-z0-9_-]{40,50}$/.test(token)) return <CheckinState title="QR tidak valid" description="Pindai QR terbaru yang ditampilkan admin di lokasi kegiatan." />;

  const session = await getPublicCheckinSession(sessionId, token);
  if (!session) return <CheckinState title="Sesi check-in tidak aktif" description="QR mungkin sudah kedaluwarsa atau sesi telah ditutup. Minta admin menampilkan QR terbaru." />;
  const members = await listActiveAttendanceMembers(sessionId);
  if (!members.length) return <CheckinState title="Daftar anggota kosong" description="Belum ada anggota aktif yang dapat melakukan check-in." />;

  return (
    <main className="mx-auto min-h-screen max-w-xl px-4 py-10 sm:px-6">
      <section className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary">Presensi kegiatan</p>
        <h1 className="mt-2 font-display text-2xl font-extrabold text-ink">{session.title}</h1>
        <p className="mt-2 text-sm text-muted">Pilih nama Anda hanya jika benar-benar hadir di lokasi kegiatan. Check-in mandiri ini tidak memverifikasi identitas atau lokasi.</p>
        <p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-900">QR berlaku 30 menit. Jangan check-in untuk anggota lain; aktivitas check-in tercatat pada waktu server.</p>
        <form action={checkInAction} className="mt-6 space-y-4">
          <input type="hidden" name="session_id" value={sessionId} />
          <input type="hidden" name="token" value={token} />
          <div>
            <label htmlFor="attendance-member" className="text-xs font-bold uppercase tracking-wide text-muted">Nama anggota</label>
            <select id="attendance-member" name="member_id" required defaultValue="" className="mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-3 text-sm text-ink">
              <option value="" disabled>Pilih nama Anda</option>
              {members.map((member) => <option key={member.id} value={member.id}>{member.name}{member.class_name ? ` · ${member.class_name}` : ''}</option>)}
            </select>
          </div>
          <button type="submit" className="btn-primary min-h-11 w-full justify-center px-4 py-2.5 text-sm">Konfirmasi hadir</button>
        </form>
      </section>
    </main>
  );
}

function CheckinState({ title, description }: { title: string; description: string }) {
  return <main className="mx-auto grid min-h-screen max-w-xl place-items-center px-4 py-10"><section className="w-full rounded-2xl border border-line bg-white p-6 text-center shadow-sm"><h1 className="font-display text-xl font-extrabold text-ink">{title}</h1><p className="mt-2 text-sm leading-6 text-muted">{description}</p></section></main>;
}
