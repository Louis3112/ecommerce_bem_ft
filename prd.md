# PRODUCT REQUIREMENTS DOCUMENT (PRD)
## SIMBA — Sistem Informasi Merchandise BEM FT UNESA

**Versi:** 1.4
**Status:** Final — seluruh pertanyaan telah dijawab
**Organisasi:** Departemen Ekonomi Kreatif BEM Fakultas Teknik UNESA
**Platform:** Website

---

# 1. Product Overview

## 1.1 Deskripsi Produk

SIMBA (Sistem Informasi Merchandise BEM FT UNESA) merupakan aplikasi e-commerce berbasis website yang dirancang untuk mendukung digitalisasi proses penjualan merchandise resmi BEM Fakultas Teknik Universitas Negeri Surabaya.

SIMBA menyediakan satu platform terintegrasi untuk mengelola katalog produk, persediaan merchandise, pemesanan, pembayaran, pengambilan barang, serta pelaporan penjualan. Sistem ditujukan bagi mahasiswa dan civitas akademika sebagai pembeli, serta pengurus BEM FT yang bertanggung jawab atas pengelolaan penjualan merchandise.

Sistem mendukung skema penjualan *Ready Stock* dan *Pre-order* (berbasis jendela waktu aktif, tanpa batasan kuota, dan tanpa keranjang campuran). Pembayaran diintegrasikan dengan payment gateway Pakasir melalui *payment link* (yang menyediakan QRIS dan Virtual Account) serta metode transfer manual/QRIS statis dengan pratinjau dan tombol kirim bukti pembayaran. Setelah pembayaran berhasil diverifikasi, pembeli memperoleh kode unik yang digunakan dalam proses pengambilan merchandise.

Pengambilan pesanan dilakukan secara langsung di lokasi counter BEM FT (pickup-only, tanpa jasa antar kirim). SIMBA juga menyediakan voucher/diskon, serta panel administratif untuk memantau aktivitas penjualan, mengelola produk dan persediaan, dan mengekspor laporan transaksi dalam format Excel (XLSX).

## 1.2 Latar Belakang dan Permasalahan

Proses penjualan merchandise BEM FT sebelumnya dilakukan melalui beberapa media yang terpisah, seperti Google Forms, WhatsApp, Instagram Direct Message, dan Google Sheets.

Kondisi tersebut menimbulkan beberapa permasalahan:

1. **Pencatatan pesanan terfragmentasi.** Data transaksi tersebar pada beberapa media sehingga meningkatkan risiko kesalahan pencatatan dan kehilangan riwayat transaksi.
2. **Pengelolaan inventaris manual.** Persediaan merchandise memiliki berbagai kombinasi varian, seperti warna, ukuran, dan model, yang meningkatkan risiko kesalahan perhitungan stok.
3. **Risiko overselling.** Pesanan dapat diterima meskipun stok fisik telah habis atau telah dipesan oleh pembeli lain.
4. **Verifikasi pembayaran manual.** Proses pemeriksaan pembayaran membutuhkan waktu dan berpotensi menimbulkan kesalahan verifikasi.
5. **Kesinambungan data organisasi.** Pergantian kepengurusan BEM setiap tahun berpotensi mengganggu keberlanjutan akun pengelola dan akses terhadap arsip transaksi sebelumnya.

SIMBA dikembangkan untuk mengatasi permasalahan tersebut melalui sentralisasi proses penjualan dan otomatisasi pencatatan transaksi.

## 1.3 Visi Produk

Menjadi platform terintegrasi untuk pengelolaan penjualan merchandise BEM FT UNESA yang efisien, transparan, dan berkelanjutan antarperiode kepengurusan.

## 1.4 Tujuan Produk

1. Memusatkan katalog dan proses pemesanan merchandise dalam satu platform.
2. Mempermudah pembeli dalam melihat produk, memilih varian, melakukan pemesanan, dan memantau status transaksi.
3. Mengotomatisasi verifikasi pembayaran melalui integrasi payment gateway.
4. Mengurangi risiko overselling melalui pemeriksaan stok secara atomik saat konfirmasi pembayaran.
5. Mempermudah proses distribusi merchandise melalui kode pengambilan unik.
6. Menyediakan pencatatan transaksi dan laporan penjualan yang terstruktur.
7. Menjaga keberlanjutan pengelolaan sistem dan data melalui manajemen hak akses serta pengarsipan berdasarkan periode kepengurusan.

# 2. Target Users dan Stakeholders

## 2.1 Target Users

### A. Pembeli

Mahasiswa dan civitas akademika yang ingin membeli merchandise resmi BEM FT UNESA.

Kebutuhan utama:
- Membuat akun dan masuk ke sistem (termasuk login Google).
- Memverifikasi email dan memulihkan password.
- Melihat katalog merchandise.
- Melihat detail produk dan ketersediaan varian.
- Menambahkan beberapa produk ke keranjang.
- Melakukan checkout.
- Melihat informasi lokasi dan jam operasional pengambilan di counter (pickup-only).
- Memasukkan kode voucher.
- Membayar melalui Pakasir (QRIS/Virtual Account) atau transfer manual/QRIS dengan pratinjau, tombol kirim bukti pembayaran, dan status verifikasi admin.
- Memantau status pesanan dan melihat riwayat seluruh pesanan.
- Memperoleh kode pengambilan setelah pembayaran berhasil (pickup di counter).

### B. Admin

Pengurus BEM FT yang bertanggung jawab terhadap kegiatan operasional penjualan merchandise.

Kebutuhan utama:
- Mengelola produk dan varian.
- Mengelola harga dan persediaan.
- Memantau tanggal pemesanan dan tanggal pembayaran pada daftar pesanan.
- Mengelola voucher/diskon.
- Mengubah pengaturan toko (termasuk lokasi & jam operasional pengambilan yang tampil di footer, checkout, dan detail pesanan).
- Memantau pesanan dan pembayaran.
- Mengonfirmasi pembayaran manual dan memvalidasi pengambilan merchandise.
- Melihat dan mengekspor laporan transaksi.

