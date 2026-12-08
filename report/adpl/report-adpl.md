# Dokumen Desain Perangkat Lunak

## SIMBA — Sistem Informasi Merchandise BEM FT UNESA

**Analisis dan Desain Perangkat Lunak · Kelompok 5 · 2026**  
Helmy Luqmanulhakim (22051204014) dan Galang Krisna Pramudya (23051204134)  
Dosen pengampu Martini Dwi Endah Susanti, S.Kom., M.Kom.  
S1 Teknik Informatika, Fakultas Teknik, Universitas Negeri Surabaya

## 1. Masalah, tujuan dan ruang lingkup

Divisi Ekonomi Kreatif (Ekraf) mengumpulkan pesanan melalui Google Forms atau WhatsApp. Bukti transfer, rekap produksi vendor, dan pemberitahuan ambil berada di media yang berbeda. Saat pembeli datang ke Gedung FT, petugas perlu mengetahui tiga hal sekaligus: barang yang dipesan, apakah sudah lunas, dan apakah barang pernah diserahkan.

SIMBA menghubungkan pilihan varian, invoice, pembayaran, dan serah terima dalam satu pesanan. Pembeli menggunakan katalog dan riwayat pesanan. Admin Ekraf mengurus persediaan, memeriksa pembayaran manual, menyerahkan barang, dan mengekspor transaksi. Super Admin mengatur hak administratif. Pakasir tercantum sebagai penyedia eksternal dalam kebutuhan UTS. Produksi oleh vendor, pengiriman ke alamat, dan penyelesaian pengembalian dana berada di luar alur sistem.

## 2. Elisitasi dan validasi

Menurut laporan UTS, wawancara dengan perwakilan Ekraf berlangsung melalui Google Meet pada 28 September 2026 pukul 13.00 WIB selama sekitar 60 menit. Studi dokumen pada 5 Oktober menelaah data produk dan laporan keuangan. Rekap memuat informasi agregat, sedangkan serah terima memerlukan status per invoice. Perbedaan ini mendasari penyimpanan rincian transaksi dan penyajian rekap terpisah.

| Fokus instrumen | Informasi yang dicari | Bukti dan implikasi |
|---|---|---|
| Wawancara alur pemesanan | Bagaimana pembeli memilih produk dan mengetahui waktu ambil? | Catatan UTS §4.4 dan Gambar 4.1 mendasari katalog, pesanan, dan pengambilan. |
| Wawancara pembayaran dan akses | Siapa yang memastikan pelunasan dan siapa yang memberi akses admin? | Klarifikasi UTS mendasari kode sesudah pembayaran dan penunjukan admin dari akun terdaftar. |
| Ekstraksi data produk | Kolom mana yang membedakan pilihan pembeli? | Gambar 4.3 memuat data produk. Model memisahkan produk dan varian. |
| Ekstraksi rekap | Apakah rekap agregat dapat menunjukkan pembayaran tiap pembeli? | Gambar 4.2 dan analisis UTS mendasari riwayat per pesanan dan rekap produksi. |

Pertanyaan di atas merangkum fokus instrumen dari catatan UTS. Bukti wawancara, cuplikan dokumen, tabel VAL-01–11, dan lembar persetujuan 22 Oktober atas nama Muhammad Fazattaqwa tersedia dalam [arsip analisis UTS](UTS%20-%20ADPL-C.md). Tabel UTS mencatat persetujuan untuk akun, katalog, Pakasir, dan kode ambil. Periode PO, stok, pengelolaan produk, transaksi, akses, dan target mutu masih memerlukan konfirmasi. Lembar tersebut merujuk pada kebutuhan UTS. Persetujuan revisi Desember dan hasil UAT belum terdokumentasi.

### Perubahan analisis sejak UTS

| Persoalan pada rancangan awal | Keputusan pada implementasi | Alasan dan pokok validasi ulang |
|---|---|---|
| Seluruh penjualan diasosiasikan dengan PO | Produk siap jual memakai stok per SKU. PO memakai periode per produk dan menerima pesanan saat stok nol. | Rekap produksi PO dan persediaan gudang mempunyai arti berbeda. Checkout keranjang campuran ditolak. |
| Pembayaran berpusat pada Pakasir | Pembeli dapat mengirim bukti transfer manual/QRIS. Admin mengonfirmasi pelunasan. | Unggahan sendiri belum mengubah status menjadi lunas. |
| Pembatalan ditinggalkan terbuka | Pembeli dapat membatalkan sebelum lunas. Admin dapat membatalkan sebelum selesai, dengan pemulihan stok siap jual jika sudah dibayar. | Bukti dan tanggal pembayaran dipertahankan untuk penanganan refund di luar sistem. |
| Menghapus barang berisiko menghilangkan jejak | Admin dapat mengarsipkan produk. Baris pesanan menyimpan salinan nama, SKU, harga, dan jenis penjualan. | Riwayat tetap dapat dibaca setelah perubahan katalog. |
| Rekap dan visualisasi disatukan | Ekspor Excel tersedia. Grafik omzet dan rekap per kepengurusan ditunda. | Laporan penjualan menghitung transaksi sesuai cakupan dan tanggal pembayaran. Modal dan pengeluaran berasal dari proses lain. |

### Status integrasi pembayaran

Lingkup aktif mencakup transfer bank dan QRIS manual. Admin memeriksa bukti sebelum mengonfirmasi pesanan. Integrasi Pakasir yang tercantum pada UTS telah dihapus dalam riwayat Git (3a10b74). Checklist pembayaran kini mengikuti implementasi. [Layanan checkout](../../server/src/features/orders/orders.service.ts)

## 3. Spesifikasi kebutuhan

Nomor KF-01–18 meneruskan UTS. KF-19–21 menamai perluasan yang dapat ditelusuri pada PRD dan implementasi. Kolom modul mengacu pada lingkup KAK MANPRO. Prioritas Must diperlukan untuk alur transaksi atau kendalinya, sedangkan Should mendukung operasi. Prioritas tambahan merupakan usulan untuk revisi ini.

| ID | Kebutuhan | Aktor | MoSCoW | Sumber | Modul KAK | Rujukan FR |
| --- | --- | --- | --- | --- | --- | --- |
| KF-01 | Registrasi akun pembeli | Pembeli | Must | Klarifikasi | Akun | 01–02 |
| KF-02 | Autentikasi dan sesi | Pembeli, Admin, Super Admin | Must | Analisis | Akun | 03 |
| KF-03 | Katalog dan detail varian | Pembeli | Must | Wawancara dan data produk | Katalog | 07–10 |
| KF-04 | Keranjang, pilihan varian dan checkout | Pembeli | Must | Wawancara dan data produk | Pesanan | 19–26 |
| KF-05 | Pemesanan pre-order dalam periode aktif | Pembeli | Must | Klarifikasi | Pesanan | 11, 17–18 |
| KF-06 | Pengaturan periode dan estimasi pre-order | Admin | Should | Analisis | Katalog | 17–18 |
| KF-07 | Pembayaran transfer bank atau QRIS manual | Pembeli | Must | Wawancara dan PRD | Pembayaran | 32–33, 40 |
| KF-08 | Verifikasi dan pencatatan pembayaran | Admin | Must | Wawancara dan klarifikasi | Pembayaran | 34 |
| KF-09 | Penerbitan dan tampilan kode ambil | Pembeli | Must | Wawancara dan klarifikasi | Pengambilan | 39, 42–43 |
| KF-10 | Penambahan produk | Admin | Must | Wawancara | Katalog | 12 |
| KF-11 | Perubahan produk, varian dan stok | Admin | Must | Wawancara dan klarifikasi | Katalog | 13–15 |
| KF-12 | Pengurangan stok siap jual saat lunas | Admin | Must | Klarifikasi | Pembayaran | 26–28, 30 |
| KF-13 | Pemeriksaan pesanan | Admin | Must | Wawancara | Pesanan | 41, 44 |
| KF-14 | Pengarsipan produk | Admin | Must | Wawancara dan revisi UTS | Katalog | 16 |
| KF-15 | Penunjukan admin dari akun terdaftar | Super Admin | Must | Wawancara dan klarifikasi | Akun | 04, 06 (sebagian) |
| KF-16 | Riwayat transaksi dan status pembayaran | Pembeli, Admin | Must | Wawancara dan laporan keuangan | Pesanan | 25, 34, 41 |
| KF-17 | Verifikasi penyerahan sekali per pesanan | Admin | Should | Wawancara dan analisis | Pengambilan | 44–46 |
| KF-18 | Pembatasan akses administratif | Admin, Super Admin | Must | Analisis | Akun | 04–05 |
| KF-19 | Pembatalan dan kedaluwarsa pesanan | Pembeli, Admin | Must | PRD dan kode | Pesanan | 29, 37–38 |
| KF-20 | Ekspor rekap Excel tiga lembar | Admin | Should | PRD dan kode | Pelaporan | 50, 52–53 |
| KF-21 | Pengaturan lokasi dan jam pengambilan | Admin | Should | PRD dan kode | Pengambilan | Pengaturan toko |

