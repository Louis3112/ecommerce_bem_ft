# Laporan Manajemen Proyek Perangkat Lunak

## SIMBA — Sistem Informasi Merchandise BEM FT UNESA

**Kelompok 1 · S1 Teknik Informatika · Fakultas Teknik · Universitas Negeri Surabaya · 2026**

Helmy Luqmanulhakim (22051204014), Cornelius Louis Nathan (23051204085), Galang Krisna Pramudya (23051204134), dan Muhammad Fazattaqwa (23051204240). Dosen pengampu Martini Dwi Endah Susanti, S.Kom., M.Kom.

**Ringkasan proyek.** Ekraf memerlukan satu catatan untuk mencocokkan pesanan, pembayaran, jumlah produksi per varian, dan penyerahan merchandise. SIMBA menyediakan aplikasi web bagi Pembeli, Admin, dan Super Admin dengan pembayaran yang diverifikasi Admin. Rencana kerja mencakup 40 hari kerja pengembangan, biaya langsung pengembangan Rp23.490.000, dan tiga bulan pemeliharaan. Total estimasi dengan pemeliharaan dan cadangan adalah **Rp28.050.000**. Tanggal pada jadwal merupakan target. Status penerimaan dan realisasi pengeluaran memerlukan dokumen klien.

**Singkatan.** KAK = Kerangka Acuan Kerja, SRS = spesifikasi kebutuhan, DPPL = dokumen perancangan perangkat lunak, SDPLN = rencana pengembangan, OBS = struktur organisasi, WBS = rincian pekerjaan, RACI = pelaksana/penanggung jawab akhir/pihak yang dikonsultasikan/penerima informasi, CPM = metode jalur kritis, UAT = uji penerimaan pengguna. Istilah nilai hasil dijelaskan pada §4.5.

## Bagian 1 · Kerangka Acuan Kerja

**A. Latar belakang.** Sebelum SIMBA, pesanan PO masuk melalui formulir dan WhatsApp. Bukti transfer diperiksa tersendiri. Rekap agregat membantu Ekraf memperkirakan produksi, tetapi petugas konter membutuhkan status tiap invoice ketika menyerahkan barang.

**B. Maksud dan tujuan.** Pembeli dapat memilih varian yang tersedia, mengikuti status pembayaran, dan menunjukkan kode saat pengambilan. Ekraf dapat mengendalikan stok per SKU, membedakan permintaan PO dari persediaan fisik, memeriksa bukti bayar, menghindari penyerahan berulang, dan merekap pesanan untuk produksi.

**C. Sasaran.** Satu alur transaksi menghasilkan satu invoice. Pelunasan pesanan pickup menghasilkan satu kode. Verifikasi hanya dapat menyelesaikan pesanan satu kali. Satu unduhan Excel menggabungkan ringkasan pemesanan, rekap varian, dan detail transaksi.

**D. Lingkup pekerjaan.** Modul **Akun**, **Katalog**, **Pesanan**, **Pembayaran**, **Pengambilan**, dan **Pelaporan** melayani aktor pada Lampiran A. Lingkup operasi mencakup stok siap jual, PO per periode tanpa kuota, pembayaran manual melalui rekening atau QRIS, pembatalan sesuai status, dan informasi konter. Grafik omzet, rekap kepengurusan, dan alih kepemilikan otomatis ditunda. Pengiriman ke alamat dan eksekusi refund berada di luar lingkup.

**E. RAB.** Usulan pendanaan melalui kas BEM FT dan/atau mitra atau hibah memerlukan persetujuan. Estimasi Rp28.050.000 (dua puluh delapan juta lima puluh ribu rupiah) dirinci pada §4.3.

**F. Waktu.** Baseline 19 Oktober–11 Desember 2026, delapan minggu Senin–Jumat atau 40 hari kerja. Jadwal dasar menargetkan serah terima 7 Desember dengan empat hari kerja cadangan.

**G. Lokasi.** Pengerjaan hibrida, termasuk Gedung A10 Teknik Informatika dan Gedung E1 Fakultas Teknik UNESA di Ketintang, Surabaya.

**H. Tenaga ahli.** Empat personel terdiri dari satu PM, satu pengembang frontend (FE), serta dua pengembang backend (BE1 dan BE2). PM menangani estimasi dan komunikasi. FE menangani React dan interaksi pengguna. BE1 menangani transaksi, otorisasi dan skema data. BE2 menangani pembayaran, pelaporan, dan infrastruktur. Pembagian ini menyatakan kompetensi peran yang diperlukan.

**I. Pemeliharaan.** Baseline 12 Desember 2026–11 Maret 2027 mencakup pemantauan log, perbaikan gangguan, pembaruan keamanan dan pendampingan admin. Enam hari-orang dukungan dialokasikan di luar 115 hari-orang pengembangan.

**J. Pelaporan.** Paket serah terima yang direncanakan mencakup KAK, proposal, charter, SRS/DPPL, hasil UAT, panduan pembeli/admin, sumber aplikasi, skema basis data, dan alamat layanan. Jumlah salinan fisik belum tercatat.

## Bagian 2 · Proposal proyek

