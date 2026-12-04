# Requirements Checklist — SIMBA

Turunan lengkap dari `prd.md` v1.3 (Final). Setiap baris adalah satu requirement
dari PRD, dengan status penerapan pada kode per 2026-11-16 (branch
`feat/simba-backlog-alignment`).

**Legenda**

- `[x]` — diterapkan dan dapat diverifikasi di kode.
- `[ ]` — belum diterapkan.
- `[ ] ⏸` — ditunda oleh PRD sendiri (fase berikutnya).
- `[ ] ⚠` — sebagian diterapkan; keterangan menyebutkan bagian yang belum ada.

Ringkasan: 155 baris requirement — 126 diterapkan, 20 ditunda PRD, 2 sebagian
(UR-19, FR-06), dan 7 belum (NFR yang butuh pengukuran/UAT, NFR-11 HTTPS,
serta AC-17 yang bergantung pada NFR).

---

## 1. User Requirements (§5)

### 1.1 Pembeli

- [x] **UR-01** Registrasi akun pembeli. `POST /auth/register`, halaman `/register`.
- [x] **UR-02** Login untuk mengakses transaksi. `POST /auth/login`, sesi bearer + refresh.
- [x] **UR-03** Melihat katalog merchandise. `GET /products`, halaman `/katalog`.
- [x] **UR-04** Melihat detail dan kombinasi varian. `GET /products/:slug`, halaman `/products/$slug` (warna, ukuran, model).
- [x] **UR-05** Menambahkan beberapa produk ke keranjang. `POST /cart/items`, halaman `/cart`.
- [x] **UR-06** Checkout untuk memperoleh invoice. `POST /orders` → `INV-YYYYMM-####`.
- [x] **UR-07** Membayar via Pakasir (QRIS/VA) atau transfer manual. `payment_link` Pakasir + unggah bukti transfer.
- [x] **UR-08** Melihat status pembayaran, pesanan, dan riwayat seluruh pesanan. `GET /orders` (filter status), halaman `/orders`.
- [x] **UR-09** Mendapat kode pengambilan setelah pembayaran berhasil (pickup). Kode 6 karakter diterbitkan saat konfirmasi pembayaran.

### 1.2 Admin

- [x] **UR-10** Menambahkan produk. `POST /admin/products`, halaman `/admin/products`.
- [x] **UR-11** Mengubah informasi produk dan varian. `PATCH /admin/products/:id`, `PATCH /admin/products/:id/variants/:variantId`.
- [x] **UR-12** Mengatur stok setiap kombinasi varian. Stok per varian (tabel `product_variants`).
- [ ] ⏸ **UR-13** Mengatur kuota dan periode Pre-order. Ditunda bersama skema Pre-order.
- [x] **UR-14** Melihat dan memeriksa pesanan. `GET /admin/orders`, halaman `/admin/orders`.
- [x] **UR-15** Memeriksa kode pengambilan untuk validasi penyerahan. `POST /admin/orders/verify-pickup`.
- [ ] ⏸ **UR-16** Melihat laporan penjualan dan omzet. Dashboard ditunda.
- [x] **UR-17** Mengekspor laporan (saat ini CSV). `GET /admin/orders/export` (`text/csv`, cap 5000 baris).

### 1.3 Super Admin

- [x] **UR-18** Mengelola akses administratif: ubah role, hapus admin, setting toko. `PATCH /admin/users/:id/role`, `DELETE /admin/users/:id`, `PATCH /admin/settings` (ubah role & hapus akun khusus `super_admin`).
- [ ] ⚠ **UR-19** Alih kepemilikan akun admin antarperiode. Mekanismenya tersedia lewat ubah role + hapus akun, tetapi belum ada alur khusus "alih kepemilikan" dan `Board Period` masih direncanakan (lihat §10).

---

## 2. Functional Requirements (§6)

### 2.1 Registrasi dan Autentikasi