### C. Super Admin

Pengelola dengan tingkat kewenangan tertinggi dalam sistem.

Kebutuhan utama:
- Mengubah role pengguna (pembeli ↔ admin).
- Menghapus akun admin.
- Mengubah pengaturan toko.
- Menunjuk admin dari akun yang sudah terdaftar.
- Memicu alih kepemilikan akun admin antarperiode kepengurusan.

**Matriks kewenangan (ditetapkan):**

| Aksi | Super Admin | Admin |
|---|---|---|
| Mengubah role (pembeli ↔ admin) | ✅ | ❌ |
| Menghapus akun admin | ✅ | ❌ |
| Mengubah pengaturan toko | ✅ | ✅ |
| Mengelola produk/varian/stok | ✅ | ✅ |
| Mengelola voucher/diskon | ✅ | ✅ |
| Mengonfirmasi pembayaran & validasi pengambilan | ✅ | ✅ |
| Memicu alih kepemilikan antarperiode | ✅ | ❌ |

## 2.2 Stakeholders

| Stakeholder | Kepentingan |
|---|---|
| Departemen Ekonomi Kreatif BEM FT | Operasional penjualan dan pengelolaan merchandise |
| Pengurus BEM FT | Transparansi dan pertanggungjawaban penjualan |
| Pembeli | Kemudahan pemesanan dan pembayaran |
| Tim pengembang | Implementasi dan pemeliharaan sistem |

# 3. Product Scope

## 3.1 In Scope

### 3.1.1 Aplikasi Frontend Utama

- Registrasi dan login pembeli (email/password + Google).
- Verifikasi email dan pemulihan password.
- Katalog merchandise.
- Filter kategori produk.
- Detail produk dan varian.
- Keranjang belanja.
- Checkout.
- Informasi pengambilan pesanan di counter (lokasi dan jam operasional dari pengaturan toko).
- Pemilihan metode pembayaran (Pakasir atau transfer manual).
- Pemasukan kode voucher.
- Unggah dan kirim bukti pembayaran dua tahap (pratinjau lokal, tombol kirim, serta indikator status verifikasi admin).
- Pelacakan status pesanan dan riwayat pesanan.
- Penampilan kode pengambilan merchandise (pickup).

### 3.1.2 Manajemen Produk dan Stok

- Penambahan produk.
- Perubahan informasi produk.
- Penonaktifan produk.
- Pengelolaan foto, deskripsi, kategori, dan harga.
- Pengelolaan kombinasi varian produk (atribut sesuai kategori).
- Pengelolaan stok per kombinasi varian.
- Pengelolaan jenis penjualan produk (*Ready Stock* dan *Pre-order* tanpa batasan kuota).
- Pengaturan jendela periode dan catatan estimasi *Pre-order*.

### 3.1.3 Pelaporan Transaksi dan Dashboard Eksekutif

- Visualisasi omzet *(ditunda — fase berikutnya)*.
- Statistik jumlah item terjual *(ditunda — fase berikutnya)*.
- Rekapitulasi pesanan dan varian produksi dalam laporan Excel.
- Rekapitulasi berdasarkan periode kepengurusan *(ditunda — fase berikutnya)*.
- Ekspor laporan Excel (XLSX) 3 sheet (*Ringkasan Pemesanan*, *Rekap Varian*, *Detail Transaksi*) berbasis filter periode, cakupan status, dan jenis penjualan (font Aptos Narrow).

> **Catatan:** Ekspor laporan Excel (XLSX) 3 sheet berbasis filter periode sudah tersedia di panel admin (tombol unduh CSV dihapus dari UI), sedangkan dashboard visualisasi grafik omzet dan rekap periode kepengurusan masih dijadwalkan untuk fase berikutnya.

### 3.1.4 Transaksi dan Integrasi Pembayaran

- Pembuatan pesanan.
- Pembuatan invoice/tagihan pembayaran.
- Integrasi payment gateway Pakasir (*payment link*).
- Pembayaran melalui QRIS dan Virtual Account (via halaman Pakasir).
- Pembayaran transfer manual dengan unggah bukti dan konfirmasi admin.
- Penerimaan dan pemrosesan webhook pembayaran.
- Rekonsiliasi status transaksi Pakasir.
- Pembaruan status pembayaran.
- Pencatatan riwayat transaksi.
- Pembatalan otomatis pesanan yang tidak dibayar sampai batas waktu.
- Idempotensi checkout dan callback.

### 3.1.5 Distribusi dan Pengambilan Merchandise

- Pembuatan kode pengambilan unik global.
- Penampilan kode kepada pembeli (pickup).
- Pemeriksaan kode oleh admin.
- Konfirmasi penyelesaian proses serah terima merchandise.
- Layanan pengambilan khusus di counter (pickup-only; pengiriman delivery dan zona pengiriman dihapus).
- Pengaturan lokasi & jam operasional pengambilan oleh admin yang langsung tersinkron ke footer, checkout, dan detail pesanan.

### 3.1.6 Autentikasi dan RBAC

- Registrasi akun pembeli.
- Login pengguna (email/password + Google).
- Pembagian akses berdasarkan peran.
- Peran Super Admin dan Admin.
- Penunjukan admin dari akun terdaftar (oleh Super Admin).
- Pengelolaan akun admin (ubah role, hapus admin).
- Alih kepemilikan akun admin antarperiode.

## 3.2 Out of Scope

Hal-hal berikut tidak termasuk dalam ruang lingkup saat ini:

1. Pengiriman merchandise menggunakan jasa ekspedisi maupun jasa antar internal (delivery/zona ongkir) — **tidak termasuk** (hanya melayani pengambilan di counter).
2. Pembayaran tunai di tempat pengambilan.
3. Validasi identitas tambahan menggunakan KTP atau KTM.
4. ~~Fitur pembatalan pesanan secara manual oleh pembeli.~~ → **Kini diizinkan** selama status masih `pending_payment` (sebelum pembayaran).
5. ~~Skema *Pre-order* (kuota + periode) — ditunda.~~ → **Kini masuk scope** (*Pre-order* berbasis periode aktif tanpa batasan kuota).
6. Dashboard visualisasi grafik omzet — **ditunda** ke fase berikutnya (ekspor laporan XLSX 3 sheet sudah tersedia).
7. ~~Pembatalan pesanan setelah pembayaran (paid) — tidak diizinkan.~~ → **Kini diizinkan khusus oleh admin** pada status `paid` dan `processing` (dengan pengembalian stok *ready stock* secara atomik dan penonaktifan kode ambil); status `completed` tetap tidak dapat dibatalkan.
8. Pencatatan otomatis stok tambahan, modal, dan pengeluaran dalam laporan — **tidak termasuk**.
9. Pengembangan fitur baru di luar ruang lingkup tanpa persetujuan perubahan.

Pengambilan merchandise dilakukan secara langsung di counter melalui mekanisme validasi kode transaksi unik.

# 4. Product Goals dan Success Metrics

| ID | Tujuan | Indikator Keberhasilan |
|---|---|---|
| PG-01 | Menyediakan katalog terpusat | Katalog dapat diakses melalui desktop dan perangkat seluler |
| PG-02 | Mengotomatisasi pembayaran | Seluruh skenario callback valid dalam pengujian diproses sesuai aturan |
| PG-03 | Mencegah inkonsistensi stok | Setiap pembayaran berhasil hanya menghasilkan satu pengurangan stok |
| PG-04 | Mempermudah pelacakan transaksi | Pembeli dapat melihat status pesanan dan kode pengambilan |
| PG-05 | Menyediakan laporan penjualan | Ekspor laporan Excel (XLSX) 3 sheet dapat digunakan admin (dashboard visualisasi ditunda) |
| PG-06 | Menjaga kualitas produk | Persetujuan UAT minimal 90% |

Target teknis dan pengujian:

- Minimal 95% permintaan halaman utama selesai dalam waktu maksimal 3 detik pada kondisi normal dan pengujian 50 pengguna bersamaan, di luar waktu tunggu Pakasir.
- Minimal 80% dari sekurang-kurangnya lima peserta pengujian dapat menyelesaikan tugas utama tanpa bantuan.
- Skor System Usability Scale (SUS) minimal 68.
- Dalam 100 transaksi simulasi yang berhasil dibayar, setiap transaksi hanya menghasilkan satu pengurangan stok dan satu kode pengambilan.
- Seluruh endpoint administrasi menolak akses pengguna yang tidak memiliki kewenangan.
- Minimal 80% kode logika bisnis yang dapat diuji tercakup oleh automated unit test.

Target tersebut berasal dari rancangan kebutuhan nonfungsional ADPL dan sasaran proyek MANPRO. Target perlu disepakati kembali dalam proses validasi stakeholder.

# 5. User Requirements

## 5.1 Pembeli

| ID | User Requirement |
|---|---|
| UR-01 | Sebagai pembeli, saya ingin membuat akun agar dapat menggunakan fitur pemesanan. |
| UR-02 | Sebagai pembeli, saya ingin login agar dapat mengakses transaksi saya. |
| UR-03 | Sebagai pembeli, saya ingin melihat katalog merchandise agar dapat mengetahui produk yang tersedia. |
| UR-04 | Sebagai pembeli, saya ingin melihat detail dan kombinasi varian produk agar dapat memilih merchandise yang sesuai. |
| UR-05 | Sebagai pembeli, saya ingin menambahkan beberapa produk ke keranjang agar dapat melakukan pemesanan dalam satu transaksi. |
| UR-06 | Sebagai pembeli, saya ingin melakukan checkout agar memperoleh invoice pembayaran. |
| UR-07 | Sebagai pembeli, saya ingin membayar menggunakan Pakasir (QRIS/Virtual Account) atau transfer manual. |
| UR-08 | Sebagai pembeli, saya ingin melihat status pembayaran, pesanan, dan riwayat seluruh pesanan. |
| UR-09 | Sebagai pembeli, saya ingin mendapatkan kode pengambilan setelah pembayaran berhasil (pickup). |

## 5.2 Admin

| ID | User Requirement |
|---|---|
| UR-10 | Sebagai admin, saya ingin menambahkan produk agar katalog dapat diperbarui. |
| UR-11 | Sebagai admin, saya ingin mengubah informasi produk dan varian. |
| UR-12 | Sebagai admin, saya ingin mengatur stok setiap kombinasi varian. |
| UR-13 | Sebagai admin, saya ingin mengatur produk *Pre-order* beserta jendela periode aktif dan catatan estimasinya. |
| UR-14 | Sebagai admin, saya ingin melihat dan memeriksa pesanan (termasuk tanggal pemesanan dan tanggal pembayaran). |
| UR-15 | Sebagai admin, saya ingin memeriksa kode pengambilan agar penyerahan barang dapat divalidasi. |
| UR-16 | *(Ditunda)* Sebagai admin, saya ingin melihat dashboard visualisasi laporan penjualan dan omzet. |
| UR-17 | Sebagai admin, saya ingin mengekspor laporan transaksi 3 sheet dalam format Excel (XLSX) berdasarkan periode, status, dan jenis penjualan. |

## 5.3 Super Admin

| ID | User Requirement |
|---|---|
| UR-18 | Sebagai Super Admin, saya ingin mengelola akses administratif sistem (ubah role, hapus admin, setting toko). |
| UR-19 | Sebagai Super Admin, saya ingin melakukan alih kepemilikan akun admin untuk menjaga kesinambungan pengelolaan antarperiode kepengurusan. |