**Pendekatan.** Empat sprint dua mingguan menghubungkan analisis sampai serah terima. W1–W2 memetakan kebutuhan Ekraf ke SRS, model data, dan desain layar. W3–W4 menghasilkan autentikasi, katalog, dan checkout awal. W5–W6 menghubungkan pembayaran, stok, pengambilan, laporan, dan uji integrasi. W7–W8 diperuntukkan bagi regresi, UAT, pelatihan, dan penerapan. Tanggal rinci mengikuti dependensi pada §4.4.

**Solusi teknis.** React/Vite menjalankan SPA, NestJS menyediakan REST API, dan Drizzle mengelola PostgreSQL. API menulis status pesanan dan stok dalam transaksi. Admin memeriksa bukti pembayaran dan mengonfirmasi pelunasan. Pengunduhan Excel mengambil transaksi yang memenuhi periode, status dan jenis penjualan. Docker Compose mengatur layanan API dan basis data. OpenTelemetry dan OpenObserve mendukung observabilitas. Git menyimpan sumber dan Scalar mendokumentasikan API.

**Status paket H (integrasi pembayaran).** Lingkup aktif mencakup transfer bank dan QRIS manual. Admin memeriksa bukti sebelum mengonfirmasi pesanan. Integrasi Pakasir yang tercantum pada UTS telah dihapus dalam riwayat Git (3a10b74). Checklist pembayaran kini mengikuti implementasi. [Layanan checkout](../../server/src/features/orders/orders.service.ts) Paket H memetakan jalur manual dengan durasi dan biaya acuan UTS. Dampak aktual serta persetujuan perubahan perlu dicatat oleh PM dan Ekraf.

**Lingkungan yang direncanakan.** Catatan pertemuan 10 menyebut VM berbasis i7-12700F dengan alokasi 2 vCPU, RAM 12 GB, HDD 40 GB dan grafis virtual QEMU/Bochs. Ubuntu Server LTS, Nginx dan akses VPN ZeroTier tercantum dalam rencana operasional. Konfigurasi TLS eksternal dan status produksi memerlukan bukti dari lingkungan tujuan.

**Personel, biaya dan luaran.** Tim empat orang pada KAK mengerjakan seluruh paket WBS. RAB rinci pada §4.3 menjadi bagian proposal ini: Rp23.490.000 untuk pengembangan, Rp2.010.000 untuk pemeliharaan, dan Rp2.550.000 cadangan. Pengesahan Rp28.050.000 dan penerimaan paket §1.J berada pada sponsor dan klien. Ekraf menilai solusi melalui transaksi contoh dari pemilihan varian sampai serah terima serta rekonsiliasi laporan dengan rincian pesanan.

## Bagian 3 · Project Charter

| Unsur | Baseline usulan |
|---|---|
| Nama dan klien | SIMBA — Sistem Informasi Merchandise BEM FT UNESA, untuk Departemen Ekraf BEM FT UNESA |
| Tujuan | Menyatukan pemesanan, konfirmasi pembayaran, pengambilan sekali per invoice, dan rekap produksi per varian |
| Mulai, selesai, biaya | 19 Oktober–11 Desember 2026. Rp28.050.000 termasuk pemeliharaan dan cadangan |
| Luaran | Aplikasi web dan API, SDPLN, SRS/DPPL, rencana dan bukti pengujian, panduan serta paket serah terima |
| Lingkup dan pengecualian | Enam modul pada KAK. Kurir, pembelian perangkat fisik, dan eksekusi refund dikecualikan |
| Target keberhasilan | Baseline UTS menargetkan penerimaan UAT ≥90%, penyelesaian sesuai tenggat dan anggaran |
| Risiko | Kesalahan pencocokan bukti transfer, permintaan bersamaan pada stok terakhir, akses petugas tidak sesuai, keterlambatan UAT |
| Asumsi dan dependensi | Kalender Senin–Jumat, ketersediaan narasumber dan data Ekraf, akses lingkungan uji dan instruksi rekening/QRIS dari Ekraf |
| Stakeholder | Sponsor Diha Anfeu Nio Julaynda (Ketua BEM FT), klien Ekraf, tim pengembang, pembeli dari sivitas FT |
| Pengesahan PM | Muhammad Fazattaqwa · tanggal dan tanda tangan belum tersedia pada charter sumber |
| Pengesahan sponsor | Diha Anfeu Nio Julaynda · tanggal dan tanda tangan belum tersedia pada charter sumber |

## Bagian 4 · Rencana pengembangan perangkat lunak

### 4.1 Organisasi, WBS dan pembagian tanggung jawab

Sponsor mengesahkan lingkup dan anggaran. PM mengoordinasikan FE, BE1, dan BE2 serta berkonsultasi dengan Ekraf. Setiap engineer menguji komponen yang dibuatnya. Kode WBS mengikat paket kerja ke jadwal, biaya dan kebutuhan. Kelompok 1.0 adalah analisis, 2.0 desain, 3.0 implementasi, 4.0 pengujian, dan 5.0 instalasi serta operasi.

**Gambar 4.0. Struktur organisasi proyek (OBS).** PM dan sponsor mengikuti charter UTS. Tiga peran teknis mengikuti pembagian kompetensi pertemuan 9. Arsip menetapkan empat anggota tim dan nama PM, sedangkan pemetaan nama ke FE, BE1 dan BE2 perlu dikonfirmasi kelompok.