### Target mutu berdasarkan ISO/IEC 25010

| ID | Karakteristik | Target penerimaan | Cara ukur |
| --- | --- | --- | --- |
| KNF-01 | *Performance Efficiency* | Pada kondisi normal dan beban uji 50 pengguna bersamaan, minimal 95% permintaan halaman utama selesai dalam ≤ 3 detik. | Pengujian beban dan pencatatan waktu respons. |
| KNF-02 | *Usability / Interaction Capability* | Minimal 80% dari sekurang-kurangnya 5 peserta uji dapat menyelesaikan tugas utama—registrasi, pemesanan, dan melihat kode pengambilan—tanpa bantuan dengan skor SUS minimal 68\. | Usability testing dan kuesioner SUS. |
| KNF-03 | *Reliability* | Pada pengujian 100 transaksi simulasi yang menerima konfirmasi pembayaran berhasil, setiap transaksi hanya menghasilkan satu pengurangan stok untuk produk ready stock (nol untuk pre-order) dan satu kode pengambilan yang terkait dengan pesanan tersebut. | Pengujian integrasi pembayaran dan konsistensi data. |
| KNF-04 | *Security* | Seluruh endpoint administrasi menolak akses pengguna yang tidak berwenang. Pengujian seluruh skenario akses tanpa hak tidak boleh menemukan akses yang berhasil. | Pengujian otorisasi untuk setiap peran dan endpoint. |
| KNF-05 | *Compatibility / Flexibility* | Seluruh fungsi utama dapat digunakan pada versi stabil terkini Chrome, Firefox, dan Edge saat pengujian, serta pada lebar viewport 360 px, 768 px, dan 1366 px tanpa kehilangan fungsi utama. | Pengujian lintas browser dan ukuran layar. |
| KNF-06 | *Maintainability* | Minimal 80% dari unit kode logika bisnis yang dapat diuji tercakup oleh automated unit test, dengan seluruh pengujian yang diwajibkan lulus sebelum rilis. | Laporan cakupan pengujian dan hasil pipeline pengujian. |

## 4. Use case dan navigasi

Diagram menggunakan oval untuk tujuan pengguna dan bingkai untuk batas SIMBA. Akun dibutuhkan saat bertransaksi. Katalog dapat dibaca pengunjung. Penjadwal internal mengevaluasi pesanan tertunggak setiap 15 menit menggunakan batas pembayaran dari pengaturan toko.


```mermaid
flowchart LR
P[Pembeli]
A[Admin]
S[Super Admin]
subgraph SIMBA
U1(["UC-01 Registrasi"])
U2(["UC-02 Login"])
U3(["UC-03 Melihat katalog"])
U4(["UC-04 Checkout"])
U5(["UC-05 Melunasi pesanan"])
U6(["UC-06 Mengelola katalog"])
U7(["UC-07 Mengatur periode PO"])
U8(["UC-08 Memverifikasi pengambilan"])
U9(["UC-09 Mengelola hak akses"])
U10(["UC-10 Membatalkan pesanan"])
U11(["UC-11 Mengunduh laporan"])
U12(["UC-12 Mengubah informasi konter"])
end
S -.->|mewarisi akses| A
P --- U1
P --- U2
A --- U2
S --- U2
P --- U3
P --- U4
P --- U5
A --- U5
A --- U6
A --- U7
A --- U8
S --- U9
P --- U10
A --- U10
A --- U11
A --- U12
```


### UC-01 · Registrasi

**Pembeli** · KF-01

| Tahap | Spesifikasi |
| --- | --- |
| Prakondisi | Email dapat digunakan |
| Alur normal | Isi nama, email, kata sandi lalu kirim |
| Alternatif atau eksepsi | Input tidak sah ditolak |
| Pascakondisi | Akun dan sesi terbentuk |

### UC-02 · Login

**Pembeli, Admin, Super Admin** · KF-02

| Tahap | Spesifikasi |
| --- | --- |
| Prakondisi | Akun aktif |
| Alur normal | Masukkan kredensial atau gunakan Google bila dikonfigurasi |
| Alternatif atau eksepsi | Kredensial salah atau akun dinonaktifkan ditolak |
| Pascakondisi | Sesi mengikuti peran akun |

### UC-03 · Melihat katalog

**Pembeli** · KF-03

| Tahap | Spesifikasi |
| --- | --- |
| Prakondisi | Toko memiliki katalog publik |
| Alur normal | Cari atau filter kategori, buka detail, pilih kombinasi varian |
| Alternatif atau eksepsi | Varian siap jual habis tidak dapat dipesan |
| Pascakondisi | Pilihan varian siap dimasukkan ke keranjang |

### UC-04 · Checkout

**Pembeli** · KF-04, KF-05, KF-16

| Tahap | Spesifikasi |
| --- | --- |
| Prakondisi | Sesi aktif, keranjang terisi |
| Alur normal | Periksa varian dan total, pilih metode bayar, konfirmasi ambil di konter |
| Alternatif atau eksepsi | Keranjang campuran, PO di luar periode, stok kurang, atau toko tutup menyebabkan penolakan |
| Pascakondisi | Invoice pending_payment beserta snapshot item tersimpan. Stok belum berkurang |

### UC-05 · Melunasi pesanan

**Pembeli, Admin** · KF-07, KF-08, KF-09, KF-12, KF-16

| Tahap | Spesifikasi |
| --- | --- |
| Prakondisi | Pesanan menunggu pembayaran |
| Alur normal | Bayar sesuai instruksi rekening atau QRIS manual, unggah bukti dan tunggu verifikasi admin. Konfirmasi sah memproses pesanan |
| Alternatif atau eksepsi | Konfirmasi ulang atas invoice yang sudah lunas tidak mengurangi stok lagi. Jika stok kurang saat konfirmasi, transaksi perubahan stok dan status dibatalkan |
| Pascakondisi | Status paid, waktu bayar tercatat, satu kode ambil terbit. Stok siap jual berkurang |

### UC-06 · Mengelola katalog

**Admin** · KF-10, KF-11, KF-14

| Tahap | Spesifikasi |
| --- | --- |
| Prakondisi | Akses admin |
| Alur normal | Tambah atau sunting produk, foto, varian, harga dan stok, lalu terbitkan |
| Alternatif atau eksepsi | Nilai stok negatif ditolak. Barang dihentikan melalui arsip |
| Pascakondisi | Katalog mengikuti status publikasi |

### UC-07 · Mengatur periode PO

**Admin** · KF-06

| Tahap | Spesifikasi |
| --- | --- |
| Prakondisi | Akses admin dan produk PO |
| Alur normal | Atur batas mulai/akhir serta estimasi pengambilan, simpan |
| Alternatif atau eksepsi | Akhir yang tidak sesudah awal ditolak bila keduanya diisi |
| Pascakondisi | Produk dapat dipesan sesuai jendela yang ditetapkan |

