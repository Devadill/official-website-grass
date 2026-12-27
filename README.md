# PMR Wira SMKN 2 Banyumas: v2.5.1

Situs publik dan admin inti, dibangun dengan Next.js (App Router), TypeScript, Tailwind CSS, dan MySQL.

## Update patch v2.5.1

- **Turnstile:** login admin menampilkan widget dengan action `login`; server memverifikasi token ke Siteverify beserta action dan hostname yang diizinkan (`TURNSTILE_HOSTNAMES`), lalu menolak login bila gagal atau konfigurasi hilang. Token di-reset setelah percobaan gagal.
- **Cloudflare proxy:** aplikasi mendukung `CF-Connecting-IP` pada mode `TRUST_PROXY_MODE=cloudflare`; sumber IP non-Cloudflare ditolak untuk keperluan atribusi. Jalur `x-forwarded-for` tetap hanya dapat dipakai bila `TRUSTED_PROXY_IPS` dikonfigurasi secara eksplisit.
- **Cloudflare R2:** saat `R2_ENABLED=1`, unggahan disalin ke bucket R2 privat dan disimpan lokal sebagai rollback. Setelah unggah, `HeadObject` memastikan ukuran objek cocok. Baca gambar mencoba R2 lalu fallback lokal; penghapusan membersihkan R2 dan lokal. URL publik tetap `/media/<filename>`.
- **Origin dan WAF:** DNS, proxy, pembatasan origin, serta aturan WAF dikelola di Cloudflare/DomCloud. Akses origin sebaiknya dibatasi ke jaringan/proxy tepercaya; Cloudflare Access tidak termasuk patch ini.
- **Operasional:** semua kredensial Turnstile (`TURNSTILE_SECRET`)/R2 dan koneksi database berasal dari environment; `TURNSTILE_HOSTNAMES` production hanya berisi hostname produksi. Jadikan `.env` berisi mode staging, uji login dan unggah serta verifikasi isi R2 sebelum produksi.

## Update v2.5.0 — Audit v2.0.0 sampai v2.5.0

Perbaikan dari audit menyeluruh seluruh fitur v2.0.0–v2.5.0:

- **Zona waktu:** input `datetime-local` pada editor artikel memakai `toJakartaInput()` (sebelumnya memakai zona waktu server sehingga jadwal bergeser bila server bukan WIB). Tanggal pada halaman Audit log dan Akun admin juga dipaksa ke `Asia/Jakarta`. Salt harian `hashIp` kini mengikuti tanggal WIB, bukan UTC.
- **Artikel:** status `published` dengan tanggal terbit di masa mendatang ditolak validasi karena tidak akan pernah tampil di situs; admin diarahkan memakai status `scheduled`.
- **Galeri:** menyembunyikan album (jadikan draf) tidak lagi memutus relasi `activities.gallery_id`. Query publik sudah menyaring album belum terbit, sehingga menerbitkan ulang album mempertahankan tautan agenda.
- **Agenda publik:** sorotan "Berikutnya" hanya menunjuk kegiatan yang belum berakhir saat filter bulan aktif.
- **Presensi:** kegagalan transisi sesi (mis. sesi sudah ditutup di tab lain) menampilkan pesan di halaman, bukan halaman error. Pesan `error=session_state` ditambahkan.
- **Media:** perhitungan pemakaian gambar tidak lagi membuat satu pola `LIKE` per berkas pada kolom `MEDIUMTEXT`; konten artikel dipindai sekali lalu dihitung di memori. Form admin memakai `listMediaOptions()` yang ringan. Penghapusan baris media dilakukan sebelum berkas agar tidak menyisakan referensi ke berkas hilang.
- **Audit log:** `details` dipotong ke 1000 karakter sesuai lebar kolom agar insert tidak gagal pada MySQL strict mode.
- **Backup:** tabel `article_revisions` kini disertakan dalam dump.
- **Operasional:** `npm run db:prune` juga menghapus sesi kedaluwarsa. `domcloud.yml` memakai `app_env: production` (sebelumnya `productionS`).
- **Perbaikan kecil:** `incrementViews` memakai `exec`, kunci React duplikat pada grafik kunjungan, tautan agenda pada pencarian global, dan berkas kosong `delete-item.tsx` dihapus.