```mermaid
flowchart TD
 S["Sponsor · Ketua BEM FT"] --> P["PM · Muhammad Fazattaqwa"]
 P --- K["Klien · Departemen Ekraf"]
 P --> F["FE · antarmuka pembeli dan admin"]
 P --> B["BE1 · API, inventaris dan otorisasi"]
 P --> T["BE2 · pembayaran, laporan dan operasi"]
```

**Tabel 4.1. Paket kerja dan RACI.** A/R menandai pemilik yang juga melaksanakan pekerjaan. Penetapan A/R memperjelas baris UTS yang hanya menunjuk A.

| WBS | Paket | PM | FE | BE1 | BE2 | Ekraf |
| --- | --- | --- | --- | --- | --- | --- |
| 1.1 | Elisitasi kebutuhan dan kajian proses bisnis | A | C | C | C | R |
| 1.2 | Penyusunan SRS dan validasi kebutuhan | A/R | C | C | C | C |
| 2.1 | Perancangan arsitektur, *database*, dan DPPL | C | I | A | R | I |
| 2.2 | Perancangan UI/UX dan *prototype* | C | A/R | I | I | C |
| 3.1 | Penyiapan lingkungan pengembangan | C | I | R | A | I |
| 3.2 | Implementasi autentikasi, RBAC, dan katalog inti | I | C | A/R | I | I |
| 3.3 | Implementasi keranjang, *checkout*, dan pesanan | I | R | A | C | I |
| 3.4 | Pembayaran manual dan konfirmasi admin | C | I | C | A/R | I |
| 3.5 | Implementasi pelacakan dan validasi pengambilan | I | R | A | I | C |
| 3.6 | Implementasi administrasi pesanan dan ekspor Excel | I | R | I | A | C |
| 3.7 | Integrasi *frontend*, *backend*, dan *database* | C | R | R | A | I |
| 4.1 | Pengujian sistem (*unit, integration, functional*) | A | R | R | R | I |
| 4.2 | Perbaikan *bug* dan pengujian regresi | A | R | R | R | I |
| 4.3 | Pelaksanaan UAT bersama klien | A | R | I | I | R |
| 5.1 | *Deployment*, pelatihan, dan serah terima akhir | A | I | I | R | C |

### 4.2 Manajemen kualitas

**Tabel 4.2. Target penerimaan bersama ADPL.** Beban uji 50 pengguna pada PRD menggantikan usulan awal MANPRO 20 pengguna.

| ID | Karakteristik | Target penerimaan | Cara ukur |
| --- | --- | --- | --- |
| KNF-01 | *Performance Efficiency* | Pada kondisi normal dan beban uji 50 pengguna bersamaan, minimal 95% permintaan halaman utama selesai dalam ≤ 3 detik. | Pengujian beban dan pencatatan waktu respons. |
| KNF-02 | *Usability / Interaction Capability* | Minimal 80% dari sekurang-kurangnya 5 peserta uji dapat menyelesaikan tugas utama—registrasi, pemesanan, dan melihat kode pengambilan—tanpa bantuan dengan skor SUS minimal 68\. | Usability testing dan kuesioner SUS. |
| KNF-03 | *Reliability* | Pada pengujian 100 transaksi simulasi yang menerima konfirmasi pembayaran berhasil, setiap transaksi hanya menghasilkan satu pengurangan stok untuk produk ready stock (nol untuk pre-order) dan satu kode pengambilan yang terkait dengan pesanan tersebut. | Pengujian integrasi pembayaran dan konsistensi data. |
| KNF-04 | *Security* | Seluruh endpoint administrasi menolak akses pengguna yang tidak berwenang. Pengujian seluruh skenario akses tanpa hak tidak boleh menemukan akses yang berhasil. | Pengujian otorisasi untuk setiap peran dan endpoint. |
| KNF-05 | *Compatibility / Flexibility* | Seluruh fungsi utama dapat digunakan pada versi stabil terkini Chrome, Firefox, dan Edge saat pengujian, serta pada lebar viewport 360 px, 768 px, dan 1366 px tanpa kehilangan fungsi utama. | Pengujian lintas browser dan ukuran layar. |
| KNF-06 | *Maintainability* | Minimal 80% dari unit kode logika bisnis yang dapat diuji tercakup oleh automated unit test, dengan seluruh pengujian yang diwajibkan lulus sebelum rilis. | Laporan cakupan pengujian dan hasil pipeline pengujian. |

**Tabel 4.3. Pengendalian mutu dan tindak lanjut.**

