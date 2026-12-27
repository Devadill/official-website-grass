import { createHash, randomBytes } from 'node:crypto';
import { exec, one, query } from './db';

export type AttendanceSession = {
  id: number;
  title: string;
  session_date: string;
  location: string;
  status: 'scheduled' | 'open' | 'closed';
  opened_at: string | null;
  closed_at: string | null;
};

export type AttendanceSummary = {
  id: number;
  name: string;
  class_name: string;
  status: 'present' | 'excused' | 'absent' | 'pending';
  checked_in_at: string | null;
  notes: string;
};

export type NearbyCheckin = {
  first_name: string;
  first_class_name: string;
  first_checked_in_at: string;
  second_name: string;
  second_class_name: string;
  second_checked_in_at: string;
};

export const attendanceTokenHash = (token: string) => createHash('sha256').update(token).digest('hex');

export async function listAttendanceSessions(month: string): Promise<AttendanceSession[]> {
  return query<AttendanceSession>(
    `SELECT id, title, DATE_FORMAT(session_date, '%Y-%m-%d') AS session_date, location, status, opened_at, closed_at
       FROM attendance_sessions
      WHERE DATE_FORMAT(session_date, '%Y-%m') = ?
      ORDER BY session_date DESC, id DESC`,
    [month],
  );
}

export async function getAttendanceRecords(sessionId: number): Promise<AttendanceSummary[]> {
  return query<AttendanceSummary>(
    `SELECT m.id, m.name, m.class_name, ar.status, ar.checked_in_at, ar.notes
       FROM attendance_records ar
       JOIN members m ON m.id = ar.member_id
      WHERE ar.session_id = ?
      ORDER BY m.name ASC`,
    [sessionId],
  );
}

export async function getNearbyCheckins(sessionId: number): Promise<NearbyCheckin[]> {
  return query<NearbyCheckin>(
    `SELECT m1.name AS first_name, m1.class_name AS first_class_name,
            ar1.checked_in_at AS first_checked_in_at,
            m2.name AS second_name, m2.class_name AS second_class_name,
            ar2.checked_in_at AS second_checked_in_at
       FROM attendance_records ar1
       JOIN attendance_records ar2
         ON ar1.session_id = ar2.session_id
        AND ar1.id < ar2.id
        AND ar1.ip_hash = ar2.ip_hash
        AND ABS(TIMESTAMPDIFF(SECOND, ar1.checked_in_at, ar2.checked_in_at)) < 60
       JOIN members m1 ON m1.id = ar1.member_id
       JOIN members m2 ON m2.id = ar2.member_id
      WHERE ar1.session_id = ?
        AND ar1.status = 'present' AND ar2.status = 'present'
        AND ar1.ip_hash IS NOT NULL
      ORDER BY ar1.checked_in_at ASC, ar2.checked_in_at ASC`,
    [sessionId],
  );
}

export async function createAttendanceSession(input: {
  title: string;
  sessionDate: string;
  location: string;
  userId: number;
}): Promise<number> {
  const result = await exec(
    `INSERT INTO attendance_sessions (title, session_date, location, created_by)
     VALUES (?, ?, ?, ?)`,
    [input.title, input.sessionDate, input.location, input.userId],
  );
  return result.insertId;
}

export async function openAttendanceSession(sessionId: number): Promise<void> {
  const session = await one<AttendanceSession>("SELECT id, title, DATE_FORMAT(session_date, '%Y-%m-%d') AS session_date, location, status, opened_at, closed_at FROM attendance_sessions WHERE id = ?", [sessionId]);
  if (!session) throw new Error('Sesi presensi tidak ditemukan.');
  if (session.status === 'closed') throw new Error('Sesi yang sudah ditutup tidak dapat dibuka kembali.');

  await exec(
    `INSERT IGNORE INTO attendance_records (session_id, member_id, status)
     SELECT ?, id, 'pending' FROM members WHERE status = 'active'`,
    [sessionId],
  );
  await exec(
    `UPDATE attendance_sessions
        SET status = 'open', opened_at = COALESCE(opened_at, NOW()), closed_at = NULL
      WHERE id = ?`,
    [sessionId],
  );
}

export async function closeAttendanceSession(sessionId: number): Promise<void> {
  const result = await exec(
    `UPDATE attendance_sessions
        SET status = 'closed', closed_at = NOW(), qr_token_hash = NULL, qr_expires_at = NULL
      WHERE id = ? AND status = 'open'`,
    [sessionId],
  );
  if (!result.affectedRows) throw new Error('Sesi tidak ditemukan atau sudah ditutup.');
  await exec("UPDATE attendance_records SET status = 'absent' WHERE session_id = ? AND status = 'pending'", [sessionId]);
}

