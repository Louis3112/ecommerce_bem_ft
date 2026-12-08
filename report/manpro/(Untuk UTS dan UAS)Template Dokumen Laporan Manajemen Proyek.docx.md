# **TEMPLATE DOKUMEN MANAJEMEN PROYEK** 

**UNIVERSITAS NEGERI SURABAYA (UNESA)**

## **PETUNJUK UMUM PENGISIAN**

* Hapus seluruh teks petunjuk (bertanda "Tuliskan/Uraikan/Jelaskan") dan teks contoh setelah diganti isi milik kelompok.  
* KAK, Proposal, dan Project Charter memiliki fungsi berbeda sehingga boleh memuat informasi yang serupa, namun ditulis sesuai fungsinya masing-masing (bukan salin-tempel). Rincian teknis biaya, jadwal, dan SDM dituangkan di Bagian 4\.  
* Angka kunci harus konsisten di semua bagian: durasi proyek, tanggal milestone, jumlah personel, dan total anggaran (KAK \= Proposal \= Charter \= SDPLN).  
* Apabila menggunakan project yg sama dengan matakuliah ADPL : Studi kasus, kebutuhan fungsional, dan modul sistem harus sama dengan Dokumen Desain PL (mata kuliah ADPL) milik kelompok yang sama.  
* Setiap tabel dan gambar diberi nomor dan judul (misal: Tabel 4.1 Work Breakdown Structure); format kertas A4.  
* Tahap pengerjaan dokumen mengikuti tabel berikut:

| Tahap | Bagian yang Dikerjakan | Catatan |
| :---- | :---- | :---- |
| **UTS** | • Cover & Daftar Singkatan • Bagian 1: KAK (A–J) • Bagian 2: Proposal Proyek • Bagian 3: Project Charter (ditandatangani) • Bagian 4 butir 1: Manajemen SDM (OBS, WBS, RACI) • Bagian 4 butir 4: Manajemen Waktu (milestone, network diagram & jalur kritis, Gantt chart) | RAB pada KAK/Proposal dan Estimated Costs pada Charter cukup berupa perkiraan kasar.  |
| **UAS** | • Bagian 4 butir 3: Manajemen Biaya (estimasi, RAB rinci) • Bagian 4 butir 5: Kurva S & Earned Value • Bagian 4 butir 2: Manajemen Kualitas • Bagian 4 butir 6–7: Manajemen Risiko, Komunikasi & Pengendalian Perubahan • Lampiran | Perbarui RAB Detailed pada Proposal dan Estimated Costs pada Charter sesuai hasil estimasi. Dokumen dikumpulkan utuh (Bagian 1–4) dan dinilai dengan rubrik di akhir dokumen. |

  ●      Setelah UTS, pertemuan kelas dipakai untuk konsultasi progres kelompok dengan target berikut. 

| Pertemuan | Target Progres | Yang Ditunjukkan saat Konsultasi |
| :---- | :---- | :---- |
| **9** | Revisi dokumen tahap UTS dan estimasi ukuran & usaha | Tabel perubahan dokumen UTS (pengerjaan mandiri perkelompok) |
| **10** | Rencana Anggaran Biaya rinci | Kebutuhan perangkat keras, perangkat lunak, kegiatan, dan ringkasan anggaran; RAB Proposal dan Estimated Costs Charter diperbarui (pengerjaan mandiri perkelompok) |
| **11** | Kurva S | Matriks bobot per sub-task WBS; Kurva S keuangan dan pekerjaan mencapai 100% (pengerjaan mandiri perkelompok) |
| **12** | Simulasi Earned Value | Perhitungan PV, EV, AC, SV, CV, SPI, CPI pada satu titik evaluasi beserta interpretasinya (pengerjaan mandiri perkelompok) |
| **13** | Manajemen Kualitas | Perencanaan Mutu (target ISO/IEC 25010, sama dengan dokumen ADPL) dan Pengendalian Mutu (progres dikelas) |
| **14** | Manajemen Risiko, Komunikasi & Pengendalian Perubahan | Risk register, matriks probabilitas–dampak, rencana respons; rencana komunikasi dan prosedur perubahan (pengerjaan mandiri perkelompok) |
| **15** | Lampiran dan cek konsistensi | Matriks keterlacakan; angka kunci sama di semua bagian; nama sistem, aktor, dan ID kebutuhan sama dengan dokumen ADPL (pengerjaan mandiri perkelompok) |
| **16** | UAS: pengumpulan final | Dokumen Bagian 1–4 utuh beserta lampiran, siap dinilai dengan rubrik (penilaian perkelompok offline dikelas) |

   