- [x] **FR-01** Registrasi akun pembeli.
- [x] **FR-02** Menerima email, nama, dan password saat registrasi.
- [x] **FR-03** Mekanisme login pengguna (email/password + Google OAuth).
- [x] **FR-04** Membedakan hak akses Super Admin dan Admin. Enum `user_role` + `RolesGuard` (super_admin memenuhi semua route admin).
- [x] **FR-05** Membatasi akses fitur administratif berdasarkan peran. `@Roles()` default-protected, diuji e2e (403 untuk role yang tidak berhak).
- [ ] ⚠ **FR-06** Pengelolaan dan alih kepemilikan akun admin. Ubah role, disable/enable, dan hapus akun sudah ada (dengan proteksi akun super admin); alih kepemilikan antarperiode sebagai alur tersendiri belum dibangun.

Ketentuan tambahan §6.1:

- [x] Verifikasi email tersedia, dengan toggle kewajiban verifikasi sebelum checkout.
- [x] Password minimal 8 karakter.
- [x] Pemulihan akun via forgot/reset password.
- [x] Login Google (OAuth).
- [x] Refresh token single-use dan di-hash (replay mencabut seluruh sesi).
- [x] RBAC sesuai matriks §2.1 C: Super Admin boleh ubah role/hapus admin; Admin tidak.
- [x] Admin ditunjuk dari akun terdaftar oleh Super Admin.
- [ ] ⏸ Alih kepemilikan periode kepengurusan otomatis (role admin lama diturunkan sebagai bagian alur khusus). Saat ini dilakukan manual via ubah role.

### 2.2 Katalog Produk

- [x] **FR-07** Menampilkan katalog merchandise aktif (`status = published`).
- [x] **FR-08** Menampilkan nama, foto, deskripsi, kategori, harga, dan varian.
- [x] **FR-09** Filter kategori produk. `GET /products?category=…`, `GET /categories`.
- [x] **FR-10** Menampilkan ketersediaan setiap kombinasi varian (stok per varian).
- [x] **FR-11** Hanya mengizinkan pemesanan produk aktif dan tersedia (validasi checkout).

### 2.3 Manajemen Produk dan Inventaris

- [x] **FR-12** Admin dapat menambahkan produk.
- [x] **FR-13** Admin dapat mengubah informasi produk (termasuk foto, kategori, harga, status).
- [x] **FR-14** Admin dapat mengelola varian dan kombinasi varian (warna, ukuran, model).
- [x] **FR-15** Admin dapat mengelola stok setiap kombinasi varian.
- [x] **FR-16** Admin dapat menonaktifkan produk tanpa menghapus riwayat transaksi (status `archived`, snapshot pesanan tetap).
- [ ] ⏸ **FR-17** Membedakan pengelolaan Ready Stock dan Pre-order. Ditunda.
- [ ] ⏸ **FR-18** Pengaturan kuota dan periode Pre-order. Ditunda.

Ketentuan model inventaris §6.3:

- [x] Stok dicatat per kombinasi varian.
- [x] Atribut varian: warna, ukuran, dan model — opsional per kategori.
- [x] Pemesanan satu kombinasi tidak mengurangi stok kombinasi lain (baris varian terpisah + SKU unik).

### 2.4 Keranjang dan Pemesanan

- [x] **FR-19** Menambahkan produk dan varian ke keranjang.
- [x] **FR-20** Mengubah kuantitas item keranjang. `PATCH /cart/items/:variantId`.
- [x] **FR-21** Menghapus item dari keranjang. `DELETE /cart/items/:variantId`, `DELETE /cart`.
- [x] **FR-22** Menghitung subtotal dan total transaksi (subtotal, diskon, ongkir, biaya gateway).
- [x] **FR-23** Beberapa item dalam satu transaksi.
- [x] **FR-24** Validasi ketersediaan stok sebelum checkout.
- [x] **FR-25** Membuat pesanan dan invoice setelah checkout dikonfirmasi.

### 2.5 Pemeriksaan dan Pengurangan Stok