# 6. Functional Requirements

## 6.1 Registrasi dan Autentikasi

| ID | Requirement | Prioritas |
|---|---|---|
| FR-01 | Sistem menyediakan registrasi akun pembeli. | Must Have |
| FR-02 | Sistem menerima email, nama, dan password pada proses registrasi. | Must Have |
| FR-03 | Sistem menyediakan mekanisme login pengguna. | Must Have |
| FR-04 | Sistem membedakan hak akses Super Admin dan Admin. | Must Have (bertahap) |
| FR-05 | Sistem membatasi akses fitur administratif berdasarkan peran. | Must Have |
| FR-06 | Sistem mendukung pengelolaan dan alih kepemilikan akun admin. | Must Have (bertahap) |

Ketentuan yang telah ditetapkan (sesuai implementasi dan jawaban):
- Verifikasi email tersedia; checkout dapat mewajibkan email terverifikasi (toggle).
- Password minimal 8 karakter (tanpa syarat kelas karakter).
- Pemulihan akun tersedia melalui reset password (forgot/reset).
- Login Google (OAuth) tersedia.
- Refresh token single-use dan di-hash.
- **RBAC:** Super Admin dapat mengubah role (pembeli ↔ admin), menghapus akun admin, dan mengubah setting toko. Admin dapat mengubah setting toko dan mengelola operasional (produk, varian, stok, voucher, pesanan, pembayaran, pembatalan, pengambilan), tetapi **tidak** dapat mengubah role atau menghapus admin.
- Admin ditunjuk oleh Super Admin dari akun yang sudah terdaftar di sistem.
- Saat pergantian periode kepengurusan, Super Admin memicu alih kepemilikan dan role admin lama diturunkan.

## 6.2 Katalog Produk

| ID | Requirement | Prioritas |
|---|---|---|
| FR-07 | Sistem menampilkan katalog merchandise aktif. | Must Have |
| FR-08 | Sistem menampilkan nama, foto, deskripsi, kategori, harga, dan varian produk. | Must Have |
| FR-09 | Sistem menyediakan filter kategori produk. | Must Have |
| FR-10 | Sistem menampilkan ketersediaan setiap kombinasi varian. | Must Have |
| FR-11 | Sistem hanya mengizinkan pemesanan produk yang aktif dan tersedia sesuai aturan penjualan. | Must Have |

## 6.3 Manajemen Produk dan Inventaris

| ID | Requirement | Prioritas |
|---|---|---|
| FR-12 | Admin dapat menambahkan produk. | Must Have |
| FR-13 | Admin dapat mengubah informasi produk. | Must Have |
| FR-14 | Admin dapat mengelola varian dan kombinasi varian produk. | Must Have |
| FR-15 | Admin dapat mengelola stok setiap kombinasi varian. | Must Have |
| FR-16 | Admin dapat menonaktifkan produk tanpa menghapus riwayat transaksi. | Must Have |
| FR-17 | Sistem membedakan pengelolaan *Ready Stock* dan *Pre-order* (termasuk pencegahan keranjang campuran). | Must Have |
| FR-18 | Sistem menyediakan pengaturan periode aktif dan catatan estimasi *Pre-order* tanpa batasan kuota. | Must Have |

### Model inventaris

Stok dicatat berdasarkan kombinasi varian produk. Atribut varian yang didukung adalah **warna, ukuran, dan model**, tetapi **tidak semua kategori wajib memakai ketiganya** — sebagian kategori hanya memakai sebagian atribut (mis. stiker hanya warna, lanyard tanpa atribut).

Contoh:

| Produk | Warna | Ukuran | Model | Stok |
|---|---|---|---|---:|
| Workshirt | Hitam | S | Regular | 10 |
| Workshirt | Hitam | M | Regular | 15 |
| Workshirt | Putih | S | Oversized | 8 |
| Workshirt | Putih | M | Oversized | 12 |

Setiap kombinasi varian memiliki pencatatan persediaan tersendiri. Pemesanan pada satu kombinasi tidak boleh mengurangi stok kombinasi lain.

## 6.4 Keranjang dan Pemesanan

| ID | Requirement | Prioritas |
|---|---|---|
| FR-19 | Pembeli dapat menambahkan produk dan varian ke keranjang. | Must Have |
| FR-20 | Pembeli dapat mengubah kuantitas produk dalam keranjang. | Must Have |
| FR-21 | Pembeli dapat menghapus item dari keranjang. | Must Have |
| FR-22 | Sistem dapat menghitung subtotal dan total transaksi. | Must Have |
| FR-23 | Sistem memungkinkan beberapa item produk dalam satu transaksi. | Must Have |
| FR-24 | Sistem memvalidasi ketersediaan stok sebelum checkout. | Must Have |
| FR-25 | Sistem membuat pesanan dan invoice setelah checkout dikonfirmasi. | Must Have |

## 6.5 Pemeriksaan dan Pengurangan Stok

> **Perubahan dari versi 1.0:** model "reservasi stok saat checkout" **diganti** dengan "pemeriksaan + pengurangan stok saat konfirmasi pembayaran". Tidak ada reservasi stok; stok baru berkurang setelah pembayaran dikonfirmasi.

| ID | Requirement | Prioritas |
|---|---|---|
| FR-26 | Sistem memeriksa ketersediaan stok saat checkout untuk memberi peringatan dini. | Must Have |
| FR-27 | Sistem mengurangi stok secara atomik saat pembayaran dikonfirmasi. | Must Have |
| FR-28 | Sistem menolak konfirmasi pembayaran apabila stok tidak mencukupi (menyebutkan SKU yang kurang). | Must Have |
| FR-29 | Sistem mengizinkan admin membatalkan pesanan `pending_payment`, `paid`, dan `processing` (mengembalikan stok *ready stock* secara atomik dan menonaktifkan kode ambil bila sudah dibayar; `completed` tidak dapat dibatalkan). | Must Have |
| FR-30 | Sistem menjaga konsistensi stok pada transaksi bersamaan (transaksi database + guard `stock >= quantity`). | Must Have |