export async function rotateAttendanceToken(sessionId: number): Promise<string> {
  const token = randomBytes(32).toString('base64url');
  const result = await exec(
    `UPDATE attendance_sessions
        SET qr_token_hash = ?, qr_expires_at = DATE_ADD(NOW(), INTERVAL 30 MINUTE)
      WHERE id = ? AND status = 'open'`,
    [attendanceTokenHash(token), sessionId],
  );
  if (!result.affectedRows) throw new Error('Sesi tidak sedang dibuka.');
  return token;
}

export async function setAttendanceStatus(input: {
  sessionId: number;
  memberId: number;
  status: 'present' | 'excused' | 'absent' | 'pending';
  notes: string;
  userId: number;
}): Promise<void> {
  const record = await one<{ id: number; session_status: string }>(
    `SELECT ar.id, s.status AS session_status FROM attendance_records ar
       JOIN attendance_sessions s ON s.id = ar.session_id
      WHERE ar.session_id = ? AND ar.member_id = ?`,
    [input.sessionId, input.memberId],
  );
  if (!record) throw new Error('Catatan presensi anggota tidak ditemukan.');
  if (input.status === 'pending' && record.session_status !== 'open') throw new Error('Status belum check-in hanya dapat digunakan saat sesi dibuka.');
  const checkedInAt = input.status === 'present' ? 'COALESCE(checked_in_at, NOW())' : 'NULL';
  await exec(
    `UPDATE attendance_records
        SET ip_hash = IF(? = 'present' AND status = 'present', ip_hash, NULL),
            status = ?, notes = ?, updated_by = ?, checked_in_at = ${checkedInAt}
      WHERE session_id = ? AND member_id = ?`,
    [input.status, input.status, input.notes, input.userId, input.sessionId, input.memberId],
  );
}

export async function getMonthlyAttendanceSummary(month: string) {
  return query<{
    member_id: number;
    name: string;
    class_name: string;
    sessions: number;
    present: number;
    excused: number;
    absent: number;
    pending: number;
  }>(
    `SELECT m.id AS member_id, m.name, m.class_name,
            COUNT(ar.id) AS sessions,
            SUM(ar.status = 'present') AS present,
            SUM(ar.status = 'excused') AS excused,
            SUM(ar.status = 'absent') AS absent,
            SUM(ar.status = 'pending') AS pending
       FROM attendance_records ar
       JOIN attendance_sessions s ON s.id = ar.session_id
       JOIN members m ON m.id = ar.member_id
      WHERE DATE_FORMAT(s.session_date, '%Y-%m') = ?
      GROUP BY m.id, m.name, m.class_name
      ORDER BY m.name ASC`,
    [month],
  );
}

export async function getPublicCheckinSession(sessionId: number, token: string): Promise<(AttendanceSession & { qr_expires_at_ms: number }) | null> {
  return one<AttendanceSession & { qr_expires_at_ms: number }>(
    `SELECT id, title, session_date, location, status, opened_at, closed_at,
            CAST(UNIX_TIMESTAMP(qr_expires_at) * 1000 AS UNSIGNED) AS qr_expires_at_ms
       FROM attendance_sessions
      WHERE id = ? AND status = 'open' AND qr_token_hash = ? AND qr_expires_at > NOW()`,
    [sessionId, attendanceTokenHash(token)],
  );
}

export async function listActiveAttendanceMembers(sessionId: number) {
  return query<{ id: number; name: string; class_name: string }>(
    `SELECT m.id, m.name, m.class_name
       FROM members m
       JOIN attendance_records ar ON ar.member_id = m.id AND ar.session_id = ?
      WHERE m.status = 'active'
      ORDER BY m.name ASC`,
    [sessionId],
  );
}

export async function recordMemberCheckin(input: { sessionId: number; memberId: number; token: string; ipHash: string | null }): Promise<boolean> {
  const result = await exec(
    `UPDATE attendance_records ar
       JOIN members m ON m.id = ar.member_id AND m.status = 'active'
       JOIN attendance_sessions s ON s.id = ar.session_id
        SET ar.status = 'present', ar.checked_in_at = NOW(), ar.ip_hash = ?, ar.updated_by = NULL
      WHERE ar.session_id = ? AND ar.member_id = ? AND ar.status = 'pending'
        AND s.status = 'open' AND s.qr_token_hash = ? AND s.qr_expires_at > NOW()`,
    [input.ipHash, input.sessionId, input.memberId, attendanceTokenHash(input.token)],
  );
  return result.affectedRows > 0;
}