### UC-08 · Memverifikasi pengambilan

**Admin** · KF-09, KF-13, KF-17

| Tahap | Spesifikasi |
| --- | --- |
| Prakondisi | Pembeli menunjukkan nomor dan kode untuk pesanan paid atau processing |
| Alur normal | Masukkan nomor dan kode. Sistem menormalkan input dan menyelesaikan satu pesanan yang cocok |
| Alternatif atau eksepsi | Kode salah, status batal, atau pemindaian ulang tidak menyelesaikan pesanan |
| Pascakondisi | Status completed tercatat sehingga serah terima berikutnya ditolak |

### UC-09 · Mengelola hak akses

**Super Admin** · KF-15, KF-18

| Tahap | Spesifikasi |
| --- | --- |
| Prakondisi | Akun tujuan sudah terdaftar |
| Alur normal | Pilih akun dan ubah peran. API membaca peran dari basis data saat permintaan berikutnya |
| Alternatif atau eksepsi | Admin biasa ditolak untuk perubahan peran |
| Pascakondisi | Hak akses akun mengikuti peran baru |

### UC-10 · Membatalkan pesanan

**Pembeli, Admin** · KF-19

| Tahap | Spesifikasi |
| --- | --- |
| Prakondisi | Pesanan berada pada status yang diizinkan untuk aktor |
| Alur normal | Konfirmasi pembatalan. Untuk pembatalan oleh admin setelah lunas, pulihkan stok siap jual dan hapus kode |
| Alternatif atau eksepsi | Pesanan selesai ditolak. Pembeli hanya dapat membatalkan pesanan pending_payment |
| Pascakondisi | Status cancelled. Untuk pesanan lunas, waktu bayar dan bukti tetap tersedia |

### UC-11 · Mengunduh laporan

**Admin** · KF-20

| Tahap | Spesifikasi |
| --- | --- |
| Prakondisi | Akses admin |
| Alur normal | Pilih periode, cakupan status dan jenis penjualan, lalu unduh Excel |
| Alternatif atau eksepsi | Rentang tanggal tidak sah ditolak |
| Pascakondisi | Berkas memuat Ringkasan Pemesanan, Rekap Varian, Detail Transaksi |

### UC-12 · Mengubah informasi konter

**Admin** · KF-21

| Tahap | Spesifikasi |
| --- | --- |
| Prakondisi | Akses admin |
| Alur normal | Perbarui lokasi dan jam layanan, lalu simpan |
| Alternatif atau eksepsi | Input tidak sah perlu dikoreksi sebelum disimpan |
| Pascakondisi | Informasi terbaru tersedia pada footer, checkout, dan detail pesanan |

## 5. Aktivitas dan urutan interaksi

Lima proses berikut menghubungkan tindakan pengguna dengan keputusan sistem. Setiap diagram aktivitas diikuti urutan interaksi untuk use case yang sama.

### UC-01 · Registrasi


```mermaid
flowchart LR
subgraph Pelaku["Pembeli"]
 B(["Mulai"]) --> I["Isi data registrasi"]
 R["Baca hasil"] --> Z(["Selesai"])
end
subgraph Aplikasi["SIMBA"]
 C["Periksa data akun"] --> D{"Data sah dan email tersedia?"}
 D -->|Ya| O["Buat akun dan sesi"]
 D -->|Tidak| E["Tampilkan kesalahan"]
end
I --> C
O --> R
E --> R
```



```mermaid
sequenceDiagram
actor U as Pembeli
participant UI as Antarmuka web
participant C as AuthController
participant S as AuthService
participant DB as PostgreSQL
U->>UI: Isi data registrasi
UI->>C: POST /auth/register
C->>S: register(input)
S->>DB: Akses users dan refresh_tokens
DB-->>S: Hasil operasi
alt Permintaan diterima
 S-->>C: Sesi pengguna
 C-->>UI: Data
else Permintaan ditolak
 S-->>C: Kesalahan domain
 C-->>UI: Respons kesalahan
end
UI-->>U: Tampilkan hasil
```


### UC-03 · Katalog


```mermaid
flowchart LR
subgraph Pelaku["Pembeli"]
 B(["Mulai"]) --> I["Pilih produk dari katalog"]
 R["Baca hasil"] --> Z(["Selesai"])
end
subgraph Aplikasi["SIMBA"]
 C["Cari produk published"] --> D{"Produk tersedia?"}
 D -->|Ya| O["Baca gambar dan varian"]
 D -->|Tidak| E["Tampilkan produk tidak tersedia"]
end
I --> C
O --> R
E --> R
```



```mermaid
sequenceDiagram
actor U as Pembeli
participant UI as Antarmuka web
participant C as ProductsController
participant S as CatalogService
participant DB as PostgreSQL
U->>UI: Pilih produk dari katalog
UI->>C: GET /products/:slug
C->>S: getPublishedProduct(slug)
S->>DB: Akses products dan product_variants
DB-->>S: Hasil operasi
alt Permintaan diterima
 S-->>C: Detail produk
 C-->>UI: Data
else Permintaan ditolak
 S-->>C: Kesalahan domain
 C-->>UI: Respons kesalahan
end
UI-->>U: Tampilkan hasil
```


### UC-04 · Checkout


```mermaid
flowchart LR
subgraph Pelaku["Pembeli"]
 B(["Mulai"]) --> I["Konfirmasi pesanan konter"]
 R["Baca hasil"] --> Z(["Selesai"])
end
subgraph Aplikasi["SIMBA"]
 C["Validasi toko, keranjang dan varian"] --> D{"Aturan checkout terpenuhi?"}
 D -->|Ya| O["Simpan invoice dan rincian"]
 D -->|Tidak| E["Tolak dengan alasan"]
end
I --> C
O --> R
E --> R
```



```mermaid
sequenceDiagram
actor U as Pembeli
participant UI as Antarmuka web
participant C as OrdersController
participant S as OrdersService
participant DB as PostgreSQL
U->>UI: Konfirmasi pesanan konter
UI->>C: POST /orders + Idempotency-Key
C->>S: checkout
S->>DB: Akses carts, order_items dan orders
DB-->>S: Hasil operasi
alt Permintaan diterima
 S-->>C: Invoice menunggu pembayaran
 C-->>UI: Data
else Permintaan ditolak
 S-->>C: Kesalahan domain
 C-->>UI: Respons kesalahan
end
UI-->>U: Tampilkan hasil
```


### UC-05 · Konfirmasi transfer manual


```mermaid
flowchart LR
subgraph Pelaku["Admin"]
 B(["Mulai"]) --> I["Periksa bukti transfer"]
 R["Baca hasil"] --> Z(["Selesai"])
end
subgraph Aplikasi["SIMBA"]
 C["Cocokkan pesanan dan status"] --> D{"Konfirmasi sah dan stok mencukupi?"}
 D -->|Ya| O["Catat lunas, stok siap jual dan kode dalam transaksi"]
 D -->|Tidak| E["Tolak atau pertahankan hasil sebelumnya"]
end
I --> C
O --> R
E --> R
```



```mermaid
sequenceDiagram
actor U as Admin
participant UI as Antarmuka web
participant C as AdminOrdersController
participant S as OrdersAdminService
participant DB as PostgreSQL
U->>UI: Periksa bukti transfer
UI->>C: POST /admin/orders/:id/confirm-payment
C->>S: confirmPayment
S->>DB: Kunci baris pesanan dan periksa status pending_payment
loop Setiap item ready_stock
 S->>DB: Kurangi stok hanya jika sisa mencukupi
end
Note over S,DB: Pre-order melewati pengurangan stok
alt Semua baris terpenuhi
 S->>DB: Simpan paid, waktu bayar, petugas dan kode unik lalu commit
else Status salah atau stok kurang
 S->>DB: Rollback perubahan transaksi
end
DB-->>S: Hasil transaksi
alt Permintaan diterima
 S-->>C: Status dan kode ambil
 C-->>UI: Data
else Permintaan ditolak
 S-->>C: Kesalahan domain
 C-->>UI: Respons kesalahan
end
UI-->>U: Tampilkan hasil
```


