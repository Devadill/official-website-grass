import { exec } from './db';
import { clientIp, hashIp } from './request';

export async function audit(userId: number | null, action: string, entity = '', entityId = '', details = ''): Promise<void> {
  const ipHash = hashIp(await clientIp());
  await exec(
    'INSERT INTO audit_logs (user_id, action, entity, entity_id, details, ip_hash) VALUES (?, ?, ?, ?, ?, ?)',
    // `details` adalah VARCHAR(1000); tanpa pemotongan, MySQL strict mode menolak
    // insert dan menggagalkan aksi utama yang sedang diaudit.
    [userId, action.slice(0, 50), entity.slice(0, 50), entityId.slice(0, 50), details.slice(0, 1000), ipHash],
  );
}