## **HALAMAN JUDUL / COVER**

\[ LOGO UNIVERSITAS NEGERI SURABAYA (UNESA) \]

DOKUMEN FINAL PROJECT  
MATA KULIAH MANAJEMEN PROYEK PERANGKAT LUNAK  
PEMBUATAN \[NAMA APLIKASI / SISTEM\]  
BERBASIS \[PLATFORM, MISAL: WEB / ANDROID / DESKTOP\]  
PADA \[NAMA INSTANSI / LOKASI TARGET\]

Disusun Oleh (Kelompok \[No.\]):  
1\. \[Nama Anggota 1\] \- \[NIM Anggota 1\]  
2\. \[Nama Anggota 2\] \- \[NIM Anggota 2\]  
3\. \[Nama Anggota 3\] \- \[NIM Anggota 3\]

Dosen Pengampu: \[Nama Dosen\]

Program Studi \[S1 Teknik Informatika / S1 Pendidikan Teknologi Informasi\]  
Fakultas Teknik  
Universitas Negeri Surabaya  
Surabaya  
\[Tahun\]

## **DAFTAR SINGKATAN**

*(Pertahankan singkatan yang dipakai dalam dokumen kelompok, hapus yang tidak dipakai, dan tambahkan singkatan lain bila ada.)*

| Singkatan | Kepanjangan / Keterangan |
| :---- | :---- |
| **AC** | Actual Cost – biaya aktual yang sudah dikeluarkan |
| **ADPL** | Analisis dan Desain Perangkat Lunak (mata kuliah pasangan proyek akhir) |
| **AON** | Activity on Node – notasi diagram jaringan dengan aktivitas pada simpul |
| **APBD** | Anggaran Pendapatan dan Belanja Daerah |
| **COCOMO** | Constructive Cost Model – model estimasi usaha dan biaya PL |
| **CPI** | Cost Performance Index (EV ÷ AC) |
| **CPM** | Critical Path Method – metode penentuan jalur kritis |
| **CV** | Cost Variance (EV − AC) |
| **DIPA** | Daftar Isian Pelaksanaan Anggaran |
| **DPPL** | Dokumen Perancangan Perangkat Lunak |
| **EF / ES** | Early Finish / Early Start – waktu selesai / mulai paling awal |
| **ERD** | Entity Relationship Diagram |
| **EV** | Earned Value – nilai pekerjaan yang benar-benar telah diselesaikan |
| **EVM** | Earned Value Management |
| **FPA** | Function Point Analysis – estimasi ukuran PL berbasis fungsi |
| **IDE** | Integrated Development Environment |
| **ISO/IEC** | International Organization for Standardization / International Electrotechnical Commission |
| **KAK** | Kerangka Acuan Kerja |
| **LF / LS** | Late Finish / Late Start – waktu selesai / mulai paling lambat |
| **NIM** | Nomor Induk Mahasiswa |
| **OBS** | Organization Breakdown Structure – struktur organisasi tim proyek |
| **PDM** | Precedence Diagramming Method |
| **PIC** | Person in Charge – penanggung jawab |
| **PL** | Perangkat Lunak |
| **PV** | Planned Value – nilai pekerjaan yang direncanakan |
| **RAB** | Rencana Anggaran Biaya |
| **RACI** | Responsible, Accountable, Consulted, Informed |
| **SAD** | Software Architecture Document – dokumen arsitektur PL |
| **SDM** | Sumber Daya Manusia |
| **SDPLN** | Software Development Plan – Rencana Pengembangan PL (Bagian 4 dokumen ini) |
| **SPI** | Schedule Performance Index (EV ÷ PV) |
| **SRS** | Software Requirements Specification – spesifikasi kebutuhan PL |
| **SV** | Schedule Variance (EV − PV) |
| **UAT** | User Acceptance Testing – uji penerimaan oleh pengguna |
| **UI/UX** | User Interface / User Experience |
| **WBS** | Work Breakdown Structure – struktur rincian pekerjaan |

# **BAGIAN 1: KERANGKA ACUAN KERJA (KAK)**

## **A. Latar Belakang**