### UC-08 · Pengambilan di konter


```mermaid
flowchart LR
subgraph Pelaku["Admin"]
 B(["Mulai"]) --> I["Masukkan invoice dan kode"]
 R["Baca hasil"] --> Z(["Selesai"])
end
subgraph Aplikasi["SIMBA"]
 C["Normalkan lalu cocokkan input"] --> D{"Kode cocok dan status paid atau processing?"}
 D -->|Ya| O["Ubah status menjadi completed"]
 D -->|Tidak| E["Tolak pengambilan"]
end
I --> C
O --> R
E --> R
```



```mermaid
sequenceDiagram
actor U as Admin
participant UI as Antarmuka web
participant C as AdminOrdersController
participant S as OrdersAdminService
participant DB as PostgreSQL
U->>UI: Masukkan invoice dan kode
UI->>C: POST /admin/orders/verify-pickup
C->>S: verifyPickup
S->>DB: UPDATE ke completed jika invoice, kode dan status cocok
DB-->>S: Satu baris diperbarui atau tidak ada kecocokan
alt Permintaan diterima
 S-->>C: Hasil verifikasi
 C-->>UI: Data
else Permintaan ditolak
 S-->>C: Kesalahan domain
 C-->>UI: Respons kesalahan
end
UI-->>U: Tampilkan hasil
```


### Diagram urutan use case lainnya

#### UC-02 · Login

```mermaid
sequenceDiagram
actor U as Pembeli
participant W as Antarmuka web
participant C as AuthController
participant S as AuthService
participant D as PostgreSQL
U->>W: Login
W->>C: POST /auth/login
C->>S: login(input)
alt Operasi berhasil
 S->>D: Cari akun, periksa kredensial dan simpan hash refresh token
 D-->>S: Hasil
 S-->>C: Sesi autentikasi
 C-->>W: Sesi autentikasi
else Kredensial salah atau akun nonaktif
 S-->>C: Kesalahan domain
 C-->>W: Permintaan ditolak
end
W-->>U: Tampilkan hasil
```

#### UC-06 · Pemeliharaan katalog

```mermaid
sequenceDiagram
actor U as Admin
participant W as Antarmuka web
participant C as AdminProductsController
participant S as CatalogAdminService
participant D as PostgreSQL
U->>W: Pemeliharaan katalog
W->>C: PATCH /admin/products/:id/bulk
C->>S: saveProductBulk(id, input)
alt Operasi berhasil
 S->>D: Perbarui produk dan varian dalam satu penyimpanan
 D-->>S: Hasil
 S-->>C: Detail produk hasil perubahan
 C-->>W: Detail produk hasil perubahan
else Data varian atau kombinasi SKU tidak sah
 S-->>C: Kesalahan domain
 C-->>W: Permintaan ditolak
end
W-->>U: Tampilkan hasil
```

#### UC-07 · Pengaturan periode PO

```mermaid
sequenceDiagram
actor U as Admin
participant W as Antarmuka web
participant C as AdminProductsController
participant S as CatalogAdminService
participant D as PostgreSQL
U->>W: Pengaturan periode PO
W->>C: PATCH /admin/products/:id
C->>S: updateProduct(id, input)
alt Operasi berhasil
 S->>D: Simpan jenis penjualan, rentang periode dan estimasi
 D-->>S: Hasil
 S-->>C: Konfigurasi periode tersimpan
 C-->>W: Konfigurasi periode tersimpan
else Rentang periode tidak sah
 S-->>C: Kesalahan domain
 C-->>W: Permintaan ditolak
end
W-->>U: Tampilkan hasil
```

#### UC-09 · Perubahan peran

```mermaid
sequenceDiagram
actor U as Super Admin
participant W as Antarmuka web
participant C as AdminUsersController
participant S as UsersService
participant D as PostgreSQL
U->>W: Perubahan peran
W->>C: PATCH /admin/users/:id/role
C->>S: setRole(id, role)
alt Operasi berhasil
 S->>D: Perbarui peran akun sasaran yang dapat diubah
 D-->>S: Hasil
 S-->>C: Peran baru akun
 C-->>W: Peran baru akun
else Akun sasaran tidak dapat diubah
 S-->>C: Kesalahan domain
 C-->>W: Permintaan ditolak
end
W-->>U: Tampilkan hasil
```

#### UC-10 · Pembatalan setelah lunas

```mermaid
sequenceDiagram
actor U as Admin
participant W as Antarmuka web
participant C as AdminOrdersController
participant S as OrdersAdminService
participant D as PostgreSQL
U->>W: Pembatalan setelah lunas
W->>C: POST /admin/orders/:id/cancel
C->>S: cancel(id, reason)
alt Operasi berhasil
 S->>D: Batalkan, pulihkan stok siap jual dan hapus kode dalam transaksi
 D-->>S: Hasil
 S-->>C: Status cancelled, waktu bayar dan bukti tetap tersedia
 C-->>W: Status cancelled, waktu bayar dan bukti tetap tersedia
else Status completed atau perubahan status bersamaan
 S-->>C: Kesalahan domain
 C-->>W: Permintaan ditolak
end
W-->>U: Tampilkan hasil
```

#### UC-11 · Ekspor Excel

```mermaid
sequenceDiagram
actor U as Admin
participant W as Antarmuka web
participant C as AdminOrdersController
participant S as OrderReportService
participant D as PostgreSQL
U->>W: Ekspor Excel
W->>C: GET /admin/orders/report
C->>S: generateXlsx(query, user.id)
alt Operasi berhasil
 S->>D: Ambil agregat dan rincian transaksi sesuai filter
 D-->>S: Hasil
 S-->>C: Berkas XLSX tiga lembar
 C-->>W: Berkas XLSX tiga lembar
else Rentang laporan tidak sah
 S-->>C: Kesalahan domain
 C-->>W: Permintaan ditolak
end
W-->>U: Tampilkan hasil
```

#### UC-12 · Informasi pengambilan

```mermaid
sequenceDiagram
actor U as Admin
participant W as Antarmuka web
participant C as StoreSettingsController
participant S as SettingsService
participant D as PostgreSQL
U->>W: Informasi pengambilan
W->>C: PATCH /admin/settings
C->>S: updateFrom(body, registry)
alt Operasi berhasil
 S->>D: Simpan pengaturan lokasi dan jam konter
 D-->>S: Hasil
 S-->>C: Konfigurasi toko diperbarui
 C-->>W: Konfigurasi toko diperbarui
else Nilai pengaturan tidak sah
 S-->>C: Kesalahan domain
 C-->>W: Permintaan ditolak
end
W-->>U: Tampilkan hasil
```

## 6. Model domain dan desain kelas

Pada model konseptual, satu baris pesanan menyimpan identitas barang pada saat transaksi. Relasi ke varian dapat kosong sesudah varian dihapus. Nama pembeli pada invoice juga tetap tersedia bila akun ditutup.


```mermaid
classDiagram
class Akun {
 email
 peran
}
class Produk {
 nama
 jenisPenjualan
}
class Varian {
 sku
 stok
}
class Pesanan {
 nomor
 status
 kodeAmbil
}
class BarisPesanan {
 kuantitas
 hargaSatuan
 jenisPenjualan
}
class Keranjang {
 pemilik
}
class ItemKeranjang {
 kuantitas
}
Produk "1" *-- "0..*" Varian
Akun "0..1" -- "0..*" Pesanan : membeli
Pesanan "1" *-- "1..*" BarisPesanan
Varian "0..1" -- "0..*" BarisPesanan
Akun "1" -- "0..1" Keranjang
Keranjang "1" *-- "0..*" ItemKeranjang
Varian "1" -- "0..*" ItemKeranjang
```


### Kelas desain

