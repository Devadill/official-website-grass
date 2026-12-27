import type { PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { one, pool, query } from './db';
import { expiryStatus, jakartaDateTime, MAX_INVENTORY_QUANTITY } from './inventory-validation';
import type { EquipmentMovementInput, InventoryBatchInput, InventoryItemInput, InventoryMovementInput } from './inventory-validation';

export { expiryStatus } from './inventory-validation';

export type InventoryItem = {
  id: number; code: string; name: string; kind: 'equipment' | 'medicine'; category: string;
  unit: string; min_stock: number; location: string; description: string;
  medicine_type: string; usage_notes: string; storage_notes: string;
};
export type InventoryBatch = {
  id: number; item_id: number; batch_number: string; expiry_date: string | null;
  received_date: string; supplier: string; quantity: number; condition_notes: string;
};
export type InventoryMovement = {
  id: number; batch_id: number; direction: 'in' | 'out'; quantity: number;
  reason: string; created_at: string; username: string; batch_number: string;
};
type Actor = { userId: number; ipHash: string };
type WriteResult = { id: number; error?: never } | { error: string; id?: never };
const itemColumns = 'id, code, name, kind, category, unit, min_stock, location, description, medicine_type, usage_notes, storage_notes';

export async function listInventoryItems(): Promise<(InventoryItem & { stock: number })[]> {
  const rows = await query<InventoryItem & { stock: number | string }>(
    `SELECT ${itemColumns.split(', ').map((column) => `i.${column}`).join(', ')},
      COALESCE(s.stock, 0) AS stock FROM inventory_items i
      LEFT JOIN (SELECT item_id, SUM(quantity) AS stock FROM inventory_batches GROUP BY item_id) s ON s.item_id = i.id
      WHERE i.archived = 0
      ORDER BY i.name, i.id`,
  );
  return rows.map((row) => ({ ...row, stock: Number(row.stock) }));
}

export async function getInventoryDetails(id: number): Promise<{ item: InventoryItem; batches: InventoryBatch[]; movements: InventoryMovement[] } | null> {
  if (!Number.isSafeInteger(id) || id < 1 || id > MAX_INVENTORY_QUANTITY) return null;
  const item = await one<InventoryItem>(`SELECT ${itemColumns} FROM inventory_items WHERE id = ? AND archived = 0`, [id]);
  if (!item) return null;
  const batches = await query<InventoryBatch>(
    `SELECT id, item_id, batch_number, DATE_FORMAT(expiry_date, '%Y-%m-%d') AS expiry_date,
      DATE_FORMAT(received_date, '%Y-%m-%d') AS received_date, supplier, quantity, condition_notes
      FROM inventory_batches WHERE item_id = ? ORDER BY expiry_date IS NULL, expiry_date, id`, [id],
  );
  const movements = await query<InventoryMovement>(
    `SELECT m.id, m.batch_id, m.direction, m.quantity, m.reason,
      DATE_FORMAT(m.created_at, '%Y-%m-%d %H:%i:%s') AS created_at,
      COALESCE(u.username, '') AS username, b.batch_number
      FROM inventory_movements m JOIN inventory_batches b ON b.id = m.batch_id
      LEFT JOIN users u ON u.id = m.user_id WHERE b.item_id = ? ORDER BY m.created_at DESC, m.id DESC`, [id],
  );
  return { item, batches, movements };
}

class InventoryError extends Error {}

async function transaction(work: (connection: PoolConnection) => Promise<number>, duplicateMessage?: string): Promise<WriteResult> {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const id = await work(connection);
    await connection.commit();
    return { id };
  } catch (error) {
    await connection.rollback();
    if (error instanceof InventoryError) return { error: error.message };
    if (duplicateMessage && typeof error === 'object' && error !== null && 'code' in error && error.code === 'ER_DUP_ENTRY') {
      return { error: duplicateMessage };
    }
    throw error;
  } finally {
    connection.release();
  }
}

async function transactionAudit(connection: PoolConnection, actor: Actor, action: string, entity: string, id: number, details = ''): Promise<void> {
  await connection.execute(
    'INSERT INTO audit_logs (user_id, action, entity, entity_id, details, ip_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [actor.userId, action, entity, String(id), details, actor.ipHash, jakartaDateTime()],
  );
}