* Jelaskan fenomena/perkembangan teknologi informasi saat ini yang relevan dengan topik proyek.  
* Jelaskan permasalahan mendasar yang dihadapi oleh pengguna/masyarakat/instansi terkait.  
* Jelaskan mengapa solusi berbasis sistem/aplikasi ini dibutuhkan serta dampak positifnya jika diimplementasikan.

## **B. Maksud dan Tujuan**

* **1\. Bagi Masyarakat / Pengguna Akhir:** Uraikan 2-3 poin manfaat praktis yang langsung dirasakan oleh pengguna (misal: kemudahan akses, efisiensi waktu, transparansi).  
* **2\. Bagi Instansi / Klien Pemilik Proyek:** Uraikan 4-6 poin manfaat operasional dan manajerial (misal: monitoring data real-time, kemudahan evaluasi kinerja unit kerja, pengambilan keputusan berbasis data).

## **C. Sasaran**

* Tuliskan target konkret dan terukur yang hendak dicapai dari pelaksanaan kegiatan proyek ini (misal: Tersedianya aplikasi X berbasis Android, Terwujudnya sistem respons cepat aduan).

## **D. Ruang Lingkup Pekerjaan**

* Uraikan seluruh modul/sistem utama yang akan dikembangkan. Contoh (sesuaikan dengan studi kasus kelompok):  
  1. **Pusat Layanan Data & Monitoring (Web Admin):** Modul kelola data, rekapitulasi, dan analisis dashboard.  
  2. **Aplikasi Mobile / Frontend Utama:** Fitur utama pengguna (misal: pendaftaran, pengajuan layanan, pelacakan status).  
  3. **Aplikasi Operasional / Pihak Lapangan:** Fitur verifikasi dan tindak lanjut petugas/unit kerja.  
  4. **Aplikasi Dashboard Eksekutif:** Modul monitoring dan grafik performa untuk pimpinan/pengambil keputusan.

## **E. Rencana Anggaran Biaya (RAB)**

* Sebutkan sumber pendanaan (misal: APBD / DIPA / Kas Perusahaan) serta total nilai biaya proyek (dalam angka dan terbilang). Total ini harus sama dengan Ringkasan Anggaran pada Bagian 4\.

## **F. Jangka Waktu Pelaksanaan**

* Tuliskan total durasi pengerjaan proyek (misal: 100 Hari Kerja / 4 Bulan) beserta periode kalender pelaksanaan.

## **G. Lokasi Kegiatan**

* Sebutkan wilayah/lokasi geografis pelaksanaan kegiatan pengerjaan dan penerapan sistem.

## **H. Tenaga Ahli**

* **a. Personel Pelaksana Pekerjaan:** Tuliskan daftar peran dan jumlah personel (misal: Team Leader (1), System Analyst (2), Web Engineer (2), Mobile Engineer (4), UI/UX Designer (4), Trainer (2), Administrator (1), Dokumentator (1)).  
* **b. Kompetensi Personel:** Uraikan kualifikasi pendidikan minimal dan masa pengalaman kerja relevan untuk masing-masing peran.

## **I. Pemeliharaan**

* Tuliskan cakupan dan durasi masa garansi/pemeliharaan setelah serah terima sistem (misal: 6 bulan pemeliharaan teknis & perbaikan bug).

## **J. Pelaporan**

* Uraikan jenis dan jumlah salinan luaran (deliverables) dokumen yang harus diserahkan (misal: Laporan Pendahuluan, Laporan Akhir, User Manual, CD/Flashdisk Source Code & Database, serta Link Publikasi Aplikasi).

# **BAGIAN 2: PROPOSAL PROYEK**

## **I. PENDAHULUAN**

*(Mengacu pada bab Latar Belakang, Maksud & Tujuan, Sasaran, dan Ruang Lingkup yang telah didefinisikan pada KAK).*

## **II. DESKRIPSI PERANGKAT LUNAK**

### **A. Nama Perangkat Lunak**

* Tuliskan nama resmi sistem/aplikasi beserta akronim atau tagline jika ada.

### **B. Metodologi Pengerjaan**