Record Drizzle mewakili entitas persisten. Perilaku transaksi berada pada layanan NestJS. Diagram menampilkan pilihan atribut dan operasi yang dipakai dalam alur penjualan. Tanda + berarti publik dan − berarti privat.


```mermaid
classDiagram
class OrderRow {
 +string id
 +OrderStatus status
 +int total
 +string pickupCode
}
class OrderItemRow {
 +string orderId
 +int quantity
 +int unitPrice
}
class OrdersService {
 -Logger logger
 +checkout(AuthenticatedUser user, CheckoutDto input) OrderDto
 +getOwnOrder()
 +cancelOwnOrder()
 +uploadReceipt()
}
class OrdersAdminService {
 -Logger logger
 +confirmPayment()
 +verifyPickup(string orderNumber, string pickupCode) OrderDto
 +cancel()
}
class AuthService {
 +register()
 +login()
}
class CatalogService {
 +listProducts()
 +getPublishedProduct()
}
class CatalogAdminService {
 +createProduct(CreateProductDto input) ProductDetailDto
 +saveProductBulk()
 +updateProduct()
 +archiveProduct(string id) void
}
class UsersService {
 +setRole(string id, UserRole role) UserRow
}
class SettingsService {
 -ConfigService config
 +pickupInfo()
 +updateFrom()
}
class RolesGuard {
 +canActivate(ExecutionContext context) boolean
}
class UserRow {
 +string id
 +UserRole role
}
class ProductRow {
 +string id
 +ProductSaleType saleType
 +int basePrice
}
class ProductVariantRow {
 +string sku
 +int stock
}
CatalogAdminService ..> ProductRow
CatalogService ..> ProductVariantRow
UsersService ..> UserRow
AuthService --> UsersService
ProductRow "1" *-- "0..*" ProductVariantRow
ProductVariantRow "0..1" -- "0..*" OrderItemRow
UserRow "0..1" -- "0..*" OrderRow : pembeli
class OrderReportService {
 +generateXlsx()
}
class PaginationQueryDto {
 +int page
 +int perPage
}
class OrderQueryDto {
 +OrderStatus status
}
class AdminOrderQueryDto {
 +string search
}
PaginationQueryDto <|-- OrderQueryDto
OrderQueryDto <|-- AdminOrderQueryDto
class OrdersController
class AdminOrdersController
AdminOrdersController ..> AdminOrderQueryDto
OrdersAdminService "1" o-- "1" OrdersService : memakai
OrdersController --> OrdersService
AdminOrdersController --> OrdersAdminService
AdminOrdersController --> OrderReportService
OrdersService ..> OrderRow
OrdersAdminService ..> OrderRow
OrderReportService ..> OrderItemRow
OrderRow "1" *-- "1..*" OrderItemRow
```


## 7. Siklus hidup pesanan


```mermaid
stateDiagram-v2
[*] --> pending_payment : checkout
pending_payment --> paid : pembayaran terverifikasi
pending_payment --> cancelled : pembeli, admin, atau kedaluwarsa
paid --> processing : admin memproses
paid --> completed : kode ambil cocok
processing --> completed : penyelesaian oleh admin
paid --> cancelled : pembatalan oleh admin
processing --> cancelled : pembatalan oleh admin
cancelled --> [*]
completed --> [*]
```


Invoice menandai awal pesanan. Batas bayar bawaan 24 jam dapat diubah melalui pengaturan toko. Saat pembayaran dan pembatalan bersaing, perubahan status harus berlaku pada status sumber yang masih sesuai. Untuk pembatalan pesanan lunas, pemulihan kuantitas menggunakan jenis penjualan pada baris pesanan. Refund uang memerlukan tindak lanjut petugas.

## 8. Basis data

Akun dipetakan ke `users`, keranjang ke `carts`, dan pilihan sementara ke `cart_items`. Pemisahan produk, gambar, dan varian menghindari pengulangan deskripsi pada setiap kombinasi ukuran dan warna. SKU unik membedakan baris persediaan. Pesanan menyimpan bagian kepala pada `orders` dan rincian pada `order_items`. Pengulangan harga, nama, SKU dan jenis penjualan di rincian merupakan snapshot transaksi. Potongan harga baru atau pengarsipan produk tidak mengubah invoice lama. Token autentikasi, verifikasi email, dan pemulihan dipisah karena memiliki siklus hidup berbeda.

ERD di bawah mengikuti foreign key pada snapshot migrasi 0022. Tabel zona pengiriman dan kolom alamat merupakan peninggalan skema. Checkout aktif hanya menerima pengambilan di konter. Harga dan total disimpan dalam rupiah bulat. Nomor invoice dan kode ambil memiliki kendala unik. Total rupiah tiap baris pesanan dihitung dari harga satuan dan kuantitas. Snapshot mencegah perubahan katalog menulis ulang transaksi lama.


```mermaid
erDiagram
 carts ||--o{ cart_items : cart_id
 product_variants ||--o{ cart_items : variant_id
 users ||--o| carts : user_id
 users ||--o{ email_verification_tokens : user_id
 users ||--o{ idempotency_keys : user_id
 orders |o--o{ idempotency_keys : order_id
 orders ||--o{ order_items : order_id
 product_variants |o--o{ order_items : variant_id
 users |o--o{ orders : user_id
 delivery_zones |o--o{ orders : delivery_zone_id
 users |o--o{ orders : payment_confirmed_by
 users ||--o{ password_reset_tokens : user_id
 products ||--o{ product_images : product_id
 products ||--o{ product_variants : product_id
 categories |o--o{ products : category_id
 users ||--o{ refresh_tokens : user_id
 store_settings {
  varchar key PK
 }
 vouchers {
  uuid id PK
 }
```


## 9. Arsitektur dan deployment

SPA React/Vite menggunakan kontrak OpenAPI untuk memanggil REST API NestJS. Controller menangani HTTP dan otorisasi, service menerapkan aturan domain, dan Drizzle menjalankan transaksi PostgreSQL. API menangani konfirmasi pembayaran manual, pengiriman email, serta penyimpanan gambar dan bukti bayar. Pekerjaan terjadwal berjalan pada sisi API.


```mermaid
flowchart LR
 Browser[Browser pembeli dan petugas] --> SPA[Hosting aset React dan Vite]
 Browser --> API
 subgraph VM["Host API · Docker Compose"]
 API[NestJS pada Node.js] --> DB[(PostgreSQL)]
 API --> OT[OTel Collector]
 OT --> OO[OpenObserve]
 end
 API --> EM[Layanan email]
 API --> FS[Penyimpanan berkas]
```


Compose menyediakan PostgreSQL dan Mailpit untuk pengembangan. Profil deploy menjalankan citra API, migrasi awal dan komponen observabilitas. Hosting SPA, terminasi HTTPS, dan keberhasilan penerapan produksi perlu diverifikasi di lingkungan operasional.

## 10. Wireframe dan navigasi

Sketsa berikut memperlihatkan urutan baca layar dan aksi utama. Panah menunjukkan perpindahan atau tindakan pengguna.

| Use case | Halaman dan navigasi | Wireframe ringkas (atas ke bawah) |
| --- | --- | --- |
| UC-01 | /register | Nama · Email · Kata sandi → Daftar |
| UC-02 | /login | Email · Kata sandi → Masuk |
| UC-03 | /katalog → /products/$slug | Filter kategori · Foto dan harga → Detail → Pilih varian |
| UC-04 | /cart → /checkout → /orders | Item × jumlah · Total · Lokasi/jam ambil · Metode bayar → Buat pesanan |
| UC-05 | /orders ↔ /admin/orders | Invoice · Bayar / Kirim bukti · Status verifikasi → Kode ambil |
| UC-06 | /admin/products | Daftar produk → Form produk · Varian · Stok → Simpan |
| UC-07 | /admin/products | Jenis penjualan → Mulai · Selesai · Catatan estimasi → Simpan |
| UC-08 | /orders → /admin/orders | Nomor invoice · Kode pengambilan → Verifikasi → Hasil |
| UC-09 | /admin/users | Daftar akun → Pilih peran → Simpan |
| UC-10 | /orders atau /admin/orders | Detail pesanan · Status → Batalkan → Konfirmasi |
| UC-11 | /admin/orders | Periode · Cakupan · Jenis penjualan → Unduh Excel |
| UC-12 | /admin/settings | Lokasi pengambilan · Jam layanan → Simpan |