| Aktivitas | Kriteria dan hasil yang dapat diperiksa | Tindak lanjut |
|---|---|---|
| Analisis dan desain | Identitas kebutuhan dan modul pada Lampiran A dipetakan ke spesifikasi ADPL. | PM meminta Ekraf memeriksa revisi aturan pembatalan dan PO. |
| Implementasi inventaris | Uji langsung terhadap fungsi produksi isVariantSellable pada 8 Desember 2026 menghasilkan 4/4 sesuai: stok siap jual 2 untuk permintaan 2 diterima, stok 1 untuk 2 ditolak, PO aktif tanpa batas tanggal pada stok 0 menerima 5 unit, PO berakhir menolak 5 unit. | BE1 melanjutkan verifikasi integrasi checkout dan pembayaran pada basis data uji. |
| Integrasi dan regresi | Suite pesanan memuat pembuktian transfer, pengambilan ulang, keranjang campuran, dan rekap Excel. Tersedianya kasus uji belum membuktikan target 100 transaksi atau cakupan 80%. | Simpan keluaran pipeline, laporan cakupan, dan hasil rekonsiliasi saat rilis. |
| Uji unit dan komponen, 8 Desember 2026 | Vitest lulus 14/14 uji server (3 berkas) dan 77/77 uji web (9 berkas). Uji pembentukan XLSX membaca kembali tiga lembar, memeriksa 100 unit, subtotal Rp10.250.000, potongan Rp50.000 dan omzet Rp10.200.000 pada data uji. | Pertahankan fixture untuk regresi perhitungan rekap. |
| Cakupan layanan domain | Unit test server dengan V8 pada 13 berkas `src/features/**/*.service.ts` mengeksekusi 283 dari 1.359 baris (20,82%). Ini pengukuran lingkup layanan backend. KNF-06 menargetkan 80% logika bisnis yang dapat diuji. | Sepakati cakupan logika bisnis untuk penerimaan, lalu tambah uji layanan pesanan dan inventaris. |
| Kinerja dan pengalaman pengguna | Pengukuran beban 50 pengguna, hasil SUS, dan matriks browser/viewport belum tersedia. | FE dan PM mencatat peserta, tugas, lingkungan, durasi, dan kendala. |
| Operasi dan penerimaan | Checklist mencatat HTTPS sebagai tanggung jawab deployment. Berita acara UAT dan serah terima belum terlampir. | BE2 memeriksa endpoint produksi. PM mengarsipkan keputusan klien. |

### 4.3 Estimasi usaha dan RAB

**Tabel 4.4. Estimasi hari-orang per fase dan biaya kegiatan.** Tarif per hari-orang PM Rp200.000, FE Rp180.000, BE1 dan BE2 masing-masing Rp200.000. Setiap sel menyatakan durasi satu personel pada peran tersebut.

| Kelompok WBS | PM  (Hari-Orang) | FE  (Hari-Orang) | BE1  (Hari-Orang) | BE2  (Hari-Orang) | Total Biaya |
| ----- | :---: | :---: | :---: | :---: | :---: |
| 1.0 Analisis kebutuhan | 7 | 2 | 2 | 2 | Rp 2.560.000 |
| 2.0 Perancangan | 3 | 7 | 6 | 3 | Rp 3.660.000 |
| 3.0 Implementasi | 3 | 14 | 16 | 15 | Rp 9.320.000 |
| 4.0 Pengujian | 7 | 7 | 6 | 6 | Rp 5.060.000 |
| 5.0 Instalasi & operasi | 5 | 0 | 0 | 4 | Rp 1.800.000 |
| **Total yang harus sesuai dengan RAB** | **25** | **30** | **30** | **30** | **Rp 22.400.000** |

Contoh fase analisis: (7 × Rp200.000) + (2 × Rp180.000) + (2 × Rp200.000) + (2 × Rp200.000) = Rp2.560.000. Total keempat peran adalah 115 hari-orang. Empat puluh hari kerja merupakan panjang kalender proyek, dengan beberapa orang bekerja bersamaan.

**Tabel 4.5. Ringkasan biaya langsung dan cadangan, rupiah.**

| Pos | Dasar estimasi | Pengembangan | Pemeliharaan |
|---|---|---:|---:|
| SDM | Tabel 4.4 dan 6 × 200.000 untuk dukungan | 22.400.000 | 1.200.000 |
| VM/VPS | 145.000/bulan, dua lalu tiga bulan | 290.000 | 435.000 |
| Backup | 50.000/bulan selama lima bulan | 100.000 | 150.000 |
| Komunikasi | 75.000/bulan selama lima bulan | 150.000 | 225.000 |
| Domain | Satu tahun | 200.000 | 0 |
| Uji transaksi | Satu paket | 100.000 | 0 |
| Materi pelatihan | Satu paket | 150.000 | 0 |
| Dokumentasi dan cetak | Satu paket | 100.000 | 0 |
| Perangkat keras fisik dan lisensi stack | Memakai VM sewa dan perangkat lunak dengan estimasi biaya lisensi Rp0 | 0 | 0 |
| **Subtotal** | | **23.490.000** | **2.010.000** |

Biaya langsung Rp25.500.000 ditambah cadangan 10% (Rp2.550.000) menghasilkan **Rp28.050.000**. Ringkasan UTS pernah mencantumkan Rp27.850.000. Rincian progres mencakup backup lima bulan Rp250.000 dan memungkinkan rekonsiliasi setiap pos hingga total KAK. Angka ini tetap estimasi.

### 4.4 Jadwal dan jalur kritis

**Tabel 4.6. Milestone baseline tahun 2026.**

