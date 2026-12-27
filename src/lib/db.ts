import mysql, { type ResultSetHeader, type RowDataPacket } from 'mysql2/promise';

const globalForDb = globalThis as unknown as { pmrPool?: mysql.Pool };

function createPool() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL belum diatur');
  // Semua DATETIME disimpan dan dibaca sebagai waktu Asia/Jakarta agar konsisten
  // dengan input `datetime-local` dan tampilan WIB.
  return mysql.createPool({ uri: url, connectionLimit: 5, waitForConnections: true, timezone: '+07:00' });
}

function getPool(): mysql.Pool {
  if (!globalForDb.pmrPool) globalForDb.pmrPool = createPool();
  return globalForDb.pmrPool;
}

export const pool = new Proxy({} as mysql.Pool, {
  get: (_t, prop) => Reflect.get(getPool(), prop, getPool()),
});

export async function query<T = Record<string, any>>(sql: string, params: unknown[] = []): Promise<T[]> {
  const [rows] = await pool.execute<RowDataPacket[]>(sql, params as any[]);
  return rows as unknown as T[];
}

export async function one<T = Record<string, any>>(sql: string, params: unknown[] = []): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows[0] ?? null;
}

export async function exec(sql: string, params: unknown[] = []): Promise<ResultSetHeader> {
  const [res] = await pool.execute<ResultSetHeader>(sql, params as any[]);
  return res;
}