### Sketsa tata letak layar

Setiap panel menunjukkan kelompok informasi, isian, dan aksi dalam satu skenario. Nilai invoice dan nominal mengikuti transaksi yang dibuka.

```text
┌──────────────────────────────────┐  ┌──────────────────────────────────┐
│ UC-01 · Registrasi               │  │ UC-02 · Login                    │
│ Nama lengkap [____________]      │  │ Email [___________________]      │
│ Email [___________________]      │  │ Kata sandi [______________]      │
│ Kata sandi [______________]      │  │ [ Masuk ]                        │
│ [ Daftar ]                       │  │ Lupa kata sandi                  │
└──────────────────────────────────┘  └──────────────────────────────────┘
```

```text
┌──────────────────────────────────┐  ┌──────────────────────────────────┐
│ UC-03 · Katalog                  │  │ UC-04 · Checkout                 │
│ [Cari produk] [Kategori ▾]       │  │ Item / Varian     Jumlah         │
│ [Foto] Nama produk · Harga       │  │ Subtotal          Rp …           │
│ Detail → Varian [pilih ▾]        │  │ Ambil di konter · jam layanan    │
│ [ Tambah ke keranjang ]          │  │ [ Buat pesanan ]                 │
└──────────────────────────────────┘  └──────────────────────────────────┘
```

```text
┌──────────────────────────────────┐  ┌──────────────────────────────────┐
│ UC-05 · Pembayaran               │  │ UC-06 · Produk                   │
│ Invoice · Menunggu bayar         │  │ Produk [Cari] [Tambah]           │
│ Petunjuk rekening / QRIS         │  │ Nama [_____] Harga [_____]       │
│ [Pilih bukti] [Kirim bukti]      │  │ SKU    Varian    Stok            │
│ Status verifikasi …              │  │ [ Simpan ]                       │
└──────────────────────────────────┘  └──────────────────────────────────┘
```

```text
┌──────────────────────────────────┐  ┌──────────────────────────────────┐
│ UC-07 · Periode PO               │  │ UC-08 · Serah terima             │
│ Jenis penjualan [Pre-order ▾]    │  │ Nomor invoice [___________]      │
│ Mulai [____]  Akhir [____]       │  │ Kode ambil [______]              │
│ Estimasi [________________]      │  │ [ Verifikasi ]                   │
│ [ Simpan ]                       │  │ Hasil pemeriksaan …              │
└──────────────────────────────────┘  └──────────────────────────────────┘
```

```text
┌──────────────────────────────────┐  ┌──────────────────────────────────┐
│ UC-09 · Hak akses                │  │ UC-10 · Pembatalan               │
│ Daftar akun [Cari]               │  │ Nomor invoice · Status           │
│ Pengguna · Peran saat ini        │  │ Item dan total pesanan           │
│ Peran baru [Pilih ▾]             │  │ [ Batalkan pesanan ]             │
│ [ Simpan ]                       │  │ Dialog konfirmasi                │
└──────────────────────────────────┘  └──────────────────────────────────┘
```

```text
┌──────────────────────────────────┐  ┌──────────────────────────────────┐
│ UC-11 · Ekspor                   │  │ UC-12 · Konter                   │
│ Mulai [____]  Akhir [____]       │  │ Pengaturan pengambilan           │
│ Cakupan status [________ ▾]      │  │ Lokasi [__________________]      │
│ Jenis penjualan [_______ ▾]      │  │ Jam layanan [_____________]      │
│ [ Unduh Excel ]                  │  │ [ Simpan ]                       │
└──────────────────────────────────┘  └──────────────────────────────────┘
```

## 11. Matriks keterlacakan desain

Kolom diagram merujuk ke UC dengan nomor yang sama pada Bagian 5. UC-06 mencontohkan penyuntingan katalog, UC-10 mencontohkan pembatalan setelah lunas. Operasi lain pada kelas yang sama dijelaskan di Bagian 4 dan 6.

| ID | Use case | Kelas desain | Diagram urutan | Tabel | Halaman |
| --- | --- | --- | --- | --- | --- |
| KF-01 | 01 | AuthService | 01 | users | /register |
| KF-02 | 02 | AuthService | 02 | users, refresh_tokens | /login |
| KF-03 | 03 | CatalogService | 03 | products, product_images, product_variants, categories | /katalog, /products/$slug |
| KF-04 | 04 | OrdersService | 04 | carts, cart_items, order_items, orders | /cart, /checkout |
| KF-05 | 04 | OrdersService | 04 | products, order_items | /checkout |
| KF-06 | 07 | CatalogAdminService | 07 | products | /admin/products |
| KF-07 | 05 | OrdersService | 05 | orders | /orders |
| KF-08 | 05 | OrdersAdminService | 05 | orders | /admin/orders, /orders |
| KF-09 | 05, 08 | OrdersAdminService | 05, 08 | orders | /orders |
| KF-10 | 06 | CatalogAdminService | 06 | products | /admin/products |
| KF-11 | 06 | CatalogAdminService | 06 | products, product_variants | /admin/products |
| KF-12 | 05 | OrdersAdminService | 05 | order_items, product_variants | /orders, /admin/orders |
| KF-13 | 08 | OrdersAdminService | 08 | orders, order_items | /admin/orders |
| KF-14 | 06 | CatalogAdminService | 06 | products, order_items | /admin/products |
| KF-15 | 09 | UsersService | 09 | users | /admin/users |
| KF-16 | 04, 05 | OrdersService | 04, 05 | orders, order_items | /orders, /admin/orders |
| KF-17 | 08 | OrdersAdminService | 08 | orders | /admin/orders |
| KF-18 | 09 | RolesGuard | 09 | users | /admin |
| KF-19 | 10 | OrdersService, OrdersAdminService | 10 | orders, order_items, product_variants, store_settings | /orders, /admin/orders |
| KF-20 | 11 | OrderReportService | 11 | orders, order_items | /admin/orders |
| KF-21 | 12 | SettingsService | 12 | store_settings | /admin/settings, /checkout, /orders |

## Lampiran A. Kamus data fisik

Nama kolom dan tipe mengikuti snapshot Drizzle. PK berarti kunci primer, FK kunci asing, UQ nilai unik, dan NULL berarti nilai boleh kosong. Keterangan setiap kelompok menjelaskan penggunaan tabel. Kolom terakhir menjelaskan arti tiap atribut. Nilai NULL pada FK yang dapat dikosongkan memungkinkan riwayat transaksi tetap tersimpan ketika data induk berubah.

### cart_items

Baris pilihan sementara pembeli.

| Kolom | Tipe PostgreSQL | Kunci | Nilai | Arti kolom |
| --- | --- | --- | --- | --- |
| id | uuid | PK | Wajib | Identitas unik baris. |
| cart_id | uuid | FK → carts.id | Wajib | Keranjang pemilik baris. |
| variant_id | uuid | FK → product_variants.id | Wajib | Varian yang dipilih. |
| quantity | integer | — | Wajib | Jumlah unit varian. |
| created_at | timestamp with time zone | — | Wajib | Waktu pembuatan baris. |
| updated_at | timestamp with time zone | — | Wajib | Waktu perubahan terakhir. |

### carts

Keranjang milik satu akun.

| Kolom | Tipe PostgreSQL | Kunci | Nilai | Arti kolom |
| --- | --- | --- | --- | --- |
| id | uuid | PK | Wajib | Identitas unik baris. |
| user_id | uuid | UQ, FK → users.id | Wajib | Akun yang terkait dengan baris. |
| created_at | timestamp with time zone | — | Wajib | Waktu pembuatan baris. |
| updated_at | timestamp with time zone | — | Wajib | Waktu perubahan terakhir. |