| Kode | Milestone | Target Tanggal | Indikator Pencapaian |
| :---: | ----- | ----- | ----- |
| M1 | Analisis kebutuhan selesai | 27 Oktober 2026 | Hasil elisitasi dan SRS awal telah disusun serta divalidasi |
| M2 | Perancangan sistem selesai | 30 Oktober 2026 | Arsitektur, desain basis data, API, dan *prototype* UI/UX tersedia |
| M3 | Fitur inti selesai | 13 November 2026 | Autentikasi, katalog, varian produk, stok, keranjang, dan *checkout* dasar tersedia |
| M4 | Integrasi utama selesai | 24 November 2026 | Integrasi pesanan, pembayaran, pelacakan, dan laporan utama selesai |
| M5 | Pengujian sistem dan perbaikan selesai | 30 November 2026 | Pengujian sistem dan regresi dilaksanakan; temuan kritis ditangani |
| M6 | UAT selesai | 3 Desember 2026 | UAT dilakukan bersama perwakilan klien dan hasil penerimaan dicatat |
| M7 | *Deployment* dan serah terima | 7 Desember 2026 | Sistem diterapkan pada server produksi, dokumentasi, dan pelatihan diserahkan |
| M8 | Batas akhir proyek | 11 Desember 2026 | Target penyelesaian proyek tercapai dan sisa pekerjaan ditinjau |

**Tabel 4.7. Jadwal aktivitas, dependensi dan perhitungan CPM.** ES/EF dan LS/LF adalah hari mulai/selesai paling awal dan paling akhir, dihitung dari hari ke-0. Float merupakan selisih LS dan ES.

| Kode | WBS | Aktivitas | Hari | Mulai | Selesai | Pendahulu | ES | EF | LS | LF | Float |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A | 1.1 | Elisitasi kebutuhan dan kajian proses bisnis | 3 | 19 Okt | 21 Okt | — | 0 | 3 | 0 | 3 | 0 |
| B | 1.2 | Penyusunan SRS dan validasi kebutuhan | 4 | 22 Okt | 27 Okt | A | 3 | 7 | 3 | 7 | 0 |
| C | 2.1 | Perancangan arsitektur, *database*, dan DPPL | 3 | 28 Okt | 30 Okt | B | 7 | 10 | 7 | 10 | 0 |
| D | 2.2 | Perancangan UI/UX dan *prototype* | 3 | 28 Okt | 30 Okt | B | 7 | 10 | 9 | 12 | 2 |
| E | 3.1 | Penyiapan lingkungan pengembangan | 2 | 2 Nov | 3 Nov | C | 10 | 12 | 10 | 12 | 0 |
| F | 3.2 | Implementasi autentikasi, RBAC, dan katalog inti | 4 | 4 Nov | 9 Nov | D, E | 12 | 16 | 12 | 16 | 0 |
| G | 3.3 | Implementasi keranjang, *checkout*, dan pesanan | 4 | 10 Nov | 13 Nov | F | 16 | 20 | 16 | 20 | 0 |
| H | 3.4 | Pembayaran manual dan konfirmasi admin | 4 | 16 Nov | 19 Nov | G | 20 | 24 | 20 | 24 | 0 |
| I | 3.5 | Implementasi pelacakan dan validasi pengambilan | 3 | 16 Nov | 18 Nov | G | 20 | 23 | 21 | 24 | 1 |
| J | 3.6 | Implementasi administrasi pesanan dan ekspor Excel | 3 | 10 Nov | 12 Nov | F | 16 | 19 | 21 | 24 | 5 |
| K | 3.7 | Integrasi *frontend*, *backend*, dan *database* | 3 | 20 Nov | 24 Nov | H, I, J | 24 | 27 | 24 | 27 | 0 |
| L | 4.1 | Pengujian sistem (*unit, integration, functional*) | 2 | 25 Nov | 26 Nov | K | 27 | 29 | 27 | 29 | 0 |
| M | 4.2 | Perbaikan *bug* dan pengujian regresi | 2 | 27 Nov | 30 Nov | L | 29 | 31 | 29 | 31 | 0 |
| N | 4.3 | Pelaksanaan UAT bersama klien | 3 | 1 Des | 3 Des | M | 31 | 34 | 31 | 34 | 0 |
| O | 5.1 | *Deployment*, pelatihan, dan serah terima akhir | 2 | 4 Des | 7 Des | N | 34 | 36 | 34 | 36 | 0 |

**Gambar 4.1. Jaringan aktivitas.**


```mermaid
flowchart LR
A --> B
B --> C
B --> D
C --> E
D --> F
E --> F
F --> G
G --> H
G --> I
F --> J
H --> K
I --> K
J --> K
K --> L
L --> M
M --> N
N --> O
```


Jalur kritis A–B–C–E–F–G–H–K–L–M–N–O memerlukan 36 hari kerja. D memiliki kelonggaran dua hari, I satu hari, dan J lima hari. Empat hari tersisa sampai tenggat proyek merupakan cadangan jadwal terpisah.

**Gambar 4.2. Gantt baseline dengan akhir pekan dikecualikan.**