* Jelaskan metode pengembangan perangkat lunak yang digunakan (misal: *Waterfall*, *Agile/Scrum*).  
* Jabarkan tahapan-tahapannya secara rinci:  
  1. **Analisis Kebutuhan:** Elisitasi stakeholder, SRS, alur bisnis.  
  2. **Perancangan Aplikasi & Desain Sistem:** ERD/Database, Wireframe/UI-UX, Dokumen Perancangan Perangkat Lunak (DPPL).  
  3. **Implementasi:** Pemrograman backend & frontend.  
  4. **Testing & Perbaikan:** Blackbox testing, UAT, perbaikan bug.  
  5. **Instalasi & Operasi:** Deployment server, pelatihan pengguna.

### **C. Rincian Sistem dan Teknologi yang Digunakan**

* **1\. Perangkat Keras (Hardware Minimal):** Spesifikasi server/laptop pembuat (Processor, RAM, Storage, Graphics Card).  
* **2\. Perangkat Lunak (Software Stack):** OS Server, IDE, Database Management System, Programming Languages, Framework, Web Server, Version Control (Git).

### **D. Tenaga Ahli**

*(Sebutkan kembali struktur dan kualifikasi tim pelaksana proyek).*

### **E. Rencana Anggaran Biaya (RAB Detailed)**

* Buat tabel rincian biaya yang mencakup:  
  1. **Kebutuhan Perangkat Keras & Operasional Kantor** (Pengadaan Server, Cetak Laporan, Media Storage).  
  2. **Kebutuhan Perangkat Lunak & Lisensi** (Database License, Server Tooling).  
  3. **Kebutuhan Kegiatan / Gaji Personel** (Tarif Harian x Durasi Hari x Jumlah Pekerja per Modul/Task).

### **F. Pelaporan**

*(Daftar penyerahan fisik & digital laporan hasil pengerjaan).*

## **III. PENUTUP**

* Tuliskan kalimat penutup proposal, ringkasan prospek proyek, serta harapan kerja sama formal dengan pihak mitra/sponsor.

# **BAGIAN 3: PROJECT CHARTER**

*(Project Charter cukup 1 halaman dan ditandatangani. Isi bersifat ringkas/high-level; rincian lengkap dituangkan pada Bagian 4 SDPLN.)*

| PROJECT CHARTER |  |  |  |  |  |
| ----- | ----- | :---- | ----- | :---- | ----- |
| **Project Name** | *\[Nama proyek / aplikasi\]* |  |  |  |  |
| **Project Objectives** | *\[Tujuan proyek yang spesifik dan terukur, 3–5 poin\]* |  |  |  |  |
| **Expected Start Date** | *\[dd/mm/yyyy\]* | **Expected End Date** |  | *\[dd/mm/yyyy\]* |  |
| **Estimated Costs** | *\[Perkiraan total anggaran (Rp), angka dan terbilang\]* |  |  |  |  |
| **Key Deliverables** | *\[Luaran utama: aplikasi, SDPLN, SRS, SAD, Test Plan, User Manual\]* |  |  |  |  |
| **Project Scope** | *\[Modul/fitur utama yang dikerjakan, garis besar\]* |  |  |  |  |
| **Project Scope Exclusion** | *\[Hal-hal yang tidak termasuk dalam proyek\]* |  |  |  |  |
| **Success Criteria** | *\[Kriteria keberhasilan yang terukur, misal: seluruh fitur lolos UAT, selesai tepat waktu, biaya ≤ anggaran\]* |  |  |  |  |
| **Risks and Issues** | *\[Risiko dan isu utama yang sudah teridentifikasi, 3–5 poin\]* |  |  |  |  |
| **Assumptions** | *\[Asumsi yang digunakan, misal: hari kerja/minggu, ketersediaan data dari klien\]* |  |  |  |  |
| **Constraints or Dependencies** | *\[Batasan waktu/biaya/teknologi dan ketergantungan pada pihak lain\]* |  |  |  |  |
| **Stakeholders** | *\[Daftar pemangku kepentingan yang sudah teridentifikasi beserta perannya\]* |  |  |  |  |
| **Function** | **Name** |  | **Date** |  | **Signature** |
| **Appointed Project Manager** | *\[Nama Project Manager\]* |  |  |  | *Required* |
| **Approved by Project Sponsor** | *\[Nama Project Sponsor / klien tempat PM melapor\]* |  |  |  | *Required* |

# **BAGIAN 4: DOKUMEN PERENCANAAN PROYEK (SDPLN)**

## **1\. MANAJEMEN SUMBER DAYA MANUSIA**