- [x] **FR-26** Memeriksa stok saat checkout sebagai peringatan dini (tanpa menahan stok).
- [x] **FR-27** Mengurangi stok secara atomik saat pembayaran dikonfirmasi.
- [x] **FR-28** Menolak konfirmasi pembayaran bila stok kurang, menyebutkan SKU yang kurang.
- [x] **FR-29** Tidak mengizinkan pembatalan setelah pembayaran (tidak ada stok yang perlu dikembalikan). Pembatalan dibatasi ke `pending_payment`; jalur restore stok dihapus.
- [x] **FR-30** Konsistensi stok pada transaksi bersamaan (transaksi DB + guard `stock >= quantity`).

### 2.6 Pembayaran

- [x] **FR-31** Integrasi Pakasir via *payment link*.
- [x] **FR-32** QRIS/Virtual Account (via halaman Pakasir) dan transfer manual.
- [x] **FR-33** Invoice untuk setiap pesanan (`INV-YYYYMM-####`, sequence DB).
- [x] **FR-34** Mencatat status pembayaran dari notifikasi Pakasir atau konfirmasi admin.
- [x] **FR-35** Memverifikasi identitas pesanan, nominal, dan status pada callback (X-Secret + `order_id` + `amount`).
- [x] **FR-36** Callback berulang ditangani idempoten (idempotency key + status guard).
- [x] **FR-37** Membatalkan pesanan otomatis bila tidak dibayar dalam batas waktu (default 24 jam, konfigurabel; sweep tiap 15 menit).
- [x] **FR-38** Melepaskan pesanan kedaluwarsa tanpa stok yang di-hold (model tanpa reservasi).
- [x] **FR-39** Kode pengambilan hanya diterbitkan setelah pembayaran terverifikasi.
- [x] **FR-40** Transfer manual dengan unggah bukti transfer. `POST /orders/:id/receipt`.

### 2.7 Pelacakan Pesanan dan Pengambilan

- [x] **FR-41** Status pesanan dan riwayat seluruh pesanan pembeli, dengan filter status. `GET /orders?status=…`.
- [x] **FR-42** Kode pengambilan unik global, format 6 karakter, khusus pickup (UNIQUE constraint + retry pada tabrakan).
- [x] **FR-43** Menampilkan kode pengambilan kepada pembeli.
- [x] **FR-44** Admin dapat memeriksa kode pengambilan.
- [x] **FR-45** Mencegah kode yang sama menyelesaikan lebih dari satu serah terima (guard `status = paid` → `completed`).
- [x] **FR-46** Mencatat penyelesaian pengambilan merchandise.
- [x] Status pesanan sesuai implementasi: `pending_payment` → `paid` → `processing` → `completed`, plus `cancelled`.

### 2.8 Dashboard dan Pelaporan

- [ ] ⏸ **FR-47** Dashboard administratif.
- [ ] ⏸ **FR-48** Statistik omzet.
- [ ] ⏸ **FR-49** Jumlah item terjual.
- [ ] ⏸ **FR-50** Rekapitulasi pesanan.
- [ ] ⏸ **FR-51** Rekapitulasi per periode kepengurusan.
- [ ] ⏸ **FR-52** Ekspor laporan XLSX.
- [x] **FR-53** Ekspor laporan CSV (sudah tersedia).
- [ ] ⏸ Definisi omzet `completed` + subtotal barang saja, dan pengecualian stok/modal/pengeluaran — belum ada kodenya karena dashboard ditunda.

---

## 3. Business Rules (§7)

