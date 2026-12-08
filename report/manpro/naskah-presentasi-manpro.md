# Naskah UAS Manajemen Proyek · SIMBA

**Kelompok 1 · ±8 menit sebelum tanya jawab.** Pembagian berikut untuk sesi presentasi. Laporan menetapkan Muhammad sebagai PM. Pemetaan nama ke tiga jabatan teknis masih perlu dikonfirmasi kelompok.

| Pembicara | Slide | Pokok bahasan |
|---|---|---|
| Muhammad Fazattaqwa | 1, 7 | Revisi UTS, risiko dan keputusan proyek |
| Helmy Luqmanulhakim | 2–3 | Estimasi usaha, tarif dan anggaran |
| Cornelius Louis Nathan | 4–5 | Kurva S dan Earned Value |
| Galang Krisna Pramudya | 6, 8 | Bukti mutu dan keterlacakan |

### Slide 1 · SIMBA — Muhammad · 45 detik

Selamat pagi, Bapak dan Ibu. Kami dari Kelompok 1 akan mempresentasikan pengelolaan proyek Sistem Informasi Merchandise BEM FT UNESA, atau SIMBA. Saya Muhammad, bersama Helmy, Cornelius, dan Galang. Sejak UTS, kami memperjelas pembagian tanggung jawab kedua backend engineer dan menyelaraskan paket kerja dengan jadwal. Ada juga revisi yang langsung memengaruhi anggaran dan pekerjaan. Backup perlu dibiayai selama lima bulan, pembayaran diperiksa manual oleh Admin Ekraf, dan rekap penjualan disediakan dalam Excel. Helmy akan menjelaskan cara kami memperkirakan usaha untuk lingkup tersebut.

### Slide 2 · Empat personel membutuhkan 115 hari-orang — Helmy · 55 detik

Ukuran lingkup kami adalah 21 kebutuhan fungsional dalam enam modul. Untuk mengestimasi usaha, kami memecah lingkup itu menjadi 15 paket kerja dan menjumlahkan hari tiap peran. PM membutuhkan 25 hari, sedangkan frontend dan masing-masing dari dua backend membutuhkan 30 hari. Totalnya 115 hari-orang. Karena empat personel dapat bekerja paralel, kalender pengembangannya delapan minggu atau 40 hari kerja, dari 19 Oktober sampai 11 Desember 2026. Asumsi tarif harian frontend Rp180.000, sedangkan PM dan kedua backend Rp200.000. Dengan tarif ini, biaya tenaga pengembangan mencapai Rp22.400.000.

### Slide 3 · Total estimasi anggaran Rp28.050.000 — Helmy · 55 detik

Untuk membaca RAB, lihat dulu dua kolom waktunya. Pengembangan membutuhkan Rp23.490.000, termasuk tenaga kerja, infrastruktur, dan kebutuhan sekali bayar seperti domain dan pelatihan. Tiga bulan pemeliharaan menambah Rp2.010.000, termasuk enam hari-orang dukungan. Itu menjelaskan mengapa VM, backup, dan komunikasi muncul di kedua kolom. Jika dijumlahkan, biaya langsungnya Rp25.500.000. Kami menambahkan cadangan risiko 10 persen, yaitu Rp2.550.000, sehingga total usulannya Rp28.050.000. Selanjutnya Cornelius akan menunjukkan kapan biaya pengembangan itu direncanakan terpakai.

### Slide 4 · Kurva S rencana pengembangan — Cornelius · 60 detik

Perhatikan minggu keenam. Pada titik yang sama, rencana pekerjaan sudah 86,67 persen, sementara rencana keuangan 77,14 persen. Kedua garis memakai satuan persen, tetapi pembaginya berbeda. Kemajuan pekerjaan dibobot menurut durasi aktivitas, sedangkan keuangan mengikuti alokasi biaya pengembangan Rp23.490.000. Karena itu tinggi garis tidak bisa langsung dipakai untuk menyimpulkan penghematan. Keduanya adalah kurva rencana. Jadwal menargetkan fitur inti pada 13 November, integrasi utama 24 November, UAT 3 Desember, dan serah terima 7 Desember. Jarak ke tenggat 11 Desember memberi cadangan empat hari kerja.

### Slide 5 · Simulasi W6 — Cornelius · 75 detik

Sekarang kita uji satu skenario. Kami membatasi simulasi pada tenaga kerja, dengan anggaran dasar atau BAC Rp22.400.000. Sampai minggu keenam, nilai kerja yang direncanakan, PV, Rp17.280.000. Jika 80 persen pekerjaan berbobot biaya sudah selesai, nilai hasilnya, EV, Rp17.920.000. Misalkan biaya yang sudah dipakai, AC, Rp18.900.000. Selisih EV dengan PV positif Rp640.000 dan SPI 1,037. Artinya, nilai pekerjaan sedikit melampaui rencana. Namun EV dikurangi AC menghasilkan minus Rp980.000 dan CPI 0,948. Setiap rupiah biaya menghasilkan sekitar 95 sen nilai kerja yang dianggarkan. PM perlu memeriksa pemakaian hari-orang dan pekerjaan ulang pada jalur kritis sebelum memindahkan personel. Galang akan membahas hasil mutu yang benar-benar sudah diukur.

### Slide 6 · Target ISO/IEC 25010 dan bukti pengendalian mutu — Galang · 65 detik