Temuan audit yang belum dikerjakan tercatat di [BACKLOG.md](./BACKLOG.md).

## Perbaikan prioritas audit v2.5

- Check-in menyimpan hash alamat jaringan tepercaya pada catatan presensi dan admin dapat meninjau pasangan check-in kurang dari 60 detik dari jaringan yang sama. Penanda ini bukan bukti kecurangan.
- Artikel menerima komentar yang menunggu moderasi di `/admin/artikel/komentar`; email tidak diminta atau disimpan.
- Pengaturan situs memakai cache bertag; kunjungan dicatat lewat endpoint setelah halaman dimuat agar halaman informasional dapat di-prerender statis.
- `TEST_DATABASE_URL` mengaktifkan tes integrasi MySQL. Arahkan hanya ke database disposable bernama dengan penanda `test`, `testing`, atau `disposable`, terpisah dari `DATABASE_URL`. Suite menjalankan migrasi dan membersihkan data fixture yang dibuatnya.
- Penggunaan media dicatat pada tabel relasi agar daftar media tidak perlu mencari referensi lewat `LIKE` di konten artikel.
- Backup dan unggahan memiliki rate limit; unduhan backup dicatat di audit log. `NEXT_PUBLIC_SITE_URL` wajib berupa URL HTTP(S) valid saat production build.

## Fitur v2.2

- **Analitik dashboard**: grafik kunjungan harian 30 hari (SVG inline, tanpa dependency) dan panel 5 artikel terpopuler.
- **Artikel terjadwal**: status `scheduled` dengan jadwal `published_at`. Artikel tampil otomatis saat jadwal tiba tanpa cron, dan admin dapat memakai aksi "Terbitkan sekarang".
- **Album galeri kegiatan**: tabel `galleries` dengan sampul dan daftar foto. Admin CRUD di `/admin/galeri`; album terbit tampil di `/kegiatan` beserta halaman detail `/kegiatan/[slug]`.
- **Masa kepengurusan anggota**: kolom `tenure_start`/`tenure_end`, tampil di halaman Struktur, dan filter "Aktif" vs "Jabatan habis" di admin.
- **Backup database**: aksi superadmin di `/admin/backup` (tautan dari Pengaturan) yang menulis dump SQL ke `storage/backups/` dan menyediakan unduhan. Tabel `sessions` dan `rate_limits` tidak disertakan.

## Fitur v2.3

- **Agenda kegiatan**: tabel `activities` terpisah dari galeri. Admin mengelola lewat `/admin/agenda` (khusus superadmin); agenda terbit yang belum berakhir tampil kronologis di `/kegiatan`.
- Waktu agenda diisi dan ditampilkan dalam zona **Asia/Jakarta (WIB)**. Agenda yang sudah berakhir otomatis hilang dari daftar mendatang tanpa cron.
- Agenda tidak memerlukan album galeri; dokumentasi kegiatan tetap lewat artikel.
- Belum ada pendaftaran peserta atau pengingat otomatis pada rilis ini.

## Update v2.4 — Presensi kegiatan

- Admin dapat membuat sesi presensi untuk berbagai kegiatan pada tanggal apa pun, membuka/menutup check-in, membuat QR dinamis, mengoreksi status hadir/izin/alpa, serta melihat rekap bulanan dan mengunduh CSV melalui `/admin/presensi`.
- QR berlaku 30 menit. Anggota check-in lewat tautan QR dengan memilih nama anggota aktif; entri ganda dicegah. Saat sesi ditutup, anggota aktif tanpa check-in diberi status alpa dan admin tetap dapat mengoreksi catatan.
- **Batasan penting:** alur self-service tidak memverifikasi identitas atau lokasi. Kode QR aktif dapat dibagikan dan seseorang dapat memilih nama anggota lain. Fitur ini tidak menjamin presensi anti-kecurangan; gunakan validasi panitia di lapangan bila dibutuhkan.
- Migrasi skema idempoten membuat tabel `attendance_sessions` dan `attendance_records`; kedua tabel juga disertakan pada backup database.

