# Pemeriksaan rubrik UAS SIMBA

Pemeriksaan 8 Desember 2026 menggunakan rubrik ADPL dan MANPRO, arsip UTS, catatan progres, checklist serta sumber program. Tabel menunjukkan letak bukti dan batas kesimpulannya. Nilai akademik ditentukan oleh dosen.

## Analisis dan Desain Perangkat Lunak

| Komponen | Bobot | Bukti tersedia | Yang masih bergantung pada kelompok |
|---|---:|---|---|
| Class diagram desain | 20% | §6 menghubungkan entitas, layanan, controller, tipe, operasi, visibilitas, pewarisan DTO dan relasi dengan kardinalitas. | Jelaskan perbedaan perilaku pada service dan data pada record saat ditanya. |
| Sequence dan state machine | 20% | §5 memuat 12 urutan interaksi, termasuk rollback stok dan pengambilan atomik. §7 memetakan lima status pesanan. | Demonstrasikan lintasan lunas → diambil dan contoh kode ditolak setelah dipakai. |
| Basis data | 15% | §8 dan Lampiran A memetakan 16 tabel, PK/FK, tipe, nullability dan arti atribut. Snapshot harga dan SKU menjelaskan kebutuhan riwayat. | Gunakan satu invoice data uji jika memperagakan kaitan order dengan order_items. |
| Arsitektur dan antarmuka | 15% | §9–10 memperlihatkan batas SPA/API/database, deployment, navigasi dan 12 wireframe. | Bukti produksi diperlukan hanya untuk menyatakan aplikasi telah dipasang dan diakses melalui HTTPS. |
| Matriks keterlacakan | 10% | §11 menghubungkan 21 KF dengan UC, diagram, kelas, tabel dan layar. | Konfirmasikan ruang lingkup baru pada walkthrough Ekraf. |
| Konsistensi dan kualitas dokumen | 10% | §2 membandingkan hasil UTS dengan desain baru. ID dan lingkup modul sesuai dengan Lampiran A MANPRO. | Pisahkan tanda tangan kebutuhan UTS dari persetujuan revisi. Saat mengekspor, periksa keterbacaan dan batas 40 halaman di luar lampiran. |
| Presentasi dan tanya jawab | 10% | Diagram, sketsa dan skenario dapat dipakai sebagai materi demonstrasi. | Penilaian ini memerlukan presentasi oleh anggota kelompok. Latih penjelasan kapan stok berubah dan bagaimana pesanan ganda dicegah. |

[Dokumen desain](adpl/report-adpl.md) · [Rubrik ADPL](adpl/Ketentuan%20UTS%20dan%20UAS%20Analisis%20dan%20Desain%20Perangkat%20Lunak.docx.md)

## Manajemen Proyek