## 6.6 Pembayaran

| ID | Requirement | Prioritas |
|---|---|---|
| FR-31 | Sistem mengintegrasikan pembayaran melalui Pakasir (*payment link*). | Must Have |
| FR-32 | Sistem menyediakan pembayaran QRIS/Virtual Account (via halaman Pakasir) dan transfer manual. | Must Have |
| FR-33 | Sistem membuat invoice untuk setiap pesanan. | Must Have |
| FR-34 | Sistem mencatat status pembayaran berdasarkan notifikasi Pakasir atau konfirmasi admin. | Must Have |
| FR-35 | Sistem memverifikasi identitas pesanan, nominal, dan status transaksi pada callback. | Must Have |
| FR-36 | Sistem menangani callback berulang secara idempoten. | Must Have |
| FR-37 | Sistem membatalkan pesanan secara otomatis apabila tidak dibayar dalam batas waktu (default 24 jam, konfigurabel). | Must Have |
| FR-38 | Sistem melepaskan pesanan yang kedaluwarsa (tidak ada stok yang di-hold). | Must Have |
| FR-39 | Sistem hanya menerbitkan kode pengambilan setelah pembayaran berhasil diverifikasi. | Must Have |
| FR-40 | Sistem menyediakan pembayaran transfer manual/QRIS dengan pratinjau bukti, tombol kirim bukti pembayaran, dan indikator status verifikasi admin. | Must Have |

## 6.7 Pelacakan Pesanan dan Pengambilan

| ID | Requirement | Prioritas |
|---|---|---|
| FR-41 | Sistem menyediakan informasi status pesanan dan riwayat seluruh pesanan bagi pembeli (dengan filter status). | Must Have |
| FR-42 | Sistem menghasilkan kode pengambilan **unik global** (format 6 karakter) setelah pembayaran berhasil, khusus pesanan pickup. | Must Have |
| FR-43 | Sistem menampilkan kode pengambilan kepada pembeli. | Must Have |
| FR-44 | Admin dapat memeriksa kode pengambilan. | Must Have |
| FR-45 | Sistem mencegah penggunaan kode pengambilan yang sama untuk menyelesaikan lebih dari satu serah terima. | Must Have |
| FR-46 | Sistem mencatat penyelesaian pengambilan merchandise secara atomik pada status `paid` maupun `processing` (dengan normalisasi input nomor pesanan dan kode ambil). | Must Have |

Status pesanan (sesuai implementasi): `pending_payment` → `paid` → `processing` → `completed`, plus `cancelled`.

## 6.8 Dashboard dan Pelaporan

| ID | Requirement | Prioritas |
|---|---|---|
| FR-47 | Sistem menyediakan dashboard visualisasi administratif. | Ditunda |
| FR-48 | Sistem menampilkan statistik omzet pada dashboard. | Ditunda |
| FR-49 | Sistem menampilkan jumlah item terjual pada dashboard. | Ditunda |
| FR-50 | Sistem menampilkan rekapitulasi pesanan dan varian produksi dalam laporan Excel. | Must Have |
| FR-51 | Sistem mendukung rekapitulasi berdasarkan periode kepengurusan. | Ditunda |
| FR-52 | Sistem menyediakan ekspor laporan Excel (XLSX) 3 sheet berdasarkan periode, cakupan status, dan jenis penjualan. | Must Have |
| FR-53 | Sistem memfokuskan unduhan laporan UI admin ke format Excel (XLSX) tanpa tombol unduh CSV. | Must Have |

Definisi yang telah ditetapkan:
- **Realisasi pendapatan** pada laporan Excel mendukung cakupan `paid_all` (`paid`, `processing`, `completed`) dan `completed`, difilter berbasis `paid_at` (cash basis).
- Total pendapatan dihitung dari subtotal barang dikurangi diskon (ditambah ongkir legacy/biaya gateway bila ada).
- Laporan **tidak** mencakup stok tambahan, modal, dan pengeluaran.

# 7. Business Rules

| ID | Aturan Bisnis |
|---|---|
| BR-01 | Pembeli harus memiliki akun untuk melakukan pemesanan. |
| BR-02 | Pembeli melakukan pemesanan melalui keranjang dan checkout. |
| BR-03 | Satu transaksi dapat berisi beberapa item produk. |
| BR-04 | Produk yang dapat dipesan harus aktif dan memenuhi aturan ketersediaan. |
| BR-05 | Stok dicatat per kombinasi varian (atribut sesuai kategori). |
| BR-06 | Stok tidak di-hold saat checkout; stok hanya diperiksa saat checkout. |
| BR-07 | Stok berkurang secara atomik saat pembayaran dikonfirmasi (Pakasir callback atau konfirmasi admin). |
| BR-08 | Jika stok tidak mencukupi saat konfirmasi pembayaran, konfirmasi ditolak. |
| BR-09 | Pembeli memiliki batas waktu (default 24 jam, konfigurabel) sejak pesanan dibuat untuk menyelesaikan pembayaran. |
| BR-10 | Pesanan yang tidak dibayar sampai batas waktu akan dibatalkan secara otomatis. |
| BR-11 | Status pembayaran ditentukan berdasarkan hasil verifikasi Pakasir atau konfirmasi admin, bukan berdasarkan klaim pembeli. |
| BR-12 | Callback pembayaran berulang tidak boleh memproses pembayaran atau pengurangan stok lebih dari satu kali. |
| BR-13 | Kode pengambilan hanya diterbitkan setelah pembayaran berhasil diverifikasi. |
| BR-14 | Kode pengambilan bersifat **unik global** dan hanya dapat digunakan untuk satu kali penyelesaian serah terima. |
| BR-15 | Pengambilan merchandise hanya dilakukan langsung di counter (pickup-only, tanpa layanan pengiriman/delivery). |
| BR-16 | Produk yang tidak lagi dijual dinonaktifkan agar riwayat transaksi tetap terjaga. |
| BR-17 | Hak akses administratif diberikan sesuai peran pengguna. |
| BR-18 | Pembeli hanya dapat membatalkan pesanan sendiri sebelum pembayaran (status `pending_payment`). |
| BR-19 | Admin dapat membatalkan pesanan pada status `pending_payment`, `paid`, maupun `processing` dengan alasan wajib (mengembalikan stok *ready stock* secara atomik, menonaktifkan kode ambil, dan dana ditangani manual oleh admin/refund); status `completed` tidak dapat dibatalkan. |
| BR-20 | Lokasi dan jam operasional pengambilan dapat diatur oleh admin dan langsung tampil di footer, halaman checkout, serta detail pesanan. |
| BR-21 | Pesanan yang kedaluwarsa namun tetap menerima pembayaran dibiarkan dibatalkan; dana ditangani manual oleh admin (refund). Kebijakan ini dapat berubah di kemudian hari. |

