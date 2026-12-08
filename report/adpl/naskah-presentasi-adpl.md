# Naskah UAS Analisis dan Desain Perangkat Lunak · SIMBA

**Kelompok 5 · ±7 menit sebelum tanya jawab.** Gunakan satu contoh sepanjang presentasi: seorang Pembeli memesan satu kaus siap jual, membayar melalui transfer, lalu mengambilnya di konter. Contoh ini dipakai untuk menjelaskan desain.

| Pembicara | Slide | Pokok bahasan |
|---|---|---|
| Helmy Luqmanulhakim | 1–2, 7–8 | Revisi UTS, kelas, pengalaman pengguna dan keterlacakan |
| Galang Krisna Pramudya | 3–6 | Urutan konfirmasi, status pesanan, data dan deployment |

### Slide 1 · SIMBA — Helmy · 45 detik

Selamat pagi, Bapak dan Ibu. Saya Helmy bersama Galang dari Kelompok 5. Kami merancang Sistem Informasi Merchandise BEM FT UNESA, atau SIMBA, untuk mendukung penjualan merchandise oleh Ekraf. Bayangkan seorang Pembeli memesan satu kaus dan ingin mengambilnya di konter. Sejak UTS, desain kami memperjelas siapa yang memeriksa pembayaran dan kapan stok kaus berkurang. Admin memeriksa bukti transfer atau QRIS secara manual. Kami juga memisahkan aturan barang siap jual dan pre-order, menetapkan aturan pembatalan, serta menambahkan pengarsipan produk dan rekap Excel. Mari kita ikuti pesanan kaus tadi dari sisi desain.

### Slide 2 · Class diagram desain transaksi — Helmy · 50 detik

Pada diagram ini, mulailah dari OrderRow di kanan dan lihat hubungannya dengan OrderItemRow. Satu pesanan memiliki sedikitnya satu baris item. Jika kaus dipesan hari ini dan harganya berubah besok, invoice tetap memakai harga yang disalin saat checkout. Di sisi layanan, OrdersService menangani pembuatan pesanan dan pembatalan oleh Pembeli. Ketika Admin memeriksa pembayaran atau kode pengambilan, permintaannya masuk melalui AdminOrdersController dan diteruskan ke OrdersAdminService. Jadi kita tahu di mana aturan transaksi dijalankan dan di mana hasilnya disimpan. Galang akan menunjukkan urutan saat Admin menekan tombol konfirmasi.

### Slide 3 · UC-05: Admin mengonfirmasi pembayaran — Galang · 60 detik

Kita mulai ketika Pembeli sudah mengunggah bukti transfer. Admin memeriksa bukti, kemudian mengonfirmasi lewat antarmuka. Controller meneruskannya ke layanan, yang mengunci pesanan dan memeriksa apakah statusnya masih pending_payment. Untuk kaus siap jual, sistem memperbarui stok, mencatat pelunasan, dan menerbitkan satu kode ambil dalam satu transaksi. Jika unit terakhir sudah terjual, seluruh perubahan dibatalkan. Jika Admin mengulangi konfirmasi setelah berhasil, status pesanan sudah berubah sehingga stok tidak terpotong dua kali. Untuk produk pre-order, langkah pengurangan stok gudang dilewati. Diagram ini menyoroti KF-08, KF-09, dan KF-12. Sebelas sequence diagram lainnya tersedia di bagian 5 laporan.

### Slide 4 · State machine pesanan — Galang · 55 detik

Sekarang baca pesanan yang sama sepanjang waktu. Checkout menciptakan pending_payment. Bukti yang sudah dikirim masih perlu diperiksa Admin agar status berubah menjadi paid. Pesanan lunas dapat masuk processing, atau langsung diselesaikan di konter jika invoice dan kode cocok. Dari paid maupun processing, verifikasi serah terima mengubah status menjadi completed. Pembeli boleh membatalkan saat masih menunggu pembayaran. Setelah lunas dan sebelum selesai, pembatalan hanya dapat dilakukan Admin. Sistem mengembalikan stok kaus siap jual, menghapus kode ambil, dan menyimpan bukti serta waktu pelunasan untuk tindak lanjut refund manual. Completed dan cancelled mengakhiri siklus pesanan.

### Slide 5 · Skema relasional dan kamus data — Galang · 50 detik

Satu desain kaus dapat punya beberapa ukuran, sehingga products dipisahkan dari product_variants. Saat Pembeli memilih satu ukuran, orders menyimpan identitas invoice dan order_items menyimpan rincian barang. Perhatikan unit_price. Angka itu disalin saat checkout sehingga perubahan harga katalog tidak mengubah nilai transaksi lama. Kolom sale_type juga disalin agar aturan stok tetap diketahui saat pesanan dibatalkan. Di tabel orders, order_number wajib dan unik. Pickup_code juga unik, tetapi boleh kosong selama pesanan menunggu pembayaran. Kapasitas kolomnya 12 karakter, sedangkan kode yang diterbitkan aplikasi panjangnya enam karakter.

### Slide 6 · Arsitektur berlapis dan deployment SIMBA — Galang · 50 detik