```mermaid
gantt
dateFormat YYYY-MM-DD
axisFormat %d/%m
excludes weekends
A Elisitasi kebutuhan dan kajian proses bisnis :actA, 2026-10-19, 3d
B Penyusunan SRS dan validasi kebutuhan :actB, 2026-10-22, 4d
C Perancangan arsitektur database dan DPPL :actC, 2026-10-28, 3d
D Perancangan UI/UX dan prototype :actD, 2026-10-28, 3d
E Penyiapan lingkungan pengembangan :actE, 2026-11-02, 2d
F Implementasi autentikasi RBAC dan katalog inti :actF, 2026-11-04, 4d
G Implementasi keranjang checkout dan pesanan :actG, 2026-11-10, 4d
H Pembayaran manual dan konfirmasi admin :actH, 2026-11-16, 4d
I Implementasi pelacakan dan validasi pengambilan :actI, 2026-11-16, 3d
J Implementasi administrasi pesanan dan ekspor Excel :actJ, 2026-11-10, 3d
K Integrasi frontend backend dan database :actK, 2026-11-20, 3d
L Pengujian sistem (unit integration functional) :actL, 2026-11-25, 2d
M Perbaikan bug dan pengujian regresi :actM, 2026-11-27, 2d
N Pelaksanaan UAT bersama klien :actN, 2026-12-01, 3d
O Deployment pelatihan dan serah terima akhir :actO, 2026-12-04, 2d
```


### 4.5 Kurva S dan simulasi nilai hasil

**Tabel 4.8. Matriks distribusi bobot kerja W1–W8 dalam persen.** Dokumen progres membobot A–O menurut durasi aktivitas (45 hari aktivitas termasuk pekerjaan paralel). Contoh A = 3/45 × 100% = 6,67%. Basis tersebut berbeda dari 115 hari-orang untuk tarif personel. Angka tampilan dibulatkan dua desimal.

| Kode | Bobot | W1 | W2 | W3 | W4 | W5 | W6 | W7 | W8 |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| A | 6,67% | 6,67 | \- | \- | \- | \- | \- | \- | \- |
| B | 8,89% | 4,44 | 4,44 | \- | \- | \- | \- | \- | \- |
| C | 6,67% | \- | 6,67 | \- | \- | \- | \- | \- | \- |
| D | 6,67% | \- | 6,67 | \- | \- | \- | \- | \- | \- |
| E | 4,44% | \- | \- | 4,44 | \- | \- | \- | \- | \- |
| F | 8,89% | \- | \- | 6,67 | 2,22 | \- | \- | \- | \- |
| G | 8,89% | \- | \- | \- | 8,89 | \- | \- | \- | \- |
| H | 8,89% | \- | \- | \- | \- | 8,89 | \- | \- | \- |
| I | 6,67% | \- | \- | \- | \- | 6,67 | \- | \- | \- |
| J | 6,67% | \- | \- | \- | 6,67 | \- | \- | \- | \- |
| K | 6,67% | \- | \- | \- | \- | 2,22 | 4,44 | \- | \- |
| L | 4,44% | \- | \- | \- | \- | \- | 4,44 | \- | \- |
| M | 4,44% | \- | \- | \- | \- | \- | 2,22 | 2,22 | \- |
| N | 6,67% | \- | \- | \- | \- | \- | \- | 6,67 | \- |
| O | 4,44% | \- | \- | \- | \- | \- | \- | 2,22 | 2,22 |

**Tabel 4.9. Rencana penyerapan biaya langsung pengembangan dan progres fisik kumulatif.** W1–W8 mencakup pengembangan saja.

| Minggu | Biaya minggu (Rp) | Kumulatif (Rp) | Keuangan (%) | Pekerjaan (%) |
| :---: | :---: | :---: | :---: | :---: |
| W1 | Rp1.850.000 | Rp1.850.000 | 7.88% | 11.11% |
| W2 | Rp3.500.000 | Rp5.350.000 | 22.78% | 28.89% |
| W3 | Rp3.300.000 | Rp8.650.000 | 36.82% | 40.00% |
| W4 | Rp2.900.000 | Rp11.550.000 | 49.17% | 57.78% |
| W5 | Rp3.170.000 | Rp14.720.000 | 62.66% | 75.56% |
| W6 | Rp3.400.000 | Rp18.120.000 | 77.14% | 86.67% |
| W7 | Rp3.290.000 | Rp21.410.000 | 91.15% | 97.78% |
| W8 | Rp2.080.000 | Rp23.490.000 | 100.00% | 100.00% |
| **Total** | **Rp23.490.000** | **Rp23.490.000** | **100,00%** | **100,00%** |

**Gambar 4.3. Kurva S kumulatif.** Garis pertama merupakan keuangan, garis kedua pekerjaan. Nilai setiap titik tersedia di Tabel 4.9.


```mermaid
xychart-beta
 x-axis [W1, W2, W3, W4, W5, W6, W7, W8]
 y-axis "Persen kumulatif" 0 --> 100
 line [7.88,22.78,36.82,49.17,62.66,77.14,91.15,100]
 line [11.11,28.89,40,57.78,75.56,86.67,97.78,100]
```


**Tabel 4.10. Simulasi Earned Value akhir W6.** Anggaran acuan (BAC) hanya mencakup SDM. PV adalah biaya SDM yang direncanakan sampai W6. Biaya langsung seluruh pos sampai W6 di Tabel 4.9 juga mencakup Rp840.000 non-SDM. Progres berbobot biaya 80% dan AC merupakan asumsi latihan.