Pada pengujian 8 Desember, 14 dari 14 tes server dan 77 dari 77 tes web lulus. Salah satu pemeriksaan konkret mencocokkan 100 unit pada rekap Excel, dari subtotal Rp10.250.000 menjadi omzet Rp10.200.000 setelah diskon. Namun saat cakupan 13 layanan backend diukur, baru 283 dari 1.359 baris tercakup, atau 20,82 persen. Target kami 80 persen logika bisnis. Untuk kinerja, masih diperlukan uji 50 pengguna guna memeriksa apakah setidaknya 95 persen permintaan selesai dalam tiga detik. Untuk kemudahan penggunaan, formulir sudah siap, tetapi hasil UAT dan SUS belum tersedia. Pengujian 100 transaksi, bukti otorisasi rilis, dan matriks lintas browser juga perlu dilengkapi. Saya serahkan kembali ke Muhammad untuk risiko prioritas.

### Slide 7 · Risiko prioritas dan pengendalian perubahan — Muhammad · 65 detik

Pada matriks, probabilitas dan dampak masing-masing dinilai satu sampai lima. Risiko tertinggi adalah R2, perebutan stok terakhir, dengan skor tiga kali lima, yaitu 15. BE1 menguji dua konfirmasi yang bersaing agar satu unit hanya terjual sekali. Untuk R1, Admin mencocokkan bukti dengan mutasi rekening. Untuk R4, PM menyepakati jadwal UAT dengan wakil Ekraf. Keduanya berskor 12. Engineer melapor mingguan ke PM, sedangkan Ekraf menerima demo tiap akhir sprint. Selisih pembayaran segera diteruskan ke BE2 dan PM. Jika Ekraf meminta perubahan, kami catat KF terkait, hitung dampaknya pada biaya, waktu, dan pengujian, lalu minta persetujuan sponsor atau klien sebelum memperbarui WBS, desain, dan tes. Galang akan menunjukkan bagaimana satu KF bisa ditelusuri.

### Slide 8 · Keterlacakan 21 kebutuhan ke biaya implementasi — Galang · 55 detik

Ambil KF-12, pengurangan stok barang siap jual. Di ADPL stok berkurang ketika Admin mengonfirmasi pembayaran. Karena itu, di Manpro KF-12 mengikuti paket pembayaran manual, WBS 3.4, aktivitas H tanggal 16 sampai 19 November. Biayanya masuk pos tenaga kerja fase implementasi 3.0. Angka Rp9.320.000 adalah total fase yang dipakai bersama seluruh baris. Menjumlahkannya lagi untuk setiap paket akan menggandakan anggaran. Dengan cara yang sama, 21 KF dapat ditelusuri memakai aktor Pembeli, Admin, dan Super Admin serta enam modul yang disepakati di ADPL. Terima kasih. Kami berempat siap menjawab pertanyaan.

## Latihan tanya jawab

| Pertanyaan dosen | Jawaban lisan | Penjawab awal dan rujukan laporan |
|---|---|---|
| Dari mana angka 115 hari-orang? Apakah empat orang bekerja penuh selama delapan minggu? | Kami menjumlahkan alokasi per peran, yaitu 25 + 30 + 30 + 30. Empat orang selama 40 hari menyediakan kapasitas nominal 160 hari-orang. Tabel estimasi membebankan 115 sesuai kebutuhan fase. | Helmy · §4.1, §4.3 Tabel 4.4 |
| Mengapa jalur kritis 36 hari kalau kalender 40 hari? | Rangkaian aktivitas yang menentukan tanggal serah terima menggunakan 36 hari kerja. Empat hari antara target serah terima dan tenggat merupakan cadangan jadwal proyek. | Muhammad · §4.4 |
| Mengapa ada tiga angka anggaran yang berbeda? | Rp28.050.000 mencakup pengembangan, pemeliharaan, dan cadangan. Rp23.490.000 hanya untuk pengembangan dan menjadi dasar kurva keuangan. Rp22.400.000 hanya tenaga kerja pengembangan dan menjadi BAC simulasi. | Helmy · §4.3–4.5 |
| Mengapa PV W6 tidak sama dengan angka rupiah pada kurva keuangan? | Rencana keuangan W6 mencakup Rp18.120.000. Setelah komponen non-SDM Rp840.000 dikeluarkan, PV tenaga kerja menjadi Rp17.280.000. | Cornelius · §4.5 Tabel 4.9–4.10 |
| Apakah SPI 1,037 berarti proyek pasti selesai lebih cepat? | SPI membandingkan nilai hasil dengan nilai rencana pada W6. Itu hanya satu titik simulasi. Untuk memprediksi tanggal selesai, PM tetap memeriksa aktivitas yang tersisa pada jalur kritis. | Cornelius · §4.4–4.5 |
| Jika seluruh tes lulus, mengapa target mutu masih terbuka? | Kelulusan dihitung dari tes yang dijalankan. Cakupan mengukur bagian kode yang dijangkau. Bukti lain yang masih diperlukan mencakup uji beban, hasil lintas browser, dan UAT dengan sedikitnya lima peserta, minimal 80 persen mandiri serta SUS minimal 68. | Galang · §4.2 Tabel 4.2–4.3 |
| Jika Ekraf meminta grafik omzet setelah melihat demo, apakah tim langsung membuatnya? | Grafik omzet termasuk lingkup yang ditunda. PM mencatat usulan dan kaitannya dengan kebutuhan pelaporan, menganalisis dampak, lalu membawa keputusan ke sponsor atau klien. Jadwal, WBS, dan pengujian diperbarui setelah disetujui. | Muhammad · lingkup pekerjaan dan §4.7 |
| Bagaimana membuktikan ekspor Excel punya alokasi pengerjaan? | KF-20 ditelusuri ke WBS 3.6, aktivitas J tanggal 10–12 November dan pos SDM fase 3.0. Lampiran A menunjukkan hubungan tersebut. | Galang · Lampiran A dan §4.4 |

Bahan latihan: [Slide Manpro](presentasi-manpro.pptx) · [Laporan Manpro](report-manpro.md) · [Lampiran perhitungan](lampiran-perhitungan.xlsx).