# 8. User Flow

## 8.1 Alur Registrasi

1. Pembeli membuka halaman registrasi.
2. Pembeli memasukkan email, nama, dan password (atau login dengan Google).
3. Sistem memvalidasi data registrasi.
4. Sistem menyimpan akun pembeli dan mengirim link verifikasi email.
5. Pembeli memverifikasi email.
6. Pembeli dapat login ke sistem.

## 8.2 Alur Pemesanan dan Pembayaran

1. Pembeli login.
2. Pembeli membuka katalog merchandise.
3. Pembeli memilih produk, varian, dan kuantitas.
4. Pembeli menambahkan item ke keranjang.
5. Pembeli memeriksa isi keranjang.
6. Pembeli melakukan checkout.
7. Sistem memvalidasi ketersediaan stok (peringatan dini, tanpa menahan stok).
8. Sistem membuat pesanan dan menetapkan batas pembayaran (default 24 jam).
9. Pembeli memilih metode pembayaran: Pakasir (payment link) atau transfer manual.
10. Jika Pakasir: sistem membuat tagihan dan mengarahkan pembeli ke halaman pembayaran; jika manual: pembeli memilih foto bukti pembayaran, memeriksa pratinjau, lalu menekan tombol kirim bukti pembayaran.
11. Pakasir mengirimkan callback (untuk gateway) atau admin mengonfirmasi bukti transfer (untuk manual).
12. Sistem memverifikasi callback (identitas, nominal, status) secara idempoten.
13. Saat pembayaran dikonfirmasi, sistem mengurangi stok secara atomik (menolak bila stok kurang) dan menerbitkan kode pengambilan (untuk pickup).
14. Jika pembayaran tidak diterima sampai batas waktu, sistem membatalkan pesanan secara otomatis.

## 8.3 Alur Pengambilan Merchandise (Pickup)

1. Pembeli datang ke lokasi pengambilan merchandise (dapat diatur oleh admin).
2. Pembeli menunjukkan kode pengambilan.
3. Admin membuka data pesanan dan memeriksa kode.
4. Sistem memverifikasi validitas kode dan status pesanan (`paid` atau `processing`) secara atomik dengan normalisasi huruf besar dan spasi.
5. Jika valid, admin menyerahkan merchandise.
6. Admin mengonfirmasi proses serah terima.
7. Sistem mencatat bahwa pesanan telah selesai diambil.

Tidak diperlukan validasi identitas tambahan menggunakan KTP atau KTM.

## 8.4 Alur Pengelolaan Produk

1. Admin login.
2. Admin membuka halaman manajemen produk.
3. Admin menambahkan atau memilih produk.
4. Admin mengatur informasi produk.
5. Admin mengatur kombinasi varian (atribut sesuai kategori).
6. Admin mengatur harga dan stok.
7. Admin menyimpan perubahan.
8. Sistem memperbarui informasi katalog.

## 8.5 Alur Pelaporan