## Update patch v2.4.1

- Verifikasi restore backup memakai `npm run db:verify-backup`; wajib mengatur `RESTORE_TEST_DATABASE_URL` ke server database uji disposable yang terpisah dari `DATABASE_URL` dan memiliki izin membuat/menghapus database uji.
- Backup dirotasi otomatis saat backup baru dibuat: berkas lebih dari 14 hari dan berkas di luar 20 terbaru dihapus. Kegagalan akses/tulis direktori dilaporkan.
- `npm run db:prune` menghapus kunjungan lebih dari 90 hari, audit log lebih dari 365 hari, rate limit kedaluwarsa, serta sesi yang sudah melewati `expires_at`. Jalankan berkala sesuai kebutuhan operasional.
- Audit perubahan pengaturan mencatat nama field yang berubah, bukan nilai pengaturannya.

## Update patch v2.4.2

- Agenda publik mendapat kalender bulanan, filter bulan, dan tautan ke album dokumentasi.
- Galeri mendapat pengurutan foto, lightbox dengan navigasi keyboard, serta thumbnail media.
- Editor artikel menampilkan hitung mundur pratinjau terjadwal dan menyimpan snapshot riwayat revisi.
- Admin dapat mencari artikel, media, agenda, dan galeri melalui pencarian global.
- Migrasi idempoten menambahkan relasi agenda-galeri dan tabel `article_revisions`.

## Rilis v2.5 — Inventaris dan obat

- Menu **Inventaris & Obat** di `/admin/inventaris` memungkinkan admin mengelola barang, kategori, satuan, lokasi, serta stok.
- Stok dicatat melalui batch dan mutasi masuk/keluar dengan alasan; riwayat stok tersimpan. Perubahan stok, ledger, dan audit dilakukan dalam satu transaksi.
- Barang inventaris menggunakan total stok. Obat mendukung batch, stok minimum, serta tanggal kedaluwarsa; obat kedaluwarsa tidak dapat dikeluarkan untuk penggunaan.
- Barang dapat diarsipkan tanpa menghapus riwayat. Stok dan aktivitas pada data arsip tidak dapat diubah.
- Pencarian dan filter tersedia pada daftar. Kolom obat diisi berdasarkan label kemasan atau arahan petugas kesehatan; aplikasi bukan sumber rekomendasi medis.
- Migrasi idempoten menambahkan tabel `inventory_items`, `inventory_batches`, dan `inventory_movements`. Jalankan migrasi pada target deployment yang sudah diverifikasi sebelum menggunakan fitur.

## Setup lokal

1. Salin `.env.example` menjadi `.env` lalu isi nilainya. Jangan commit `.env`.
2. Buat database kosong `grass_v2` dan user dengan hak DML saja di MySQL. Jangan pakai `grass_db` lama.
3. Install dependensi: `yarn install` atau `npm install`.
4. Jalankan migrasi skema: `npm run db:migrate`.
5. Buat admin pertama: `ADMIN_USERNAME=namaadmin npm run db:create-admin`. Password sementara ditampilkan sekali di terminal dan wajib diganti saat login pertama.
6. Jalankan: `npm run dev`.

Jika log aplikasi menunjukkan `Unknown column 'details'` pada tabel `audit_logs`, `Unknown column 'a.gallery_id'` pada tabel `activities`, atau `Table 'article_revisions' doesn't exist`, jalankan `npm run db:migrate` pada versi rilis yang sama dengan konfigurasi `DATABASE_URL` yang digunakan aplikasi, lalu restart aplikasi. Migrasi menambahkan kolom `activities.gallery_id` dan membuat tabel `article_revisions` secara idempoten; pastikan perintah migrasi berhasil sebelum menerima trafik. Pastikan migrasi dan aplikasi menunjuk ke database yang sama.