| Indikator | Rumus / dasar | Hasil |
| :---: | :---: | :---: |
| BAC | RAB tenaga pengembang | Rp22.400.000 |
| PV | Jumlah rencana biaya SDM W1–W6 | Rp17.280.000 |
| EV | 80% × BAC | Rp17.920.000 |
| AC | Asumsi biaya aktual simulasi | Rp18.900.000 |
| SV | EV − PV | Rp640.000 |
| CV | EV − AC | −Rp980.000 |
| SPI | EV ÷ PV | 1,037 |
| CPI | EV ÷ AC | 0,948 |

Dalam simulasi, pekerjaan yang diselesaikan bernilai Rp640.000 lebih tinggi daripada rencana pada tanggal evaluasi, tetapi menghabiskan Rp980.000 melebihi nilai hasilnya. PM perlu memeriksa hari-orang dan pekerjaan ulang pada paket kritis sebelum mengubah alokasi. Penilaian aktual memerlukan catatan biaya dan penyelesaian tiap paket.

### 4.6 Risiko dan respons

**Tabel 4.11. Register risiko usulan.** Nilai probabilitas (P) dan dampak (D) masing-masing 1–5. Skor P × D dipakai untuk prioritas rendah (1–4), sedang (5–9), tinggi (10–16), dan sangat tinggi (17–25).

| ID dan kategori | Penyebab → dampak | P × D | Pemicu | Pemilik dan respons |
|---|---|---|---|---|
| R1 · Integrasi | Bukti transfer salah cocok → pesanan keliru dinyatakan lunas | 3 × 4 = 12 | Nominal atau referensi pada bukti berbeda dari mutasi rekening | Admin menunda konfirmasi dan mencocokkan invoice dengan mutasi. BE2 menelusuri pesanan jika terjadi selisih. |
| R2 · Inventaris | Dua pembayaran memperebutkan SKU terakhir → salah serah | 3 × 5 = 15 | Konfirmasi ditolak karena stok habis | BE1 mitigasi dengan transaksi atomik dan regresi konkurensi. Admin menindaklanjuti pembayaran yang perlu rekonsiliasi. |
| R3 · Akses | Pergantian pengurus → hak admin tertinggal | 2 × 4 = 8 | Pergantian masa tugas | Super Admin meninjau akun dan mengubah peran secara manual. |
| R4 · Jadwal | Perwakilan klien tidak tersedia → penerimaan tertunda | 3 × 4 = 12 | Sesi UAT belum terjadwal menjelang N | PM menyepakati jadwal dan wakil Ekraf lebih awal. |
| R5 · Pelaporan | Campuran PO, siap jual atau status pembatalan → angka produksi keliru | 2 × 4 = 8 | Total rekap berbeda dari detail transaksi | BE2 menguji filter dan mencocokkan subtotal per SKU. |

**Tabel 4.12. Matriks probabilitas–dampak.**

| P ∖ D | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| 5 | — | — | — | — | — |
| 4 | — | — | — | — | — |
| 3 | — | — | — | R1, R4 | R2 |
| 2 | — | — | — | R3, R5 | — |
| 1 | — | — | — | — | — |

### 4.7 Komunikasi dan pengendalian perubahan

**Tabel 4.13. Rencana komunikasi.**

| Informasi | Pengirim → penerima | Media dan waktu | Hasil yang disimpan |
|---|---|---|---|
| Kemajuan, risiko dan sisa usaha | Engineer → PM | Rekap mingguan | WBS, estimasi sisa dan isu |
| Demo transaksi serta perubahan aturan | PM/engineer → Ekraf | Pertemuan akhir sprint | Masukan per KF dan keputusan |
| Insiden pembayaran | Admin → BE2 dan PM | Kanal koordinasi saat selisih ditemukan | Nomor kasus dan hasil rekonsiliasi |
| Penerimaan dan biaya | PM → sponsor dan Ekraf | Review milestone dan serah terima | Keputusan, tanggal, dokumen persetujuan |

Ekraf atau engineer mengajukan perubahan beserta alasan dan KF terkait. PM mencatat usulan, meminta estimasi dampak pada hari-orang, biaya, dependensi dan pengujian, lalu menyerahkan perubahan baseline kepada sponsor/klien untuk persetujuan. Sesudah keputusan tercatat, PM memperbarui KAK, WBS dan matriks KF. Engineer memperbarui desain dan tes. Revisi yang sudah tampak dalam kode tetap memerlukan catatan persetujuan untuk mengubah baseline formal.

**Tabel 4.14. Catatan perubahan.**

| Sumber | Perubahan | Dampak pada dokumen |
|---|---|---|
| Progres pertemuan 9 | Pembagian BE1/BE2, penyelarasan WBS dan jadwal, pencatatan VPN, penghapusan pengajuan prosedur pemulihan DB, perapian judul | OBS, jadwal dan proposal diperbarui. Alokasi biaya backup mengikuti rincian pertemuan 11. |
| Progres pertemuan 10–12 | Spesifikasi VM, tarif dan distribusi hari-orang, kurva S dan simulasi W6 | RAB direkonsiliasi dan simulasi dipisahkan dari realisasi. |
| PRD, checklist dan kode | Pickup saja, PO tanpa kuota, pembatalan menurut status dan Excel tiga lembar | Lingkup dan paket G–J mengikuti alur operasional terbaru. Dashboard grafik tetap ditunda. |