- [x] **BR-01** Pembeli harus memiliki akun untuk memesan (route default terproteksi).
- [x] **BR-02** Pemesanan melalui keranjang dan checkout.
- [x] **BR-03** Satu transaksi dapat berisi beberapa item.
- [x] **BR-04** Produk yang dapat dipesan harus aktif dan memenuhi aturan ketersediaan.
- [x] **BR-05** Stok dicatat per kombinasi varian.
- [x] **BR-06** Stok tidak di-hold saat checkout; hanya diperiksa.
- [x] **BR-07** Stok berkurang atomik saat pembayaran dikonfirmasi (callback Pakasir atau konfirmasi admin).
- [x] **BR-08** Konfirmasi ditolak bila stok tidak mencukupi.
- [x] **BR-09** Batas waktu pembayaran default 24 jam, konfigurabel.
- [x] **BR-10** Pesanan yang tidak dibayar sampai batas waktu dibatalkan otomatis.
- [x] **BR-11** Status pembayaran ditentukan verifikasi Pakasir atau konfirmasi admin, bukan klaim pembeli.
- [x] **BR-12** Callback berulang tidak memproses pembayaran/pengurangan stok lebih dari sekali.
- [x] **BR-13** Kode pengambilan hanya setelah pembayaran terverifikasi.
- [x] **BR-14** Kode pengambilan unik global, satu kali penyelesaian serah terima.
- [x] **BR-15** Pickup langsung atau delivery internal tanpa ekspedisi eksternal (zona + ongkir).
- [x] **BR-16** Produk yang tidak dijual dinonaktifkan agar riwayat transaksi terjaga.
- [x] **BR-17** Hak akses administratif sesuai peran.
- [x] **BR-18** Pembatalan hanya sebelum pembayaran (`pending_payment`).
- [x] **BR-19** Pesanan yang sudah dibayar tidak dapat dibatalkan (semua jalur: pembeli, admin, sweep).
- [x] **BR-20** Lokasi dan jam operasional pengambilan dapat diatur admin (`pickup_location`, `pickup_hours`, tampil di `GET /store/status` dan halaman pesanan pickup).
- [x] **BR-21** Pesanan kedaluwarsa yang tetap menerima pembayaran tetap dibatalkan; dana ditangani manual (refund), tidak ada auto-confirm. Diuji e2e.

---

## 4. Non-Functional Requirements (§9)

- [ ] **NFR-01** Performa: ≥95% permintaan halaman utama ≤3 detik pada 50 pengguna bersamaan. Belum ada pengukuran/load test di repo.
- [ ] **NFR-02** Usability: ≥80% dari ≥5 peserta menyelesaikan registrasi, pemesanan, dan melihat kode tanpa bantuan. Butuh UAT.
- [ ] **NFR-03** Skor SUS ≥68. Butuh UAT.
- [x] **NFR-04** Dalam 100 transaksi berhasil, tiap transaksi hanya satu pengurangan stok dan satu kode pengambilan. Dijamin constraint + guard atomik, diuji e2e (stok & kode unik).
- [x] **NFR-05** Seluruh endpoint administrasi menolak akses tanpa kewenangan. Diuji e2e (403).
- [ ] **NFR-06** Kompatibilitas Chrome, Firefox, Edge versi stabil terkini. Belum diuji lintas browser.
- [ ] **NFR-07** Responsif pada viewport 360/768/1366 px tanpa kehilangan fungsi utama. Layout responsif ada, belum diverifikasi pada ketiga ukuran.
- [ ] **NFR-08** ≥80% logika bisnis yang dapat diuji tercakup automated unit test. Belum ada pengukuran coverage (`test:cov` belum dijalankan sebagai gate).
- [x] **NFR-09** Seluruh pengujian yang diwajibkan lulus sebelum rilis. Gate `check` + unit + e2e hijau.
- [x] **NFR-10** API key, JWT secret, dan kredensial DB tidak di source code (env + validasi saat boot).
- [ ] **NFR-11** Komunikasi via HTTPS. Tanggung jawab deployment; konfigurasi Nginx/TLS belum ada di repo.
- [x] **NFR-12** Pembayaran memverifikasi identitas, nominal, status, dan idempoten untuk callback berulang.

---

## 5. Data Requirements (§10)