## Migrasi data dari v1

1. Buat dump database lama tanpa `traffic_logs`:
   `mysqldump --single-transaction --routines --triggers --ignore-table=grass_db.traffic_logs grass_db > pmr-dump.sql`
2. Import dump ke database sementara (misalnya `grass_legacy`).
3. Jalankan:
   ```
   LEGACY_DATABASE_URL=mysql://user:pass@host/grass_legacy \
   LEGACY_UPLOAD_DIR=/path/ke/website-pmr/assets/uploads \
   npm run db:migrate-legacy
   ```
4. Periksa laporan JSON yang keluar, terutama daftar `skipped`.

Catatan: hash password bcrypt dari v1 dipertahankan dan di-rehash ke scrypt saat login. `traffic_logs` mentah tidak dimigrasi karena berisi IP dan user agent.

## Deploy ke DomCloud

Deploy memakai `domcloud.yml` di root repo. Untuk rilis v2.5.1, unggah arsip rilis terbaru ke DomCloud dan isi `source` dengan URL arsip dari panel. Satu kali deploy menjalankan seluruh rangkaian: menyiapkan `.env`, install dependensi, typecheck, tes, build, migrasi, verifikasi skema, bootstrap admin, lalu `npm prune --omit=dev`.

1. Siapkan aplikasi Node.js LTS (Node 22.9 atau lebih baru) dan MySQL di DomCloud. Tetapkan `grass.devadill.me` sebagai domain aplikasi, arahkan DNS/proxy Cloudflare ke origin yang benar, dan pastikan HTTPS aktif sebelum menerima trafik. Perbarui hostname yang diizinkan pada konfigurasi Cloudflare Turnstile.
2. Buat database MySQL v2 dan user aplikasi pada target production yang sudah diverifikasi. Jangan gunakan database `grass_db` lama. Isi `source`, host, username, dan nama database yang disediakan panel; jangan mengubah konfigurasi database tanpa backup dan verifikasi target.
3. Variabel yang ditulis `domcloud.yml` ke `.env` saat deploy:
   - `DATABASE_URL`: dibentuk dari `MYPASSWD` panel; `URL()` meng-encode password sehingga karakter khusus tetap aman.
   - `IP_HASH_SALT`: dibuat sekali dengan `openssl rand -hex 32` dan disimpan di `$HOME/.config/pmr-ip-hash-salt`, sehingga stabil antar deploy.
   - `TRUST_PROXY=1`, `NODE_ENV=production`, dan `NEXT_PUBLIC_SITE_URL=https://grass.devadill.me`. URL kanonis ini harus benar saat build karena dipakai metadata, robots, dan sitemap.
   - `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET`, dan `TURNSTILE_HOSTNAMES=grass.devadill.me` harus cocok dengan konfigurasi Turnstile production; jangan memakai hostname staging.
   - Bila `R2_ENABLED=1`, seluruh variabel kredensial R2 harus diisi melalui environment DomCloud, bukan disimpan di repository.
   - `UPLOAD_DIR=$HOME/storage/pmr-uploads` dan `BACKUP_DIR=$HOME/storage/pmr-backups`: di luar `public_html` agar tidak hilang saat deploy berikutnya.