1. Admin login.
2. Admin membuka halaman Pesanan dan menekan tombol Buat Laporan (dashboard visualisasi belum tersedia).
3. Admin memilih rentang tanggal (atau preset periode aktif), cakupan status (`paid_all`, `completed`, `pending_payment`, `all`), dan jenis penjualan (*Ready Stock*/*Pre-order*).
4. Sistem menyaring transaksi dan menyusun 3 sheet (*Ringkasan Pemesanan*, *Rekap Varian*, *Detail Transaksi*).
5. Sistem menghitung rekonsiliasi keuangan serta rekap produksi per varian.
6. Admin mengunduh berkas laporan dalam format Excel (XLSX).

# 9. Non-Functional Requirements

| ID | Kategori | Requirement |
|---|---|---|
| NFR-01 | Performance | Minimal 95% permintaan halaman utama selesai dalam ≤ 3 detik pada kondisi normal dan 50 pengguna bersamaan, tidak termasuk waktu tunggu Pakasir. |
| NFR-02 | Usability | Minimal 80% dari sekurang-kurangnya lima peserta dapat menyelesaikan registrasi, pemesanan, dan melihat kode pengambilan tanpa bantuan. |
| NFR-03 | Usability | Skor SUS minimal 68. |
| NFR-04 | Reliability | Dalam 100 transaksi simulasi berhasil, setiap transaksi hanya menghasilkan satu pengurangan stok dan satu kode pengambilan. |
| NFR-05 | Security | Seluruh endpoint administrasi menolak akses pengguna yang tidak berwenang. |
| NFR-06 | Compatibility | Fungsi utama berjalan pada versi stabil terkini Chrome, Firefox, dan Edge. |
| NFR-07 | Responsive Design | Sistem mendukung viewport 360 px, 768 px, dan 1366 px tanpa kehilangan fungsi utama. |
| NFR-08 | Maintainability | Minimal 80% logika bisnis yang dapat diuji tercakup oleh automated unit test. |
| NFR-09 | Maintainability | Seluruh pengujian yang diwajibkan harus lulus sebelum rilis. |
| NFR-10 | Security | API key, JWT secret, dan kredensial database tidak disimpan langsung dalam source code. |
| NFR-11 | Security | Komunikasi aplikasi menggunakan HTTPS. |
| NFR-12 | Reliability | Pemrosesan pembayaran harus memverifikasi identitas pesanan, nominal, dan status transaksi serta menangani callback berulang secara idempoten. |

# 10. Data Requirements

Data utama yang dikelola SIMBA meliputi:

| Entitas | Informasi Utama |
|---|---|
| User | ID, email, nama, password hash, googleId, role, status verifikasi email, status nonaktif |
| Product | ID, nama, deskripsi, kategori, foto, status, jenis penjualan (*ready_stock*/*preorder*), jendela & catatan *Pre-order* |
| Product Variant | ID produk, sku, warna, ukuran, model, harga, stok |
| Cart | User, item produk, kuantitas |
| Order | ID pesanan, pembeli, total, voucher, biaya gateway, waktu dibuat, waktu dibayar, batas pembayaran, status pesanan, bukti transfer, waktu unggah bukti, referensi pembayaran, kode pengambilan (unik global) |
| Order Item | Pesanan, produk, varian, jenis penjualan, kuantitas, harga saat transaksi |
| Delivery Zone *(tidak digunakan)* | Tabel dipertahankan dorman demi integritas data historis; seluruh endpoint dan UI pengiriman telah dihapus |
| Voucher | Kode, jenis diskon (persen/nominal), minimal subtotal, batas pakai, masa berlaku |
| Idempotency Key | User, kunci, id pesanan, kedaluwarsa |
| Email Verification Token | User, hash token, status pakai, kedaluwarsa |
| Password Reset Token | User, hash token, status pakai, kedaluwarsa |
| Refresh Token | User, hash token, status pakai |
| Store Setting | Kunci, nilai (termasuk lokasi & jam operasional pengambilan) |
| Board Period *(direncanakan)* | Nama periode kepengurusan, tanggal atau rentang periode |
| Admin Ownership *(direncanakan)* | Informasi kepemilikan atau pengelolaan akun administratif |
| Activity Log *(direncanakan)* | Pengguna, aktivitas, waktu, dan informasi relevan |

> **Catatan:**
> - Entitas `Payment` dan `Pickup Code` pada versi 1.0 diimplementasikan sebagai kolom pada tabel `Order`, bukan tabel terpisah.
> - Entitas `Stock Reservation` dihapus karena model reservasi tidak digunakan.
> - Arsip periode kepengurusan untuk saat ini dikelola secara manual; entitas `Board Period` hanya diperlukan ketika dashboard pelaporan (rekapitulasi per periode, FR-51) dibangun.

# 11. Acceptance Criteria

Produk dapat dinyatakan memenuhi kebutuhan MVP apabila kriteria berikut terpenuhi:

1. Pembeli dapat melakukan registrasi menggunakan email, nama, dan password.
2. Pembeli dapat login dan mengakses katalog.
3. Pembeli dapat melihat produk, varian, harga, dan ketersediaannya.
4. Pembeli dapat memasukkan beberapa item ke keranjang dan melakukan checkout dalam satu transaksi.
5. Sistem dapat membuat invoice/tagihan pembayaran melalui Pakasir atau instruksi transfer manual.
6. Sistem menyediakan metode pembayaran QRIS/Virtual Account (via Pakasir) dan transfer manual.
7. Sistem menetapkan batas pembayaran (default 24 jam, konfigurabel).
8. Pesanan yang kedaluwarsa dibatalkan secara otomatis.
9. Sistem dapat menangani pembayaran berhasil dan callback berulang tanpa duplikasi pemrosesan.
10. Sistem mengurangi stok secara konsisten dan atomik saat pembayaran dikonfirmasi, termasuk ketika beberapa pembeli membayar bersamaan.
11. Pembayaran berhasil menghasilkan satu kode pengambilan unik global (untuk pickup).
12. Admin dapat memeriksa kode dan menyelesaikan serah terima merchandise.
13. Admin dapat mengelola produk, varian, stok, serta produk *Pre-order* beserta jendela periode aktifnya.
14. *(Ditunda)* Dashboard visualisasi menampilkan grafik omzet, jumlah item terjual, dan rekap pesanan.
15. Admin dapat mengekspor laporan transaksi 3 sheet dalam format Excel (XLSX) berdasarkan periode, status, dan jenis penjualan.
16. Sistem menerapkan RBAC: Super Admin (ubah role, hapus admin, setting toko) dan Admin (operasional + setting toko).
17. Seluruh kebutuhan nonfungsional yang ditetapkan telah diuji sesuai kriteria verifikasinya.

# 12. Technical Constraints

Stack teknologi:

| Komponen | Teknologi |
|---|---|
| Frontend | React + TypeScript (Vite) |
| Backend | NestJS + TypeScript |
| Runtime/Package manager | Bun |
| Database | PostgreSQL |
| ORM | Drizzle ORM |
| API | REST API |
| Payment Gateway | Pakasir (*payment link*) + transfer manual |
| Authentication | JWT (access + refresh single-use) |
| Authorization | RBAC |
| Reverse Proxy | Nginx *(belum ada konfigurasi di repo)* |
| Containerization | Docker dan Docker Compose |
| Operating System | Ubuntu Server LTS |
| API Documentation | Scalar |
| Monitoring dan Logging | OpenObserve + OpenTelemetry |
| Version Control | Git dan GitHub |