| Komponen | Bobot | Bukti tersedia | Yang masih bergantung pada kelompok |
|---|---:|---|---|
| KAK dan proposal | 10% | Bagian 1–2 menetapkan enam modul, tim empat orang, 40 hari kerja dan estimasi Rp28.050.000. | Persetujuan pendanaan diperlukan jika estimasi akan dinyatakan sebagai dana disetujui. |
| Project Charter | 10% | Bagian 3 memuat tujuan, pihak terkait, target, batasan, estimasi dan nama penandatangan. | Tanggal serta tanda tangan PM dan sponsor. |
| WBS, OBS dan RACI | 15% | §4.1 menyajikan struktur organisasi dan 15 paket. Tiap paket memiliki satu pemilik keputusan A atau A/R. | Konfirmasi pemegang peran FE, BE1 dan BE2 dari pembagian kerja aktual. |
| Waktu | 15% | §4.4 memuat dependensi, hitungan maju/mundur, float, milestone dan Gantt. Jalur kritis 36 hari menyisakan empat hari kerja sampai tenggat. | Lampirkan catatan aktual hanya untuk milestone yang diklaim telah tercapai. |
| Biaya | 15% | §4.3 dan berkas kerja memisahkan 115 hari-orang pengembangan, operasi, pemeliharaan dan cadangan. | Bukti pengeluaran dan alokasi waktu diperlukan bila menyajikan realisasi. |
| Kurva S dan Earned Value | 10% | §4.5 dan lembar Monitoring membedakan progres biaya/pekerjaan, keduanya mencapai 100% pada W8. Simulasi W6 memberi SPI 1,037 dan CPI 0,948. | Simulasi memenuhi butir rubrik. Catatan biaya aktual diperlukan hanya bila menggantinya dengan realisasi. |
| Kualitas | 5% | §4.2 menyajikan hasil uji unit server/web, pemeriksaan isi Excel, dan pengukuran cakupan layanan backend. | Bukti UAT, NFR dan uji integrasi pada versi yang diserahkan masih diperlukan untuk menyatakan target penerimaan terpenuhi. |
| Risiko dan komunikasi | 10% | §4.6–4.7 memuat register, matriks probabilitas/dampak, PIC, pemicu, komunikasi, serta prosedur perubahan. | Notulen bertanggal, peserta, keputusan dan tindak lanjut atas perubahan lingkup. |
| Konsistensi dan kualitas dokumen | 10% | Matriks Lampiran A, berkas kerja Lampiran B dan sumber progres menautkan kebutuhan, pekerjaan, jadwal dan biaya. | Gabungkan berita acara serta daftar hadir asli ke Lampiran C. |

[Laporan proyek](manpro/report-manpro.md) · [Rubrik MANPRO](manpro/%28Untuk%20UTS%20dan%20UAS%29Template%20Dokumen%20Laporan%20Manajemen%20Proyek.docx.md)

## Bukti yang perlu dikumpulkan

1. **Pengesahan dan walkthrough.** Simpan charter bertanggal dengan tanda tangan Muhammad Fazattaqwa (PM) dan Diha Anfeu Nio Julaynda (sponsor), serta lembar persetujuan revisi dari Ekraf. Catat keputusan untuk pembayaran manual, PO tanpa kuota, pembatalan setelah lunas dan laporan Excel. Bukti wawancara, cuplikan laporan keuangan/data produk, dan lembar Oktober sudah ada dalam arsip ADPL UTS.
2. **UAT dan SUS.** Untuk setiap peserta catat tanggal, versi aplikasi, peran, tugas, hasil, bantuan yang diberikan, kendala, perbaikan, dan hasil uji ulang. Gunakan sedikitnya lima peserta untuk target ≥80% menyelesaikan tugas tanpa bantuan, simpan jawaban SUS dan perhitungan target ≥68. Rekap penerimaan oleh klien terhadap target charter ≥90% secara terpisah. Sertakan persetujuan akhir Ekraf.
3. **Bukti teknis saat rilis.** Arsipkan hasil E2E pada basis data uji, laporan 100 transaksi untuk stok dan kode ambil, hasil uji hak akses per peran, serta uji beban 50 pengguna dengan persentase respons ≤3 detik. Catat versi Chrome, Firefox dan Edge serta hasil layar 360, 768 dan 1366 piksel. Catat cakupan logika bisnis yang disepakati. Untuk klaim deployment siapkan URL, hasil pemeriksaan HTTPS dan tanggal pemeriksaan.
4. **Pelaksanaan proyek.** Lampirkan notulen asli beserta tanggal, daftar hadir, pembagian peran dan keputusan. Jika sudah dilakukan, lampirkan berita acara pelatihan/serah terima serta panduan yang diterima. Pakai data transaksi uji atau samarkan identitas pembeli pada bukti layar. Tanggal rencana pada Gantt dan bukti eksekusi aktual dicatat terpisah.
5. **Pengumpulan kelas.** Siapkan PDF ADPL sesuai penamaan ketentuan, dokumen desain final dan sumber diagram/mockup. Gunakan A4 untuk MANPRO. Periksa nomor tabel/gambar dan hasil render Mermaid pada PDF sebelum diserahkan. Kedua laporan kerja masih dalam format Markdown.