4. `npm ci --include=dev` wajib memakai `--include=dev`. Bila `NODE_ENV=production`, `npm ci` melewatkan `typescript`, `tailwindcss`, dan `postcss` sehingga `npm run build` gagal dengan `Module not found`.
5. Migrasi `npm run db:migrate` bersifat idempoten dan dijalankan setiap deploy. Langkah berikutnya memverifikasi tabel `articles`, `article_comments`, `media_usages`, `galleries`, `activities`, `article_revisions`, `members`, `settings`, `attendance_sessions`, `attendance_records`, `inventory_items`, `inventory_batches`, dan `inventory_movements`, serta kolom `activities.gallery_id`, `members.tenure_start`/`tenure_end`, `attendance_records.ip_hash`, `page_views.view_date`, dan `audit_logs.details`; deploy digagalkan bila skema belum lengkap.
6. Bootstrap admin memakai `ADMIN_USERNAME=pmr-admin npm run db:create-admin`. Perintah ini idempoten: bila admin sudah ada, tidak ada perubahan. Password sementara hanya tercetak sekali di log deploy dan wajib diganti saat login pertama.
7. Aplikasi dijalankan Passenger dengan `env PORT=$PORT npm start`. Next.js melayani aset `/_next/static/` dan endpoint media; jangan pasang alias Nginx yang melewati aplikasi.
8. Verifikasi situs publik, `/robots.txt`, `/sitemap.xml`, login admin, upload media, dan log proses setelah restart. Pastikan file upload tetap tersedia setelah restart maupun deploy berikutnya.

Gunakan akun DB runtime dengan hak minimum yang diperlukan aplikasi. Jalankan migrasi memakai akun terpisah yang diberi izin DDL hanya selama migrasi, jika panel MySQL mendukung pemisahan akun. Backup database dan direktori upload sebelum rilis; jangan menimpa database produksi ketika rollback.

## Keamanan

- Secret hanya lewat environment variable. Tidak ada kredensial di repo.
- Sesi di database, cookie `HttpOnly`, `Secure` (production), dan `SameSite=Lax`. Idle 30 menit, maksimal 8 jam.
- Rate limit login per IP dan per username, dengan lockout sementara.
- Upload hanya JPEG, PNG, dan WebP. File di-decode dan di-re-encode ke WebP, EXIF dibuang, dan nama file berupa UUID.
- Ukuran unggahan gambar dibatasi 5 MiB di aplikasi; batas body Server Actions Next.js disetel 6 MiB untuk mengakomodasi file beserta overhead multipart/form-data.
- Konten artikel disanitasi dengan allowlist tag.
- Komentar artikel dibatasi per pengunjung, disimpan tanpa email, dan baru dipublikasikan setelah moderasi.
- Hash alamat check-in harian hanya disimpan bila `TRUST_PROXY=1` menyediakan IP dari proxy tepercaya. Laporan kesamaan jaringan adalah petunjuk tinjauan panitia, bukan verifikasi identitas.
- Rate limit membatasi total unggahan gambar 20 MiB per menit per admin, pembuatan backup dua kali per jam, dan unduhan backup sepuluh kali per jam. Unduhan backup tercatat pada audit log.
- Security headers dan CSP dengan nonce dipasang di `src/middleware.ts`.
- Audit log untuk login, perubahan artikel, media, dan pengaturan.

## Perintah

- `npm run typecheck`: cek tipe TypeScript.
- `npm test`: jalankan tes unit dengan Vitest.
- Atur `TEST_DATABASE_URL` ke database disposable yang telah diverifikasi, lalu jalankan `npm test -- tests/database.integration.test.ts`.
- `npm run test:e2e`: jalankan alur admin Playwright. Atur `E2E_DATABASE_URL`, `E2E_ADMIN_USERNAME`, dan `E2E_ADMIN_PASSWORD` di environment; target DB wajib disposable bernama dengan penanda `test`, `testing`, atau `disposable`, terpisah dari `DATABASE_URL` dan `TEST_DATABASE_URL`. Tes menjalankan migrasi, menyiapkan akun dan fixture sendiri, lalu membersihkan fixture. Jangan arahkan ke produksi.
- Bila browser Chromium belum tersedia, jalankan `npx playwright install chromium`.
- `npm run build`: build produksi.
- `npm run db:prune`: bersihkan data kunjungan, audit lama, rate limit kedaluwarsa, dan sesi kedaluwarsa.
- `npm run db:verify-backup`: uji restore backup ke database disposable; tidak dijalankan pada database produksi.
- `npm audit`: cek dependensi.

