import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/session';
import { expiryStatus, getInventoryDetails } from '@/lib/inventory';
import { PageHeader, Panel } from '../../ui';
import { ItemForm } from '../item-form';
import { BatchForm, MovementForm } from '../stock-forms';
import { EquipmentForm } from '../equipment-form';

export const metadata: Metadata = { title: 'Detail inventaris', robots: { index: false, follow: false } };

export default async function InventoryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;
  if (!/^\d+$/.test(id) || !Number.isSafeInteger(Number(id)) || Number(id) < 1) notFound();
  const detail = await getInventoryDetails(Number(id));
  if (!detail) notFound();
  const { item, batches, movements } = detail;
  const stock = batches.reduce((sum, batch) => sum + batch.quantity, 0);
  const statusLabel = { none: 'Tanpa kedaluwarsa', expired: 'Kedaluwarsa', soon: 'Kedaluwarsa dalam 30 hari', valid: 'Belum kedaluwarsa' };
  return (
    <div className="inventory-surface min-w-0 space-y-6">
      <PageHeader title={item.name} description={`${item.code} · ${item.kind === 'medicine' ? 'Obat' : 'Inventaris'} · ${item.category}`} actions={<Link href={`/admin/inventaris?jenis=${item.kind}`} className="btn-secondary">Kembali ke daftar</Link>} />
      <section aria-label="Ringkasan stok" className="rounded-2xl border border-line bg-white p-5 text-ink">
        <p className="font-display text-xl font-bold">Stok total: {stock.toLocaleString('id-ID')} {item.unit}</p>
        {item.kind === 'medicine' ? <><p className="mt-2 text-sm">Batas minimum: {item.min_stock} {item.unit}{stock <= item.min_stock ? '. Stok mencapai batas minimum.' : ''}</p>
        <p className="mt-2 text-sm text-muted">Stok total mencakup batch kedaluwarsa. Prioritaskan batch yang paling dekat kedaluwarsa dan masih layak dipakai.</p></> : <p className="mt-2 text-sm text-muted">Total stok barang yang tersedia, setelah memperhitungkan barang keluar dan pengembalian.</p>}
      </section>
      {item.kind === 'medicine' && <><Panel title="Stok per batch" description="Tanggal mengikuti WIB. Pada tanggal kedaluwarsa, obat tidak dapat dikeluarkan untuk pemakaian.">
        {!batches.length ? <p role="status" className="text-sm text-muted">Belum ada batch. Catat penerimaan pertama melalui formulir di bawah.</p> :
          <ul className="divide-y divide-line">
            {batches.map((batch) => {
              const status = expiryStatus(batch.expiry_date);
              return <li key={batch.id} className="min-w-0 space-y-2 py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="break-all font-semibold text-ink">Batch {batch.batch_number}</h3>
                  <p className="text-sm font-bold text-ink">{batch.quantity} {item.unit}</p>
                </div>
                <p className={`text-sm font-semibold ${status === 'expired' ? 'text-red-800' : status === 'soon' ? 'text-amber-800' : 'text-ink'}`}>{statusLabel[status]}{batch.expiry_date ? ` (${batch.expiry_date})` : ''}</p>
                <p className="break-words text-sm text-muted">Diterima: {batch.received_date}{batch.supplier ? ` · Pemasok: ${batch.supplier}` : ''}</p>
                {batch.condition_notes && <p className="whitespace-pre-wrap break-words text-sm text-ink">{batch.condition_notes}</p>}
              </li>;
            })}
          </ul>}
      </Panel>
      <Panel title="Catat stok masuk / keluar"><MovementForm item={item} batches={batches} /></Panel>
      <Panel title="Tambah batch"><BatchForm item={item} /></Panel></>}
      {item.kind === 'equipment' && <Panel title="Catat stok masuk / keluar" description="Catat penerimaan, peminjaman ke organisasi lain, atau pengembalian tanpa memilih batch."><EquipmentForm id={item.id} unit={item.unit} /></Panel>}
      <Panel title="Riwayat pergerakan stok" description="Catatan tidak dapat diedit. Koreksi stok dilakukan dengan pergerakan baru disertai alasan.">
        {!movements.length ? <p role="status" className="text-sm text-muted">Belum ada pergerakan stok.</p> : <ol className="divide-y divide-line">
          {movements.map((movement) => <li key={movement.id} className="min-w-0 space-y-1 py-3 first:pt-0 last:pb-0">
            <p className="break-words font-semibold text-ink">{movement.direction === 'in' ? 'Masuk' : 'Keluar'}: {movement.quantity} {item.unit}{item.kind === 'medicine' ? ` · Batch ${movement.batch_number}` : ''}</p>
            <p className="whitespace-pre-wrap break-words text-sm text-ink">{movement.reason}</p>
            <p className="break-words text-sm text-muted">{movement.created_at} WIB · {movement.username}</p>
          </li>)}
        </ol>}
      </Panel>
      <Panel title="Detail barang / obat"><ItemForm item={item} /></Panel>
    </div>
  );
}