### categories

Pengelompokan dan urutan katalog.

| Kolom | Tipe PostgreSQL | Kunci | Nilai | Arti kolom |
| --- | --- | --- | --- | --- |
| id | uuid | PK | Wajib | Identitas unik baris. |
| name | varchar(80) | — | Wajib | Nama yang ditampilkan. |
| slug | varchar(80) | UQ | Wajib | Pengenal yang digunakan pada URL. |
| sort_order | integer | — | Wajib | Urutan penampilan. |
| created_at | timestamp with time zone | — | Wajib | Waktu pembuatan baris. |
| updated_at | timestamp with time zone | — | Wajib | Waktu perubahan terakhir. |

### delivery_zones

Tarif dan zona historis.

| Kolom | Tipe PostgreSQL | Kunci | Nilai | Arti kolom |
| --- | --- | --- | --- | --- |
| id | uuid | PK | Wajib | Identitas unik baris. |
| name | varchar(80) | UQ | Wajib | Nama yang ditampilkan. |
| fee | integer | — | Wajib | Tarif zona historis dalam rupiah. |
| is_active | boolean | — | Wajib | Penanda aturan aktif. |
| sort_order | integer | — | Wajib | Urutan penampilan. |
| created_at | timestamp with time zone | — | Wajib | Waktu pembuatan baris. |
| updated_at | timestamp with time zone | — | Wajib | Waktu perubahan terakhir. |

### email_verification_tokens

Token sekali pakai untuk verifikasi alamat email.

| Kolom | Tipe PostgreSQL | Kunci | Nilai | Arti kolom |
| --- | --- | --- | --- | --- |
| id | uuid | PK | Wajib | Identitas unik baris. |
| user_id | uuid | FK → users.id | Wajib | Akun yang terkait dengan baris. |
| token_hash | varchar(64) | UQ | Wajib | Hash token untuk pencocokan. |
| expires_at | timestamp with time zone | — | Wajib | Batas waktu berlakunya data. |
| used_at | timestamp with time zone | — | NULL | Waktu token sekali pakai digunakan. |
| created_at | timestamp with time zone | — | Wajib | Waktu pembuatan baris. |

### idempotency_keys

Pengikatan kunci permintaan ke pesanan untuk percobaan ulang.

| Kolom | Tipe PostgreSQL | Kunci | Nilai | Arti kolom |
| --- | --- | --- | --- | --- |
| id | uuid | PK | Wajib | Identitas unik baris. |
| user_id | uuid | FK → users.id | Wajib | Akun yang terkait dengan baris. |
| key | varchar(64) | — | Wajib | Kunci identifikasi. |
| order_id | uuid | FK → orders.id | NULL | Pesanan yang dirujuk. |
| created_at | timestamp with time zone | — | Wajib | Waktu pembuatan baris. |
| expires_at | timestamp with time zone | — | Wajib | Batas waktu berlakunya data. |

### order_items

Salinan barang, varian, harga satuan, jumlah dan total saat checkout.

| Kolom | Tipe PostgreSQL | Kunci | Nilai | Arti kolom |
| --- | --- | --- | --- | --- |
| id | uuid | PK | Wajib | Identitas unik baris. |
| order_id | uuid | FK → orders.id | Wajib | Pesanan yang dirujuk. |
| variant_id | uuid | FK → product_variants.id | NULL | Varian yang dipilih. |
| product_name | varchar(140) | — | Wajib | Nama barang saat checkout. |
| product_slug | varchar(140) | — | Wajib | Slug barang saat checkout. |
| variant_sku | varchar(64) | — | Wajib | SKU saat checkout. |
| size | varchar(16) | — | NULL | Pilihan ukuran. |
| color | varchar(32) | — | NULL | Pilihan warna. |
| model | varchar(32) | — | NULL | Pilihan model. |
| sale_type | product_sale_type | — | Wajib | Jenis penjualan ready_stock atau preorder. |
| unit_price | integer | — | Wajib | Harga per unit saat checkout (Rp). |
| quantity | integer | — | Wajib | Jumlah unit varian. |
| line_total | integer | — | Wajib | Harga satuan dikalikan jumlah (Rp). |
| created_at | timestamp with time zone | — | Wajib | Waktu pembuatan baris. |

### orders

Identitas pembeli, transaksi pembayaran, bukti bayar, dan penyelesaian pesanan.

| Kolom | Tipe PostgreSQL | Kunci | Nilai | Arti kolom |
| --- | --- | --- | --- | --- |
| id | uuid | PK | Wajib | Identitas unik baris. |
| order_number | varchar(32) | UQ | Wajib | Nomor invoice unik bagi pembeli dan petugas. |
| user_id | uuid | FK → users.id | NULL | Akun yang terkait dengan baris. |
| buyer_email | varchar(320) | — | Wajib | Email pembeli saat pemesanan. |
| buyer_name | varchar(120) | — | Wajib | Nama pembeli saat pemesanan. |
| status | order_status | — | Wajib | Status siklus hidup entitas. |
| shipping_method | shipping_method | — | Wajib | Metode penyerahan. Pesanan baru memakai pickup. |
| payment_method | varchar(32) | — | Wajib | Metode yang disimpan ketika checkout. |
| payment_reference | varchar(128) | — | NULL | Referensi penyedia pada skema pembayaran. |
| provider_total | integer | — | NULL | Nominal penyedia pada skema pembayaran (Rp). |
| payment_action | json | — | NULL | Payload tindakan pembayaran penyedia pada skema. |
| delivery_zone_id | uuid | FK → delivery_zones.id | NULL | Referensi ke zona pada skema historis. |
| delivery_zone_name | varchar(80) | — | NULL | Nama zona pada saat transaksi historis. |
| shipping_fee | integer | — | Wajib | Ongkos penyerahan (Rp), nol untuk pickup. |
| recipient_name | varchar(120) | — | NULL | Nama penerima pada skema pengiriman historis. |
| recipient_phone | varchar(32) | — | NULL | Nomor penerima pada skema pengiriman historis. |
| address | text | — | NULL | Alamat tujuan pada skema pengiriman historis. |
| note | text | — | NULL | Catatan pada pesanan. |
| subtotal | integer | — | Wajib | Total nilai barang sebelum potongan dan biaya (Rp). |
| discount_amount | integer | — | Wajib | Potongan yang diberikan pada transaksi (Rp). |
| voucher_code | varchar(32) | — | NULL | Kode voucher yang digunakan saat transaksi. |
| gateway_fee | integer | — | Wajib | Biaya penyedia pada skema transaksi, nol pada checkout manual. |
| total | integer | — | Wajib | Jumlah yang ditagihkan (Rp). |
| paid_at | timestamp with time zone | — | NULL | Waktu pembayaran dikonfirmasi. |
| payment_confirmed_by | uuid | FK → users.id | NULL | Akun petugas yang mengonfirmasi pembayaran. |
| cancelled_at | timestamp with time zone | — | NULL | Waktu pembatalan pesanan. |
| cancelled_reason | text | — | NULL | Alasan pembatalan. |
| receipt_url | text | — | NULL | Lokasi bukti yang dapat dibuka petugas. |
| receipt_storage_key | varchar(255) | — | NULL | Pengenal objek penyimpanan bukti. |
| receipt_uploaded_at | timestamp with time zone | — | NULL | Waktu unggah bukti terakhir. |
| pickup_code | varchar(12) | UQ | NULL | Kode unik enam karakter untuk penyerahan pesanan lunas. |
| nudge_sent_at | timestamp with time zone | — | NULL | Waktu pengingat pembayaran dikirim. |
| created_at | timestamp with time zone | — | Wajib | Waktu pembuatan baris. |
| updated_at | timestamp with time zone | — | Wajib | Waktu perubahan terakhir. |

### password_reset_tokens

Token pemulihan akun.

