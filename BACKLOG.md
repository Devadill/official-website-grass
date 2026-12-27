# Backlog pengembangan

Ringkasan rencana dan status fitur.

## Belum selesai

### Prioritas rendah

- **Berita kesehatan v2.5:** pilih provider API.
- **i18n:** pilih bahasa dan cakupan terjemahan; UI saat ini berbahasa Indonesia.
- **Linter:** tambahkan konfigurasi dan skrip `lint`.

### Rencana v2.6

- **Cloudflare:** pasang DNS/proxy dan WAF; batasi akses origin bila memungkinkan, percayai IP hanya dari proxy tepercaya.
- **Turnstile:** verifikasi token server-side pada login admin; kegagalan harus menolak login.
- **Cloudflare R2:** pindahkan gambar ke bucket privat; pertahankan URL `/media/<filename>`, verifikasi salinan dan siapkan rollback lokal.
- **Batas:** Cloudflare Access tidak termasuk.
- **Operasional:** simpan kredensial melalui environment; dokumentasikan konfigurasi dan uji di staging sebelum produksi.

## Selesai

### Audit v2.5

- **Presensi:** hash IP tepercaya dan penanda check-in berdekatan untuk tinjauan admin; bukan verifikasi identitas.
- **Integrasi DB:** tes MySQL opt-in untuk stok, presensi, dan media; wajib `TEST_DATABASE_URL` disposable, terpisah dari DB aplikasi.
- **Kunjungan:** `view_date` dan indeks untuk agregasi harian.
- **Komentar artikel:** moderasi admin; komentar publik tanpa email.
- **Beranda:** slideshow pengaturan dan statistik kegiatan memakai data DB.
- **Status UI:** loading/error tersedia pada halaman publik dan admin.
- **Prerender:** cache pengaturan bertag; pencatatan kunjungan lewat endpoint.
- **Rate limit:** batas unggahan, backup, unduhan backup, dan aksi admin.
- **Media:** relasi pemakaian menggantikan pemindaian konten dengan `LIKE`.
- **Audit:** unduhan backup dicatat; kegagalan audit membatalkan unduhan.
- **URL situs:** `NEXT_PUBLIC_SITE_URL` wajib valid di production.
- **Playwright:** alur login, artikel, unggah, sesi presensi, dan check-in; wajib DB disposable.
- **Aksesibilitas:** focus trap dan pemulihan fokus; live region; badge lolos WCAG AA.
- **Kode mati:** helper tanpa pemanggil dihapus.

### Patch v2.4.2

- Agenda: kalender bulanan, filter bulan, dan tautan album galeri.
- Galeri: urut foto, lightbox keyboard, dan thumbnail media.
- Artikel: hitung mundur pratinjau terjadwal dan snapshot revisi.
- Admin: pencarian global artikel, media, agenda, dan galeri.
- Migrasi idempoten untuk relasi agenda-galeri dan revisi artikel.

### Patch v2.4.1

- Backup: verifikasi restore, retensi 14 hari, maksimum 20 berkas.
- `npm run db:prune`: hapus kunjungan >90 hari, audit >365 hari, rate limit dan sesi kedaluwarsa.
- Audit pengaturan sensitif mencatat nama field, bukan nilainya.

### Presensi v2.4

- QR dinamis, check-in anggota, pengelolaan sesi, rekap bulanan, dan ekspor CSV.

## Catatan teknis

- MySQL `DATETIME` memakai WIB (`+07:00`); perubahan zona waktu perlu migrasi data.
- Migrasi dikelola lewat `scripts/migrate.mjs` dan `scripts/schema.sql`; harus idempoten.
- `storage/backups/` dan `storage/uploads/` tidak masuk Git.
