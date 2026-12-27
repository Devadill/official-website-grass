import type { Metadata } from 'next';
import { requireUser } from '@/lib/session';
import { listInventoryItems } from '@/lib/inventory';
import { PageHeader, Panel } from '../ui';
import { InventoryList } from './inventory-list';
import { ItemForm } from './item-form';

export const metadata: Metadata = { title: 'Inventaris & Obat', robots: { index: false, follow: false } };

export default async function InventoryPage({ searchParams }: { searchParams: Promise<{ jenis?: string }> }) {
  await requireUser();
  const { jenis } = await searchParams;
  const kind = jenis === 'medicine' ? 'medicine' : 'equipment';
  const items = (await listInventoryItems()).filter((item) => item.kind === kind);
  return (
    <div className="inventory-surface min-w-0 space-y-6">
      <PageHeader title={kind === 'medicine' ? 'Stok Obat' : 'Barang Inventaris'} description={kind === 'medicine' ? 'Kelola data obat, tanggal kedaluwarsa per batch, dan pergerakan stok.' : 'Kelola peralatan, perlengkapan, lokasi penyimpanan, dan pergerakan stok.'} />
      <InventoryList key={kind} items={items} kind={kind} />
      <Panel id="tambah-barang" title={`Tambah ${kind === 'medicine' ? 'obat' : 'barang inventaris'}`} description={kind === 'medicine' ? 'Jumlah stok dicatat melalui batch setelah data obat disimpan.' : 'Simpan data barang, lalu buka detail untuk mencatat total stok masuk, peminjaman, dan pengembalian.'}>
        <ItemForm key={kind} defaultKind={kind} />
      </Panel>
    </div>
  );
}
