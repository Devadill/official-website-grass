import type { Metadata } from 'next';
import { requireSuperadmin } from '@/lib/session';
import { listAdminUsers } from '@/lib/data';
import { AdminAccountStatusForm, CreateAdminAccountForm, ResetAdminPasswordForm } from '../management-forms';
import { Icon } from '@/components/icons';
import { Badge, Notice, PageHeader, Panel, TableShell, Td, Th } from '../ui';

export const metadata: Metadata = { title: 'Akun Admin', robots: { index: false, follow: false } };
const dateTime = (value: Date | string | null) =>
  value
    ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(new Date(value))
    : 'Belum pernah';

export default async function AkunPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const currentUser = await requireSuperadmin();
  const [users, sp] = await Promise.all([listAdminUsers(), searchParams]);
  const active = users.filter((user) => user.status === 'active').length;

  return (
    <>
      <PageHeader
        eyebrow="Akses pengelola"
        title="Akun admin"
        description="Buat akun, reset password sementara, dan aktifkan/nonaktifkan akses. Peran hanya ditampilkan sebagai informasi dan tidak dapat diubah di sini; akun tidak dapat dihapus permanen."
        actions={
          <span className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-3.5 py-2 text-xs font-semibold text-muted shadow-sm">
            <Icon name="shield" className="h-4 w-4 text-primary/70" />
            {active} aktif · {users.length} total
          </span>
        }
      />

      <div className="mt-5 space-y-2">
        {sp.updated && <Notice>Status akun berhasil diperbarui.</Notice>}
        {sp.error === 'self' && <Notice kind="warning">Akun yang sedang digunakan tidak dapat dinonaktifkan.</Notice>}
        {sp.error === 'last-superadmin' && <Notice kind="warning">Akun ini adalah superadmin aktif terakhir dan tidak dapat dinonaktifkan.</Notice>}
        {sp.error === 'not-found' && <Notice kind="danger">Akun tidak ditemukan atau statusnya tidak dapat diperbarui.</Notice>}
        {sp.error === 'update-failed' && <Notice kind="danger">Status akun belum berhasil diperbarui. Silakan coba lagi; tidak ada perubahan yang dikonfirmasi.</Notice>}
      </div>

      <section aria-labelledby="admin-users-heading" className="mt-6">
        <div className="mb-3 flex items-center justify-between gap-3 px-1">
          <h2 id="admin-users-heading" className="font-display text-[15px] font-bold text-ink">Pengguna admin</h2>
          <span className="text-xs text-muted">{users.length} akun</span>
        </div>
        <TableShell label="Daftar akun admin; geser untuk melihat semua kolom" minWidth="min-w-[1040px]">
          <caption className="sr-only">Informasi aman akun admin</caption>
          <thead>
            <tr>
              <Th>Username</Th>
              <Th>Peran</Th>
              <Th>Status</Th>
              <Th>Kondisi password</Th>
              <Th>Login terakhir</Th>
              <Th>Dibuat</Th>
              <Th className="text-right">Pengelolaan</Th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => {
              const isSelf = user.username === currentUser.username;
              return (
                <tr key={user.id} className="align-top transition-colors hover:bg-surface/50">
                  <Td>
                    <div className="flex items-center gap-2.5">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary-soft text-[11px] font-extrabold text-primary-dark ring-1 ring-primary/10">
                        {user.username.slice(0, 1).toUpperCase()}
                      </span>
                      <span>
                        <span className="block font-semibold text-ink">{user.username}</span>
                        {isSelf && <span className="text-[10px] font-bold uppercase tracking-wide text-primary">Anda</span>}
                      </span>
                    </div>
                  </Td>
                  <Td>
                    <Badge tone={user.role === 'superadmin' ? 'info' : 'neutral'}>{user.role}</Badge>
                  </Td>
                  <Td>
                    <Badge tone={user.status === 'active' ? 'success' : 'neutral'} dot>
                      {user.status === 'active' ? 'Aktif' : 'Nonaktif'}
                    </Badge>
                  </Td>
                  <Td className="text-xs text-muted">
                    {user.must_change_password ? (
                      <span className="inline-flex items-center gap-1.5 text-amber-800">
                        <Icon name="key" className="h-3.5 w-3.5" />
                        Wajib diganti
                      </span>
                    ) : (
                      'Diperbarui'
                    )}
                  </Td>
                  <Td className="whitespace-nowrap text-xs text-muted">{dateTime(user.last_login)}</Td>
                  <Td className="whitespace-nowrap text-xs text-muted">{dateTime(user.created_at)}</Td>
                  <Td className="min-w-[250px]">
                    <div className="flex flex-col items-end gap-2">
                      {user.role === 'admin' ? (
                        <ResetAdminPasswordForm id={user.id} username={user.username} />
                      ) : (
                        <button
                          type="button"
                          disabled
                          title="Reset password hanya tersedia untuk akun admin biasa"
                          className="min-h-8 cursor-not-allowed rounded-lg border border-line px-3 text-[11px] font-bold text-slate-400 opacity-70"
                        >
                          Reset password
                        </button>
                      )}
                      <AdminAccountStatusForm id={user.id} status={user.status} username={user.username} isSelf={isSelf} />
                    </div>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </TableShell>
      </section>

      <section aria-label="Buat akun admin" className="mt-6 max-w-xl">
        <Panel title="Tambah pengelola" description="Akun baru mendapat peran admin dan password sementara.">
          <CreateAdminAccountForm />
        </Panel>
      </section>
    </>
  );
}