* **A. Organization Breakdown Structure (OBS):** Diagram/Tabel struktur hierarki organisasi tim proyek.  
* **B. Work Breakdown Structure (WBS):** Hierarki penguraian pekerjaan (1. Analisis Kebutuhan \-\> 2\. Perancangan \-\> 3\. Implementasi \-\> 4\. Testing \-\> 5\. Instalasi & Operasi).  
* **C. Responsibility Assignment Matrix (RACI):** Tabel pemetaan setiap paket kerja WBS terhadap personel (R \= Responsible, A \= Accountable, C \= Consulted, I \= Informed). Setiap paket kerja hanya boleh memiliki satu A.

## **2\. MANAJEMEN KUALITAS**

* **A. Perencanaan Mutu:** Tabel Kriteria Kualitas Perangkat Lunak (spesifikasi OS, batas akses pengguna bersamaan, fleksibilitas) dan Standar Mutu per Aktivitas.  
* **B. Pengendalian Mutu:** Tabel pengukuran hasil pengujian nyata terhadap standar mutu dan tindakan penyesuaian yang diambil.

## **3\. MANAJEMEN BIAYA**

* **A. Estimasi Ukuran & Usaha:** Tunjukkan dasar perhitungan biaya personel, atau estimasi berbasis hari-orang per paket kerja WBS, lengkap dengan asumsi tarif.  
* **B. Kebutuhan Perangkat Keras:** Tabel rincian pengadaan fisik.  
* **C. Kebutuhan Perangkat Lunak:** Tabel rincian pengadaan software/lisensi.  
* **D. Kebutuhan Kegiatan:** Tabel rincian biaya personel per paket kerja WBS (tarif harian × durasi hari × jumlah personel), konsisten dengan hasil estimasi pada butir A.  
* **E. Ringkasan Anggaran:** Rekapitulasi total dana proyek.

## **4\. MANAJEMEN WAKTU**

* **A. Project Milestone:** Jadwal target capaian utama.  
* **B. Network Diagram & Jalur Kritis:** Diagram jaringan (PDM/AON) yang menunjukkan dependensi antaraktivitas, perhitungan ES, EF, LS, LF, dan total float, serta identifikasi jalur kritis (CPM).  
* **C. Project Schedule (Gantt Chart):** Tabel aktivitas, durasi (hari), tanggal mulai, tanggal selesai, predecessor, serta plotting mingguan sesuai periode pelaksanaan proyek.

## **5\. RENCANA MONITORING DAN EVALUASI DENGAN KURVA "S"**

* **A. Kurva S Keuangan:** Tabel dan grafik persentase kumulatif rencana penyerapan anggaran per minggu.  
* **B. Kurva S Pekerjaan:** Tabel dan grafik persentase kumulatif bobot penyelesaian pekerjaan per minggu.  
* **C. Matriks Bobot Kurva S:** Matriks bobot rencana per sub-task WBS per minggu beserta kumulatifnya hingga mencapai 100%.

* **D. Simulasi Earned Value:** Pada minimal satu titik evaluasi (misal: minggu ke-6), hitung PV, EV, AC, SV, CV, SPI, dan CPI, lalu interpretasikan status proyek (terlambat/tepat waktu, hemat/boros) dan tindakan korektif.

## **6\. MANAJEMEN RISIKO**

* **A. Risk Register:** Tabel risiko lanjutan dari Project Charter (ID, deskripsi, kategori, penyebab, dampak).  
* **B. Analisis Kualitatif:** Skor probabilitas dan dampak (skala 1-5) serta matriks probabilitas-dampak untuk menentukan prioritas risiko.  
* **C. Rencana Respons Risiko:** Strategi (avoid / mitigate / transfer / accept), tindakan spesifik, pemilik risiko (PIC), dan pemicu (trigger).

## **7\. MANAJEMEN KOMUNIKASI DAN PENGENDALIAN PERUBAHAN**

* **A. Rencana Komunikasi:** Tabel informasi yang dikomunikasikan, pengirim, penerima (stakeholder), media, dan frekuensi (misal: rapat mingguan, laporan progres).  
* **B. Prosedur Perubahan Lingkup:** Alur pengajuan, penilaian dampak (waktu & biaya), persetujuan, dan pencatatan perubahan (change log).

## **LAMPIRAN**