Dari perangkat Pembeli, browser memuat aplikasi React/Vite dari hosting web. Ketika Pembeli membuka pesanan, aplikasi memanggil API NestJS melalui REST. Controller menerima permintaan, layanan menjalankan aturan, dan Drizzle mengakses PostgreSQL. Dengan susunan ini, aturan seperti penerbitan kode ambil tetap berlaku untuk setiap permintaan yang masuk ke API. Pada sisi operasi, profil deploy menjalankan migrasi saat layanan dimulai. Data observabilitas diteruskan melalui OTel Collector ke OpenObserve. Diagram menunjukkan rancangan penempatan komponen. Hosting frontend dan terminasi HTTPS produksi masih memerlukan bukti verifikasi lingkungan. Sekarang Helmy akan kembali ke layar yang dilihat Pembeli dan Admin.

### Slide 7 · Antarmuka pembelian dan pengambilan di konter — Helmy · 50 detik

Di mockup kiri, Pembeli sudah memilih ukuran kaus dan masuk dari keranjang ke checkout. Pembeli bisa memeriksa jumlah, total, lokasi, dan jam konter sebelum membuat pesanan. Di mockup tengah, detail pesanan memperlihatkan invoice serta instruksi bayar. Pembeli mengirim bukti dan menunggu konfirmasi. Setelah lunas, kode ambil muncul di halaman pesanan. Di mockup kanan, Admin meminta nomor invoice dan kode itu ketika Pembeli datang, lalu memverifikasi serah terima. Dengan urutan ini, Pembeli tahu kapan boleh datang dan Admin bisa memastikan pesanan yang diserahkan sesuai.

### Slide 8 · Keterlacakan desain lintas enam modul — Helmy · 55 detik

Sebagai penutup, kita telusuri tindakan terakhir tadi. Kebutuhannya adalah KF-17, verifikasi penyerahan sekali per pesanan. Use case-nya UC-08, layanannya OrdersAdminService, tabel yang berubah adalah orders, dan halaman petugasnya /admin/orders. Dari satu baris ini kita bisa menemukan diagram yang perlu diperiksa jika aturan konter berubah. Slide menampilkan satu contoh dari masing-masing modul Akun, Katalog, Pesanan, Pembayaran, Pengambilan, dan Pelaporan. Bagian 11 laporan memuat seluruh KF-01 sampai KF-21. Pembeli bertransaksi, Admin mengoperasikan toko, dan Super Admin mengelola hak administratif. Terima kasih. Kami berdua siap menjawab pertanyaan.

## Latihan tanya jawab

| Pertanyaan dosen | Jawaban lisan | Penjawab awal dan rujukan laporan |
|---|---|---|
| Apa bukti Ekraf menyetujui revisi pembayaran? | Arsip memuat validasi kebutuhan versi UTS. Persetujuan revisi Desember dan hasil UAT belum terdokumentasi. Untuk memastikan penerimaan, tim perlu menunjukkan alur manual kepada Ekraf dan mencatat keputusan mereka pada lembar revisi. | Helmy · §2–3, arsip UTS |
| Mengapa memilih UC-05 untuk ditampilkan? | UC-05 menghubungkan tindakan Pembeli dan Admin dengan tiga akibat yang harus konsisten, yaitu status lunas, stok siap jual dan kode ambil. Di sini terlihat alasan desain memerlukan transaksi atomik. | Galang · §4–5, UC-05 |
| Bagaimana jika dua Pembeli berhasil checkout untuk kaus terakhir? | Checkout memeriksa stok tanpa mereservasi. Saat pelunasan dikonfirmasi, pengurangan stok dan perubahan pesanan dilakukan secara atomik. Jika stok sudah habis, konfirmasi lainnya gagal dan pesanan itu tidak mendapat kode ambil. | Galang · §4–5, UC-04 dan UC-05 |
| Mengapa pre-order boleh saat stok nol? Bisakah digabung dengan kaus siap jual? | PO menerima pesanan selama periode pemesanannya aktif dan tidak memakai persediaan siap jual. Keranjang campuran ditolak saat checkout sehingga Pembeli membuat pesanan terpisah. | Helmy · §3–4, UC-04 |
| Kalau kode pengambilan dipakai lagi, apa yang terjadi? | Verifikasi pertama yang berhasil mengubah paid atau processing menjadi completed secara atomik. Permintaan berikutnya tidak punya status sumber yang sah untuk serah terima kedua. | Galang · §4 UC-08 dan §7 |
| Mengapa menyimpan harga di order_items jika produk sudah menyimpan harga? | Harga katalog mewakili harga penawaran saat ini. Harga di order_items merekam harga yang disepakati saat checkout. Invoice dan rekap historis tetap dapat dibaca setelah harga berubah atau produk diarsipkan. | Galang · §8 dan Lampiran A |
| Jika Admin membatalkan setelah pembayaran, apakah uang otomatis kembali? | Admin dapat membatalkan pesanan paid atau processing. Sistem memulihkan stok siap jual dan mencabut kode ambil. Waktu bayar dan bukti tetap tersimpan agar petugas dapat menindaklanjuti refund di luar aplikasi. | Helmy · §3 dan §7 |
| Bagaimana menghubungkan satu fitur dengan presentasi Manpro? | Gunakan KF-20. Pada ADPL, ekspor ditelusuri ke UC-11, OrderReportService, orders dan order_items, lalu halaman /admin/orders. Pada Manpro, ID yang sama masuk WBS 3.6, aktivitas J, pada pos SDM implementasi. | Helmy · §11 ADPL dan Lampiran A Manpro |

Bahan latihan: [Slide ADPL](presentasi-adpl.pptx) · [Laporan ADPL](report-adpl.md) · [Matriks kebutuhan ke biaya di laporan Manpro](../manpro/report-manpro.md).