Arsitektur menggunakan frontend dan backend yang terpisah. Backend mengelola logika bisnis, autentikasi, otorisasi, transaksi, integrasi pembayaran, serta akses basis data.

Implementasi transaksi database diperlukan untuk menjaga konsistensi pesanan dan stok (pengurangan stok atomik saat konfirmasi pembayaran). Webhook pembayaran harus diverifikasi dan diproses secara idempoten.

# 13. Risks, Assumptions, and Dependencies

## 13.1 Risks

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Callback pembayaran terlambat | Status pembayaran tidak sinkron | Verifikasi status transaksi melalui mekanisme Pakasir (rekonsiliasi) |
| Callback duplikat | Pengurangan stok atau pembuatan kode berulang | Idempotency dan constraint database |
| Pembayaran bersamaan | Overselling | Pengurangan stok atomik (`stock >= quantity`) dalam transaksi database |
| Pembayaran setelah kedaluwarsa | Ketidaksesuaian status pesanan dan pembayaran | Pesanan tetap dibatalkan; dana ditangani manual oleh admin (refund) |
| Perubahan pengurus | Hilangnya kesinambungan akses | Alih kepemilikan oleh Super Admin (role admin lama diturunkan) |
| Kegagalan layanan eksternal | Pembayaran terganggu | Penanganan kegagalan komunikasi dan pemeriksaan status transaksi |

## 13.2 Assumptions

1. Pembeli menggunakan akun terdaftar untuk melakukan transaksi.
2. Pakasir menjadi layanan eksternal untuk pembuatan tagihan dan verifikasi pembayaran.
3. Admin bertanggung jawab atas kebenaran informasi produk dan stok awal.
4. Pengambilan merchandise dilakukan secara langsung di counter BEM FT (pickup-only).
5. Periode kepengurusan menjadi salah satu dasar pengelompokan arsip dan laporan.
6. Admin dan Super Admin merupakan dua tingkat peran administratif utama.

## 13.3 Dependencies

1. Ketersediaan layanan API dan webhook Pakasir.
2. Ketersediaan infrastruktur server, domain, dan HTTPS.
3. Ketersediaan data produk dan stok dari Departemen Ekonomi Kreatif BEM FT.
4. Ketersediaan stakeholder untuk validasi kebutuhan dan UAT.
5. Ketersediaan informasi periode kepengurusan untuk kebutuhan pengarsipan.

# 14. Open Questions dan Keputusan yang Masih Dibutuhkan

| ID | Status |
|---|---|
| OQ-01 / OQ-02 | **Ditetapkan** — matriks izin Super Admin vs Admin (lihat §2.1 C) |
| OQ-03 | **Ditetapkan** — verifikasi email tersedia (toggle) |
| OQ-04 | **Ditetapkan** — password ≥ 8 karakter; reset password tersedia |
| OQ-05 | **Ditetapkan** — varian: warna, ukuran, model (sebagian kategori hanya memakai sebagian atribut) |
| OQ-06 / OQ-07 / OQ-11 | **Ditetapkan** — *Pre-order* berbasis periode aktif tanpa batasan kuota, tanpa pemotongan stok gudang, dan tanpa keranjang campuran |
| OQ-08 | **Ditetapkan** — pesanan tetap dibatalkan; dana ditangani manual oleh admin (refund). Kebijakan dapat berubah nanti |
| OQ-09 | **Ditetapkan** — rekonsiliasi `reconcileGateway` dianggap cukup |
| OQ-10 | **Ditetapkan** — pembeli dapat melihat riwayat seluruh pesanan, dengan filter status |
| OQ-12 | **Ditetapkan** — lokasi & jam operasional pengambilan dapat diatur admin dan tampil di footer, checkout, serta detail pesanan |
| OQ-13 | **Ditetapkan** — laporan Excel mendukung cakupan `paid_all` dan `completed` berbasis `paid_at`, dengan ringkasan keuangan serta rekap varian |
| OQ-14 | **Ditetapkan** — laporan tidak mencakup stok tambahan, modal, dan pengeluaran |
| OQ-15 | **Ditetapkan** — `Board Period` ditunda bersama dashboard; arsip periode dikelola manual untuk saat ini |

# 15. MVP Definition

MVP SIMBA mencakup:

1. Frontend katalog, keranjang, checkout, pembayaran, dan pelacakan pesanan.
2. Manajemen produk, varian, dan stok.
3. Transaksi, invoice, integrasi Pakasir (*payment link*), transfer manual, webhook, dan riwayat pembayaran.
4. Validasi pengambilan merchandise di counter menggunakan kode transaksi unik global (mendukung status `paid` dan `processing`).
5. Autentikasi (email/password + Google, verifikasi email, reset password), voucher, laporan Excel 3 sheet, dan RBAC (Super Admin + Admin).

Ditunda (fase berikutnya):
- *Pre-order* berbasis kuota terbatas (skema *Pre-order* berbasis periode aktif tanpa kuota sudah tersedia).
- Dashboard visualisasi grafik omzet, item terjual, dan rekap pesanan per periode kepengurusan (ekspor laporan XLSX 3 sheet sudah tersedia).

Aturan batas pembayaran (default 24 jam), pengurangan stok saat konfirmasi pembayaran, pembatalan mandiri pembeli hanya sebelum pembayaran (sedangkan admin dapat membatalkan hingga status `processing` dengan pengembalian stok otomatis), dan kode pengambilan unik global termasuk baseline MVP.

Fitur di luar modul tersebut tidak otomatis menjadi bagian MVP dan harus melalui proses pengendalian perubahan.

---

**Akhir Dokumen PRD SIMBA — Versi 1.4 (Final)**