export async function saveInventoryItem(input: InventoryItemInput, actor: Actor): Promise<WriteResult> {
  return transaction(async (connection) => {
    const values = [input.code, input.name, input.kind, input.category, input.unit, input.min_stock,
      input.location, input.description, input.medicine_type, input.usage_notes, input.storage_notes];
    let id = input.id;
    if (id !== undefined) {
      const [rows] = await connection.execute<RowDataPacket[]>('SELECT kind FROM inventory_items WHERE id = ? AND archived = 0 FOR UPDATE', [id]);
      if (!rows[0]) throw new InventoryError('Barang tidak ditemukan.');
      if (rows[0].kind !== input.kind) throw new InventoryError('Jenis barang yang sudah tersimpan tidak dapat diubah.');
      await connection.execute(
        'UPDATE inventory_items SET code = ?, name = ?, kind = ?, category = ?, unit = ?, min_stock = ?, location = ?, description = ?, medicine_type = ?, usage_notes = ?, storage_notes = ? WHERE id = ?',
        [...values, id],
      );
    } else {
      const [result] = await connection.execute<ResultSetHeader>(
        'INSERT INTO inventory_items (code, name, kind, category, unit, min_stock, location, description, medicine_type, usage_notes, storage_notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', values,
      );
      id = result.insertId;
      if (input.kind === 'equipment' && input.initial_stock !== undefined && input.initial_stock > 0) {
        const [batch] = await connection.execute<ResultSetHeader>(
          'INSERT INTO inventory_batches (item_id, batch_number, expiry_date, received_date, supplier, quantity, condition_notes) VALUES (?, ?, NULL, ?, ?, ?, ?)',
          [id, 'TOTAL', jakartaDateTime().slice(0, 10), '', input.initial_stock, 'Stok inventaris'],
        );
        await connection.execute('INSERT INTO inventory_movements (batch_id, direction, quantity, reason, purpose, user_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [batch.insertId, 'in', input.initial_stock, 'Stok awal barang', 'use', actor.userId, jakartaDateTime()]);
      }
    }
    await transactionAudit(connection, actor, input.id === undefined ? 'inventory_item_create' : 'inventory_item_update', 'inventory_item', id);
    return id;
  }, 'Kode barang sudah digunakan.');
}

export async function createInventoryBatch(input: InventoryBatchInput, actor: Actor): Promise<WriteResult> {
  return transaction(async (connection) => {
    const [rows] = await connection.execute<RowDataPacket[]>('SELECT kind FROM inventory_items WHERE id = ? AND archived = 0 FOR UPDATE', [input.item_id]);
    if (!rows[0]) throw new InventoryError('Barang tidak ditemukan.');
    if (rows[0].kind === 'medicine' && input.expiry_date === null) throw new InventoryError('Tanggal kedaluwarsa wajib diisi untuk obat.');
    const [result] = await connection.execute<ResultSetHeader>(
      'INSERT INTO inventory_batches (item_id, batch_number, expiry_date, received_date, supplier, quantity, condition_notes) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [input.item_id, input.batch_number, input.expiry_date, input.received_date, input.supplier, input.initial_quantity, input.condition_notes],
    );
    if (input.initial_quantity > 0) {
      await connection.execute(
        'INSERT INTO inventory_movements (batch_id, direction, quantity, reason, purpose, user_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [result.insertId, 'in', input.initial_quantity, 'Stok awal batch', 'use', actor.userId, jakartaDateTime()],
      );
    }
    await transactionAudit(connection, actor, 'inventory_batch_create', 'inventory_batch', result.insertId);
    return result.insertId;
  }, 'Nomor batch sudah digunakan untuk barang ini.');
}

export async function moveInventoryStock(input: InventoryMovementInput, actor: Actor): Promise<WriteResult> {
  return transaction(async (connection) => {
    const [rows] = await connection.execute<RowDataPacket[]>(
      `SELECT b.quantity, DATE_FORMAT(b.expiry_date, '%Y-%m-%d') AS expiry_date, i.kind
       FROM inventory_batches b JOIN inventory_items i ON i.id = b.item_id WHERE b.id = ? AND i.archived = 0 FOR UPDATE`, [input.batch_id],
    );
    const batch = rows[0];
    if (!batch) throw new InventoryError('Batch tidak ditemukan.');
    if (input.direction === 'out' && batch.kind === 'medicine' && input.purpose === 'use' &&
      (batch.expiry_date === null || expiryStatus(batch.expiry_date) === 'expired')) {
      throw new InventoryError('Obat kedaluwarsa tidak dapat digunakan. Gunakan tujuan pembuangan untuk mengeluarkannya.');
    }
    const quantity = Number(batch.quantity) + (input.direction === 'in' ? input.quantity : -input.quantity);
    if (quantity < 0) throw new InventoryError('Stok batch tidak mencukupi.');
    if (quantity > MAX_INVENTORY_QUANTITY) throw new InventoryError('Stok batch melebihi batas 1.000.000.000.');
    await connection.execute('UPDATE inventory_batches SET quantity = ? WHERE id = ?', [quantity, input.batch_id]);
    const [result] = await connection.execute<ResultSetHeader>(
      'INSERT INTO inventory_movements (batch_id, direction, quantity, reason, purpose, user_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [input.batch_id, input.direction, input.quantity, input.reason, input.purpose, actor.userId, jakartaDateTime()],
    );
    await transactionAudit(connection, actor, 'inventory_stock_move', 'inventory_batch', input.batch_id,
      `${input.direction}:${input.quantity}; purpose:${input.purpose}; movement:${result.insertId}`);
    return result.insertId;
  });
}

export async function archiveInventoryItem(id: number, actor: Actor): Promise<WriteResult> {
      return transaction(async (connection) => {
        const [rows] = await connection.execute<RowDataPacket[]>('SELECT id FROM inventory_items WHERE id = ? AND archived = 0 FOR UPDATE', [id]);
        if (!rows[0]) throw new InventoryError('Barang tidak ditemukan atau sudah diarsipkan.');
        await connection.execute('UPDATE inventory_items SET archived = 1 WHERE id = ?', [id]);
        await transactionAudit(connection, actor, 'inventory_item_archive', 'inventory_item', id);
        return id;
      });
    }

export async function moveEquipmentStock(input: EquipmentMovementInput, actor: Actor): Promise<WriteResult> {
      return transaction(async (connection) => {
        const [items] = await connection.execute<RowDataPacket[]>('SELECT kind FROM inventory_items WHERE id = ? AND archived = 0 FOR UPDATE', [input.item_id]);
        if (!items[0] || items[0].kind !== 'equipment') throw new InventoryError('Barang inventaris tidak ditemukan.');
        const [batches] = await connection.execute<RowDataPacket[]>('SELECT id, quantity FROM inventory_batches WHERE item_id = ? ORDER BY id FOR UPDATE', [input.item_id]);
        const targets = batches.map((batch) => ({ id: Number(batch.id), quantity: Number(batch.quantity) }));
        const total = targets.reduce((sum, batch) => sum + batch.quantity, 0);
        if (input.direction === 'out' && input.quantity > total) throw new InventoryError('Total stok tidak mencukupi.');
        if (input.direction === 'in' && total + input.quantity > MAX_INVENTORY_QUANTITY) throw new InventoryError('Total stok melebihi batas 1.000.000.000.');
        if (!batches.length) {
          const [result] = await connection.execute<ResultSetHeader>(
            'INSERT INTO inventory_batches (item_id, batch_number, expiry_date, received_date, supplier, quantity, condition_notes) VALUES (?, ?, NULL, ?, ?, 0, ?)',
            [input.item_id, 'TOTAL', jakartaDateTime().slice(0, 10), '', 'Stok inventaris'],
          );
          targets.push({ id: result.insertId, quantity: 0 });
        }
        const reason = input.organization ? `${input.reason}\nOrganisasi: ${input.organization}` : input.reason;
        let remaining = input.quantity;
        for (const batch of targets) {
          const amount = input.direction === 'in' ? remaining : Math.min(Number(batch.quantity), remaining);
          if (amount === 0) continue;
          await connection.execute('UPDATE inventory_batches SET quantity = ? WHERE id = ?', [Number(batch.quantity) + (input.direction === 'in' ? amount : -amount), batch.id]);
          await connection.execute('INSERT INTO inventory_movements (batch_id, direction, quantity, reason, purpose, user_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [batch.id, input.direction, amount, reason, 'use', actor.userId, jakartaDateTime()]);
          remaining -= amount;
          if (remaining === 0) break;
        }
        await transactionAudit(connection, actor, 'inventory_equipment_move', 'inventory_item', input.item_id, `${input.direction}:${input.quantity}`);
        return input.item_id;
      });
    }