| Kolom | Tipe PostgreSQL | Kunci | Nilai | Arti kolom |
| --- | --- | --- | --- | --- |
| id | uuid | PK | Wajib | Identitas unik baris. |
| user_id | uuid | FK → users.id | Wajib | Akun yang terkait dengan baris. |
| token_hash | varchar(64) | UQ | Wajib | Hash token untuk pencocokan. |
| expires_at | timestamp with time zone | — | Wajib | Batas waktu berlakunya data. |
| used_at | timestamp with time zone | — | NULL | Waktu token sekali pakai digunakan. |
| created_at | timestamp with time zone | — | Wajib | Waktu pembuatan baris. |

### product_images

Lokasi berkas gambar dan urutan galeri.

| Kolom | Tipe PostgreSQL | Kunci | Nilai | Arti kolom |
| --- | --- | --- | --- | --- |
| id | uuid | PK | Wajib | Identitas unik baris. |
| product_id | uuid | FK → products.id | Wajib | Produk induk. |
| url | text | — | Wajib | Lokasi berkas gambar. |
| storage_key | varchar(512) | — | NULL | Pengenal objek gambar pada penyimpanan. |
| alt | varchar(160) | — | NULL | Teks alternatif gambar. |
| position | integer | — | Wajib | Posisi relatif pada daftar. |
| created_at | timestamp with time zone | — | Wajib | Waktu pembuatan baris. |

### product_variants

Kombinasi SKU, atribut pilihan, harga dan persediaan gudang.

| Kolom | Tipe PostgreSQL | Kunci | Nilai | Arti kolom |
| --- | --- | --- | --- | --- |
| id | uuid | PK | Wajib | Identitas unik baris. |
| product_id | uuid | FK → products.id | Wajib | Produk induk. |
| sku | varchar(64) | UQ | Wajib | Kode unik kombinasi varian. |
| size | varchar(16) | — | NULL | Pilihan ukuran. |
| color | varchar(32) | — | NULL | Pilihan warna. |
| model | varchar(32) | — | NULL | Pilihan model. |
| price | integer | — | NULL | Harga varian dalam rupiah. |
| stock | integer | — | Wajib | Unit siap jual pada varian. |
| position | integer | — | Wajib | Posisi relatif pada daftar. |
| created_at | timestamp with time zone | — | Wajib | Waktu pembuatan baris. |
| updated_at | timestamp with time zone | — | Wajib | Waktu perubahan terakhir. |

### products

Data katalog, status publikasi, harga dasar, jenis dan jendela penjualan.

| Kolom | Tipe PostgreSQL | Kunci | Nilai | Arti kolom |
| --- | --- | --- | --- | --- |
| id | uuid | PK | Wajib | Identitas unik baris. |
| category_id | uuid | FK → categories.id | NULL | Kategori produk. |
| slug | varchar(140) | UQ | Wajib | Pengenal yang digunakan pada URL. |
| name | varchar(140) | — | Wajib | Nama yang ditampilkan. |
| description | text | — | NULL | Deskripsi produk. |
| status | product_status | — | Wajib | Status siklus hidup entitas. |
| sale_type | product_sale_type | — | Wajib | Jenis penjualan ready_stock atau preorder. |
| preorder_starts_at | timestamp with time zone | — | NULL | Awal jendela pemesanan PO. |
| preorder_ends_at | timestamp with time zone | — | NULL | Akhir jendela pemesanan PO. |
| preorder_note | varchar(300) | — | NULL | Keterangan estimasi untuk pembeli PO. |
| base_price | integer | — | Wajib | Harga dasar produk (Rp). |
| position | integer | — | Wajib | Posisi relatif pada daftar. |
| created_at | timestamp with time zone | — | Wajib | Waktu pembuatan baris. |
| updated_at | timestamp with time zone | — | Wajib | Waktu perubahan terakhir. |

### refresh_tokens

Sesi penyegaran beserta masa berlaku dan pencabutan.

| Kolom | Tipe PostgreSQL | Kunci | Nilai | Arti kolom |
| --- | --- | --- | --- | --- |
| id | uuid | PK | Wajib | Identitas unik baris. |
| user_id | uuid | FK → users.id | Wajib | Akun yang terkait dengan baris. |
| token_hash | varchar(64) | UQ | Wajib | Hash token untuk pencocokan. |
| expires_at | timestamp with time zone | — | Wajib | Batas waktu berlakunya data. |
| revoked_at | timestamp with time zone | — | NULL | Waktu pencabutan sesi. |
| created_at | timestamp with time zone | — | Wajib | Waktu pembuatan baris. |

### store_settings

Konfigurasi toko menurut kunci.

| Kolom | Tipe PostgreSQL | Kunci | Nilai | Arti kolom |
| --- | --- | --- | --- | --- |
| key | varchar(80) | PK | Wajib | Kunci identifikasi. |
| value | varchar(500) | — | Wajib | Nilai konfigurasi tersimpan. |
| updated_at | timestamp with time zone | — | Wajib | Waktu perubahan terakhir. |

### users

Identitas, metode masuk, peran dan status akun.

| Kolom | Tipe PostgreSQL | Kunci | Nilai | Arti kolom |
| --- | --- | --- | --- | --- |
| id | uuid | PK | Wajib | Identitas unik baris. |
| email | varchar(320) | UQ | Wajib | Alamat email akun. |
| name | varchar(120) | — | Wajib | Nama yang ditampilkan. |
| password_hash | text | — | NULL | Hash kata sandi akun. |
| google_id | varchar(64) | UQ | NULL | Identitas dari Google OAuth. |
| role | user_role | — | Wajib | Peran customer, admin, atau super_admin. |
| disabled_at | timestamp with time zone | — | NULL | Waktu akun dinonaktifkan. |
| email_verified_at | timestamp with time zone | — | NULL | Waktu verifikasi email. |
| created_at | timestamp with time zone | — | Wajib | Waktu pembuatan baris. |
| updated_at | timestamp with time zone | — | Wajib | Waktu perubahan terakhir. |

### vouchers

Aturan potongan, periode, batas penggunaan dan penghitung penukaran.

| Kolom | Tipe PostgreSQL | Kunci | Nilai | Arti kolom |
| --- | --- | --- | --- | --- |
| id | uuid | PK | Wajib | Identitas unik baris. |
| code | varchar(32) | UQ | Wajib | Kode penukaran voucher. |
| percent_off | integer | — | NULL | Diskon dalam persen. |
| amount_off | integer | — | NULL | Diskon nominal (Rp). |
| min_subtotal | integer | — | Wajib | Subtotal minimum untuk memakai voucher (Rp). |
| max_uses | integer | — | NULL | Batas jumlah pemakaian voucher. |
| used_count | integer | — | Wajib | Jumlah pemakaian yang telah dicatat. |
| starts_at | timestamp with time zone | — | NULL | Awal masa berlaku voucher. |
| ends_at | timestamp with time zone | — | NULL | Akhir masa berlaku voucher. |
| is_active | boolean | — | Wajib | Penanda aturan aktif. |
| created_at | timestamp with time zone | — | Wajib | Waktu pembuatan baris. |
| updated_at | timestamp with time zone | — | Wajib | Waktu perubahan terakhir. |


## Lampiran B. Dasar verifikasi

Versi ruang lingkup merujuk pada [PRD](../../prd.md) dan [checklist implementasi](../../requirements.md). Aturan status dan kasus regresi dapat diperiksa pada [layanan admin](../../server/src/features/orders/admin/orders.service.ts) dan [skenario E2E pesanan](../../server/test/orders.e2e-spec.ts). Sumber skema ada pada [snapshot basis data](../../server/drizzle/meta/0022_snapshot.json). Baseline biaya, paket kerja, serta kriteria mutu lintas mata kuliah ada pada [laporan MANPRO](../manpro/report-manpro.md).

Sumber yang dapat diedit untuk seluruh diagram dan sketsa antarmuka tersedia dalam [paket diagram Mermaid dan wireframe](sumber-diagram-dan-wireframe.zip).