- [x] **User** — id, email, nama, password hash, googleId, role, status verifikasi email, status nonaktif.
- [x] **Product** — id, nama, deskripsi, kategori, foto, status (`draft`/`published`/`archived`).
- [x] **Product Variant** — id produk, sku, warna, ukuran, model, harga, stok.
- [x] **Cart** — user, item produk, kuantitas.
- [x] **Order** — id, pembeli, total, metode pengiriman, alamat, voucher, ongkir, biaya gateway, waktu dibuat, batas pembayaran, status, bukti transfer, referensi pembayaran, kode pengambilan unik global.
- [x] **Order Item** — pesanan, produk, varian, kuantitas, harga saat transaksi (plus snapshot ukuran/warna/model/SKU).
- [x] **Delivery Zone** — nama zona, ongkir, status aktif.
- [x] **Voucher** — kode, jenis diskon, minimal subtotal, batas pakai, masa berlaku.
- [x] **Idempotency Key** — user, kunci, id pesanan, kedaluwarsa.
- [x] **Email Verification Token** — user, hash token, status pakai, kedaluwarsa.
- [x] **Password Reset Token** — user, hash token, status pakai, kedaluwarsa.
- [x] **Refresh Token** — user, hash token, status pakai.
- [x] **Store Setting** — kunci, nilai (termasuk lokasi & jam operasional pengambilan).
- [x] Catatan: `Payment` dan `Pickup Code` sebagai kolom `Order`; tidak ada tabel `Stock Reservation`.
- [ ] ⏸ **Board Period** *(direncanakan)* — dibutuhkan saat dashboard/rekap per periode dibangun.
- [ ] ⏸ **Admin Ownership** *(direncanakan)* — arsip periode saat ini manual.
- [ ] ⏸ **Activity Log** *(direncanakan)*.

---

## 6. Acceptance Criteria (§11)

- [x] 1. Pembeli dapat registrasi dengan email, nama, password.
- [x] 2. Pembeli dapat login dan mengakses katalog.
- [x] 3. Pembeli dapat melihat produk, varian, harga, dan ketersediaan.
- [x] 4. Pembeli dapat memasukkan beberapa item dan checkout dalam satu transaksi.
- [x] 5. Sistem membuat invoice/tagihan via Pakasir atau instruksi transfer manual.
- [x] 6. Tersedia QRIS/Virtual Account (via Pakasir) dan transfer manual.
- [x] 7. Batas pembayaran ditetapkan (default 24 jam, konfigurabel).
- [x] 8. Pesanan kedaluwarsa dibatalkan otomatis.
- [x] 9. Pembayaran berhasil dan callback berulang ditangani tanpa duplikasi pemrosesan.
- [x] 10. Stok berkurang konsisten dan atomik saat pembayaran dikonfirmasi, termasuk saat bersamaan.
- [x] 11. Pembayaran berhasil menghasilkan satu kode pengambilan unik global (pickup).
- [x] 12. Admin dapat memeriksa kode dan menyelesaikan serah terima.
- [x] 13. Admin dapat mengelola produk, varian, dan stok (Pre-order ditunda).
- [ ] ⏸ 14. Dashboard omzet, item terjual, dan rekap pesanan. Ditunda.
- [x] 15. Admin dapat mengekspor laporan CSV (XLSX ditunda).
- [x] 16. RBAC diterapkan: Super Admin (ubah role, hapus admin, setting toko) dan Admin (operasional + setting toko).
- [ ] 17. Seluruh NFR telah diuji sesuai kriteria verifikasinya. Sebagian NFR (performa, usability, kompatibilitas, coverage) masih menunggu pengukuran/UAT — lihat §4.

---

## 7. Ditunda (ringkasan §3.2, §15)

- [ ] ⏸ Pre-order: kuota + periode (FR-17, FR-18, UR-13).
- [ ] ⏸ Dashboard omzet, item terjual, rekap pesanan, rekap per periode, ekspor XLSX (FR-47 — FR-52, UR-16).
- [ ] ⏸ `Board Period`, `Admin Ownership`, `Activity Log` (§10).
- Di luar scope tetap: pembayaran tunai di tempat, validasi KTP/KTM, pencatatan stok tambahan/modal/pengeluaran, pembatalan setelah `paid`.
- Delivery internal (zona + ongkir) sudah **di dalam** scope dan diterapkan.

## 8. Future Work

- [ ] Evaluasi Duitku POP sebagai pengganti Pakasir untuk link pembayaran per pesanan. Untuk uji coba di Sandbox, isi **Website Proyek** dengan URL HTTPS publik halaman depan SIMBA. **URL Callback Proyek** menggunakan URL HTTPS publik endpoint backend khusus Duitku untuk menerima notifikasi pembayaran. Endpoint ini belum tersedia; jangan gunakan `localhost` atau endpoint webhook Pakasir.