* **A. Matriks Keterlacakan:** Pemetaan ID kebutuhan fungsional → paket kerja WBS → aktivitas jadwal → pos biaya.  
* **B. Berkas Kerja:** File pendukung Gantt Chart, Kurva S, dan perhitungan biaya (misal: MS Project / spreadsheet).  
* **C. Notulen Rapat Kelompok:** Catatan rapat koordinasi tim beserta tanggal dan daftar hadir.

# **RUBRIK PENILAIAN PROYEK AKHIR**

*(Proyek akhir berbobot 30% dari nilai mata kuliah. Setiap komponen diberi skor 0–100, lalu Nilai Proyek \= Σ (skor × bobot) ÷ 100.)*

| Komponen | Bobot | Sangat Baik (85–100) | Baik (70–84) | Cukup (55–69) | Kurang (\< 55\) |
| :---- | :---: | ----- | ----- | ----- | ----- |
| **KAK & Proposal** | **10%** | Masalah, tujuan, sasaran, dan ruang lingkup jelas, terukur, saling selaras; metodologi dan teknologi sesuai kebutuhan proyek. | Lengkap dan cukup jelas, sebagian sasaran belum terukur. | Ada butir yang dangkal atau tidak selaras dengan ruang lingkup. | Banyak butir kosong atau hanya menyalin contoh template. |
| **Project Charter** | **10%** | Seluruh kolom terisi ringkas dan spesifik; success criteria terukur; risiko, asumsi, dan stakeholder relevan; ditandatangani. | Terisi lengkap, beberapa kolom masih umum. | Beberapa kolom kosong atau tidak spesifik. | Charter tidak lengkap atau tidak sesuai kasus. |
| **WBS, OBS & RACI** | **15%** | WBS terurai hingga paket kerja dengan kodifikasi rapi; OBS sesuai tim; RACI lengkap, tiap paket kerja tepat satu A. | WBS dan RACI lengkap, ada sedikit inkonsistensi. | WBS kurang terurai atau RACI tidak mencakup semua paket kerja. | WBS/RACI tidak ada atau tidak bermakna. |
| **Manajemen Waktu** | **15%** | Network diagram benar (dependensi, ES/EF/LS/LF, float), jalur kritis tepat; Gantt dan milestone konsisten dengan WBS. | Perhitungan sebagian besar benar, ada kesalahan kecil. | Jalur kritis keliru atau Gantt tidak sesuai WBS. | Tidak ada network diagram atau jadwal tidak logis. |
| **Manajemen Biaya** | **15%** | Estimasi (FPA/COCOMO/hari-orang) dihitung benar dengan asumsi jelas; RAB rinci dan totalnya konsisten di seluruh dokumen. | Estimasi dan RAB lengkap, ada kesalahan hitung kecil. | Dasar estimasi lemah atau total tidak konsisten. | Biaya tanpa dasar perhitungan. |
| **Kurva S & Earned Value** | **10%** | Kurva S keuangan dan pekerjaan benar mencapai 100%; PV, EV, AC, SPI, CPI dihitung dan diinterpretasikan dengan tindakan korektif. | Kurva S benar, interpretasi EVM kurang mendalam. | Kurva S ada, EVM salah hitung atau tidak ada. | Kurva S tidak ada atau tidak bersumber dari jadwal dan biaya. |
| **Manajemen Kualitas** | **5%** | Kriteria kualitas terukur, standar mutu per aktivitas jelas, dan pengendalian mutu terdokumentasi. | Lengkap, sebagian kriteria belum terukur. | Kriteria umum dan tidak terukur. | Tidak ada. |
| **Risiko & Komunikasi** | **10%** | Risk register lengkap dengan skor probabilitas-dampak, respons dan PIC jelas; rencana komunikasi dan prosedur perubahan realistis. | Lengkap, sebagian respons risiko umum. | Risiko hanya didaftar tanpa analisis atau respons. | Tidak ada. |
| **Konsistensi & Kualitas Dokumen** | **10%** | Angka konsisten antarbagian; selaras dengan Dokumen Desain PL (ADPL); matriks keterlacakan lengkap; format rapi, tanpa sisa teks template. | Umumnya konsisten, ada sedikit ketidaksesuaian atau salah ketik. | Beberapa angka atau isi saling bertentangan. | Banyak inkonsistensi; masih memuat teks petunjuk template. |
| **Total** | **100%** |  |  |  |  |

*(Nilai individu dapat disesuaikan berdasarkan kontribusi anggota kelompok.)*