'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { InventoryItem } from '@/lib/inventory';
import { ArchiveForm } from './archive-form';

export function InventoryList({ items, kind }: { items: (InventoryItem & { stock: number })[]; kind: 'equipment' | 'medicine' }) {
  const [search, setSearch] = useState('');
  const [lowOnly, setLowOnly] = useState(false);
  const filtered = items.filter((item) =>
    (kind !== 'medicine' || !lowOnly || item.stock <= item.min_stock) &&
    `${item.code} ${item.name} ${item.category} ${item.location} ${item.medicine_type}`.toLocaleLowerCase('id-ID').includes(search.toLocaleLowerCase('id-ID')),
  );
  return (
    <section aria-labelledby="inventory-list-heading" className="min-w-0 space-y-4">
      <nav aria-label="Daftar barang" className="flex flex-wrap gap-2 border-b border-line">
        <Link href="/admin/inventaris?jenis=equipment" aria-current={kind === 'equipment' ? 'page' : undefined} className={`inline-flex min-h-11 items-center border-b-2 px-4 text-sm font-semibold ${kind === 'equipment' ? 'border-primary text-primary-dark' : 'border-transparent text-muted hover:text-ink'}`}>Barang inventaris</Link>
        <Link href="/admin/inventaris?jenis=medicine" aria-current={kind === 'medicine' ? 'page' : undefined} className={`inline-flex min-h-11 items-center border-b-2 px-4 text-sm font-semibold ${kind === 'medicine' ? 'border-primary text-primary-dark' : 'border-transparent text-muted hover:text-ink'}`}>Obat</Link>
      </nav>
      <h2 id="inventory-list-heading" className="font-display text-lg font-bold text-ink">Daftar {kind === 'medicine' ? 'obat' : 'barang inventaris'}</h2>
      <div className="flex flex-wrap items-end gap-4 rounded-2xl border border-line bg-white p-4">
        <div className="min-w-0 flex-1 basis-56">
          <label htmlFor="inventory-search" className="block text-sm font-semibold text-ink">Cari barang atau obat</label>
          <input id="inventory-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border px-3" />
        </div>
        {kind === 'medicine' && <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-ink">
          <input type="checkbox" checked={lowOnly} onChange={(event) => setLowOnly(event.target.checked)} /> Stok minimum
        </label>}
        <a href="#tambah-barang" className="btn-primary">Tambah {kind === 'medicine' ? 'obat' : 'barang'}</a>
      </div>
      <p aria-live="polite" className="text-sm text-muted">{filtered.length} dari {items.length} {kind === 'medicine' ? 'obat. Stok termasuk batch kedaluwarsa, periksa detail sebelum penggunaan.' : 'barang inventaris. Total stok menunjukkan barang yang tersedia.'}</p>
      {!filtered.length ? (
        <div role="status" className="rounded-2xl border border-dashed border-line bg-white p-6 text-ink">
          {items.length ? 'Tidak ada barang yang sesuai filter.' : `Belum ada ${kind === 'medicine' ? 'obat' : 'barang inventaris'} yang dicatat.`}
        </div>
      ) : (
        <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
          {filtered.map((item) => (
            <li key={item.id} className="flex min-w-0 flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-1">
                <Link href={`/admin/inventaris/${item.id}`} className="inline-flex min-h-11 items-center break-words font-display font-bold text-primary-dark underline decoration-primary/30 underline-offset-4 hover:decoration-primary">{item.name}</Link>
                <p className="break-words text-sm text-muted">{item.code} · {item.kind === 'medicine' ? 'Obat' : 'Inventaris'} · {item.category}</p>
                {item.location && <p className="break-words text-sm text-muted">Lokasi: {item.location}</p>}
              </div>
              <div className="shrink-0 text-sm text-ink sm:text-right">
                <p className="font-semibold">Total stok: {item.stock.toLocaleString('id-ID')} {item.unit}</p>
                {kind === 'medicine' && <><p>Minimum: {item.min_stock.toLocaleString('id-ID')} {item.unit}</p>
                {item.stock <= item.min_stock && <p className="mt-1 font-semibold text-amber-800">Stok mencapai batas minimum</p>}</>}
                <ArchiveForm id={item.id} name={item.name} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