## Lampiran A · Matriks keterlacakan

**Tabel A.1. Kebutuhan → paket kerja → aktivitas → pos biaya.** Semua paket implementasi tercakup di pos SDM fase 3.0 Rp9.320.000. Pos ini dihitung sekali pada Tabel 4.4.

| ID | Kebutuhan | Modul | Aktor | WBS | Jadwal | Pos biaya |
| --- | --- | --- | --- | --- | --- | --- |
| KF-01 | Registrasi akun pembeli | Akun | Pembeli | 3.2 | F | SDM 3.0 |
| KF-02 | Autentikasi dan sesi | Akun | Pembeli, Admin, Super Admin | 3.2 | F | SDM 3.0 |
| KF-03 | Katalog dan detail varian | Katalog | Pembeli | 3.2 | F | SDM 3.0 |
| KF-04 | Keranjang, pilihan varian dan checkout | Pesanan | Pembeli | 3.3 | G | SDM 3.0 |
| KF-05 | Pemesanan pre-order dalam periode aktif | Pesanan | Pembeli | 3.3 | G | SDM 3.0 |
| KF-06 | Pengaturan periode dan estimasi pre-order | Katalog | Admin | 3.2 | F | SDM 3.0 |
| KF-07 | Pembayaran transfer bank atau QRIS manual | Pembayaran | Pembeli | 3.4 | H | SDM 3.0 |
| KF-08 | Verifikasi dan pencatatan pembayaran | Pembayaran | Admin | 3.4 | H | SDM 3.0 |
| KF-09 | Penerbitan dan tampilan kode ambil | Pengambilan | Pembeli | 3.5 | I | SDM 3.0 |
| KF-10 | Penambahan produk | Katalog | Admin | 3.2 | F | SDM 3.0 |
| KF-11 | Perubahan produk, varian dan stok | Katalog | Admin | 3.2 | F | SDM 3.0 |
| KF-12 | Pengurangan stok siap jual saat lunas | Pembayaran | Admin | 3.4 | H | SDM 3.0 |
| KF-13 | Pemeriksaan pesanan | Pesanan | Admin | 3.5 | I | SDM 3.0 |
| KF-14 | Pengarsipan produk | Katalog | Admin | 3.2 | F | SDM 3.0 |
| KF-15 | Penunjukan admin dari akun terdaftar | Akun | Super Admin | 3.2 | F | SDM 3.0 |
| KF-16 | Riwayat transaksi dan status pembayaran | Pesanan | Pembeli, Admin | 3.3 | G | SDM 3.0 |
| KF-17 | Verifikasi penyerahan sekali per pesanan | Pengambilan | Admin | 3.5 | I | SDM 3.0 |
| KF-18 | Pembatasan akses administratif | Akun | Admin, Super Admin | 3.2 | F | SDM 3.0 |
| KF-19 | Pembatalan dan kedaluwarsa pesanan | Pesanan | Pembeli, Admin | 3.3 | G | SDM 3.0 |
| KF-20 | Ekspor rekap Excel tiga lembar | Pelaporan | Admin | 3.6 | J | SDM 3.0 |
| KF-21 | Pengaturan lokasi dan jam pengambilan | Pengambilan | Admin | 3.5 | I | SDM 3.0 |

## Lampiran B · Berkas kerja dan sumber

[Berkas kerja perhitungan](lampiran-perhitungan.xlsx) memuat RAB, Gantt dengan hari aktivitas per minggu, kurva S kumulatif, dan simulasi nilai hasil W6. Angka pada lembar Monitoring untuk PV dan AC memakai dasar SDM dari catatan pertemuan 12. Data awal dapat diperiksa pada [laporan UTS MANPRO](UTS-MANPRO-C.md) dan [rekap progres pertemuan 9–12](Progres%20Project%20Kelompok%201.md). Definisi kebutuhan, use case dan desain ada pada [laporan ADPL](../adpl/report-adpl.md). Ruang lingkup penerapan dapat diperiksa pada [PRD](../../prd.md), [checklist](../../requirements.md), [layanan laporan](../../server/src/features/orders/admin/order-report.service.ts) dan [uji pesanan](../../server/test/orders.e2e-spec.ts).

Hasil ukur cakupan per berkas dan ringkasan V8 tersedia pada [lampiran cakupan unit backend](bukti-cakupan-unit.json). Lingkup pengukuran adalah layanan dalam modul fitur, tanpa pengujian E2E.

## Lampiran C · Catatan koordinasi dan penerimaan

Arsip ADPL mencatat wawancara Ekraf pada 28 September 2026 pukul 13.00 WIB, melalui Google Meet selama sekitar 60 menit. Catatan pertemuan MANPRO 9–12 mendokumentasikan perubahan perencanaan, anggaran dan simulasi. Tanggal rapat kelompok, daftar hadir, keputusan penerimaan UAT, dan berita acara serah terima belum tercantum dalam berkas tersebut. Lampiran ini dapat dilengkapi dari notulen asli serta lembar pengesahan PM dan sponsor.
