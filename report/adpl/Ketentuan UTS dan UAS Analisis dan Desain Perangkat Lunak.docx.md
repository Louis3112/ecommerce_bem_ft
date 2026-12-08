# **Ketentuan UTS dan UAS Analisis dan Desain Perangkat Lunak**

## **Ketentuan Umum**

UTS dan UAS Analisis dan Desain Perangkat Lunak (ADPL) berbentuk proyek kelompok yang berkelanjutan. UTS menghasilkan bagian Analisis, UAS menghasilkan bagian Desain, dan keduanya digabung menjadi Dokumen Desain PL sebagai Proyek Akhir.

* **Studi kasus.** Mahasiswa memakai proyek yang sama dengan Tugas Besar Manajemen Proyek PL. Kelompok dan sistem yang dianalisis juga sama.  
* **Pendekatan.** Analisis dan desain berorientasi objek (OOAD) dengan notasi UML. Alat bebas, misalnya draw.io, StarUML, atau PlantUML untuk diagram dan Figma untuk antarmuka.  
* Latar belakang, tujuan, dan ruang lingkup proyek.  
* **Proyek Akhir.** Dokumen Desain PL final berisi bagian Analisis (hasil UTS yang sudah direvisi) dan bagian Desain (hasil UAS), dikumpulkan bersama UAS.  
* **Pengumpulan** dalam bentuk file PDF. Nama file: ADPL\_Kelompok\[No\]\_UTS atau ADPL\_Kelompok\[No\]\_UAS.

## **Keselarasan dengan Dokumen Manpro**

ADPL mengambil ruang lingkup dari dokumen Manpro dan menghasilkan rancangan yang menjadi bagian dari luaran proyek tersebut. Tahapannya sama: UTS ADPL bersamaan dengan UTS Manpro, UAS ADPL bersamaan dengan UAS Manpro.

| Tahap | Luaran ADPL | Keterkaitan dengan Dokumen Manpro |
| :---- | :---- | :---- |
| UTS | Elisitasi dan Validasi Kebutuhan | Stakeholder sesuai Project Charter; menjalankan tahap Analisis Kebutuhan pada Metodologi Proposal (elisitasi stakeholder, SRS, alur bisnis) |
| UTS | Daftar Kebutuhan Fungsional | Diturunkan dari Ruang Lingkup KAK dan Project Scope Charter; ID kebutuhan (KF-xx) yang sama dipakai di Lampiran A Matriks Keterlacakan Manpro |
| UTS | Kebutuhan Non-Fungsional (ISO/IEC 25010\) | Target sama dengan Perencanaan Mutu (Bagian 4 butir 2A) |
| UTS | Use case dan skenario use case | Aktor sesuai stakeholder pada Charter; use case mencakup seluruh modul pada Ruang Lingkup |
| UTS–UAS | Paket kerja analisis dan desain | Sesuai fase Analisis dan Perancangan pada WBS dan Gantt chart (Bagian 4 butir 1 dan 4\) |
| UAS | Class, sequence, dan state diagram | Menjadi dasar fase Implementasi pada WBS |
| UAS | Perancangan basis data, arsitektur, dan antarmuka | Sesuai Metodologi (ERD, Wireframe, DPPL) dan Rincian Teknologi pada Proposal |
| UAS | Matriks Keterlacakan Desain | Melengkapi Lampiran A Matriks Keterlacakan Manpro |

Nama sistem, aktor, ID kebutuhan, dan modul harus tertulis identik di dokumen ADPL dan dokumen Manpro.

## **UTS: Rekayasa dan Analisis Kebutuhan**

UTS menghasilkan bagian Analisis dari Dokumen Desain PL, melalui tahapan Rekayasa Kebutuhan (elisitasi, analisis, spesifikasi, validasi), dengan ruang lingkup proyek di dokumen Manpro sebagai titik awal. Dikerjakan berkelompok, dikumpulkan dalam satu laporan, lalu dipresentasikan.

**Luaran UTS** (satu laporan PDF):

1. **Elisitasi Kebutuhan** dengan minimal 2 teknik (wawancara, observasi, kuesioner, atau studi dokumen) kepada stakeholder nyata sesuai daftar stakeholder pada Project Charter. Lampirkan instrumen dan buktinya: notulen, rekaman, atau rekap kuesioner.  
2. **Analisis dan Prioritas Kebutuhan.** Daftar Kebutuhan Fungsional dalam tabel: ID (KF-xx), deskripsi, aktor, prioritas MoSCoW (Must, Should, Could, Won't), dan sumber (hasil elisitasi dan butir ruang lingkup KAK/Charter). Catat juga kebutuhan yang saling bertentangan beserta cara penyelesaiannya.  
3. **Spesifikasi Kebutuhan (SKPL ringkas):**  
   * **Kebutuhan Non-Fungsional** berdasarkan ISO/IEC 25010, minimal 5 karakteristik, masing-masing dengan target terukur (misal waktu respons \< 3 detik, skor SUS ≥ 68);  
   * **Use Case Diagram** lengkap dengan aktor, batas sistem, serta relasi include/extend bila ada;  
   * **Spesifikasi Use Case** untuk minimal 5 use case utama: ID, aktor, prakondisi, alur normal, alur alternatif/eksepsi, pascakondisi, dan KF yang dipenuhi;  
   * **Activity Diagram** untuk minimal 5 proses bisnis utama, memakai swimlane bila melibatkan lebih dari satu aktor;  
   * **Class Diagram Konseptual (Domain Model)**: kelas utama, atribut kunci, dan relasi beserta multiplicity, belum memuat method.  
4. **Validasi Kebutuhan** bersama stakeholder melalui walkthrough spesifikasi atau prototipe kertas/mockup kasar. Catat masukan dan perubahan yang dilakukan, lalu lampirkan lembar persetujuan kebutuhan yang ditandatangani stakeholder.

**Presentasi:** 5 menit per kelompok.

**Batas pengumpulan:** 22 Oktober, pukul 07.00 WIB dan dipresentasikan per kelompok.

## **Rubrik Penilaian UTS**

Nilai UTS \= Σ (skor komponen × bobot) ÷ 100, dengan skor tiap komponen 0–100.

| Komponen | Bobot | Sangat Baik (85–100) | Baik (70–84) | Cukup (55–69) | Kurang (\< 55\) |
| :---- | :---- | :---- | :---- | :---- | :---- |
| Elisitasi Kebutuhan | 15% | ≥ 2 teknik dengan stakeholder nyata; instrumen relevan; bukti lengkap | 2 teknik, bukti kurang lengkap | Hanya 1 teknik atau stakeholder tidak relevan | Tidak ada bukti elisitasi |
| Analisis & Prioritas Kebutuhan | 15% | KF spesifik, dapat diuji, dan tertelusuri ke hasil elisitasi; prioritas MoSCoW beralasan; konflik terselesaikan | Lengkap, sebagian KF masih umum | Banyak kebutuhan ambigu atau tanpa sumber | Menyalin ruang lingkup apa adanya |
| Use Case Diagram & Spesifikasi Use Case | 25% | Notasi tepat; konsisten dengan KF; ≥ 5 spesifikasi dengan alur normal dan alternatif logis dan rinci | Benar, alur alternatif kurang rinci | Relasi keliru atau alur dangkal | Tidak sesuai notasi UML |
| Kebutuhan Non-Fungsional & Activity Diagram | 10% | Target ISO/IEC 25010 terukur; ≥ 5 activity diagram benar secara notasi dan logika | Benar, ada kesalahan kecil | Target tidak terukur atau alur tidak logis | Tidak ada |
| Domain Model | 10% | Kelas, atribut, relasi, dan multiplicity tepat dan sesuai kebutuhan | Ada relasi atau multiplicity keliru | Banyak kelas atau relasi tidak tepat | Tidak ada |
| Validasi Kebutuhan | 15% | Validasi bersama stakeholder terdokumentasi; masukan ditindaklanjuti; lembar persetujuan ditandatangani | Validasi ada, tindak lanjut kurang jelas | Validasi hanya internal kelompok | Tidak ada |
| Presentasi & Tanya Jawab | 10% | Jelas, tepat waktu, semua anggota menguasai | Jelas, sebagian anggota kurang menguasai | Kurang runtut | Tidak siap |
| **Total** | **100%** |  |  |  |  |

## **UAS: Perancangan Sistem**

UAS menghasilkan bagian Desain yang menjelaskan bagaimana kebutuhan hasil analisis UTS diwujudkan. Setiap rancangan harus dapat ditelusuri ke KF dan use case UTS.

**Luaran UAS** (satu laporan PDF, maksimal 40 halaman di luar lampiran):

1. **Class Diagram Desain** yang mengembangkan domain model UTS: atribut dengan tipe data, method, visibility, dan relasi (asosiasi, agregasi, komposisi, generalisasi) beserta multiplicity.  
2. **Sequence Diagram** untuk minimal 5 use case utama dari UTS, menunjukkan interaksi aktor, antarmuka, controller, dan entitas.  
3. **State Machine Diagram** untuk minimal 1 objek yang memiliki status (misal status pengajuan atau pesanan).  
4. **Perancangan Basis Data**: ERD atau skema relasional hasil pemetaan dari class diagram, beserta kamus data (nama tabel, kolom, tipe, kunci, keterangan).  
5. **Perancangan Arsitektur**: pola arsitektur yang dipakai (misal MVC atau layered) dan deployment diagram, sesuai Rincian Teknologi pada Proposal Manpro.  
6. **Perancangan Antarmuka**: wireframe atau mockup untuk setiap use case utama, dengan alur navigasi antarhalaman.  
7. **Matriks Keterlacakan Desain**: KF → use case → class/sequence diagram → tabel basis data → halaman antarmuka.

Revisi bagian Analisis berdasarkan masukan UTS dilampirkan dalam tabel perubahan singkat (apa yang diubah dan alasannya).

## **Jadwal Progres Pasca-UTS**

Setelah UTS, pertemuan kelas dipakai untuk konsultasi progres. 

| Pertemuan | Target Progres | Yang Ditunjukkan saat Konsultasi |
| :---- | :---- | :---- |
| 9 | Revisi Analisis dan Class Diagram Desain | Tabel perubahan Analisis; class diagram dengan atribut dan method (pengerjaan mandiri perkelompok) |
| 10 | Sequence diagram fitur inti | Sequence diagram untuk use case dengan prioritas tertinggi (pengerjaan mandiri perkelompok) |
| 11 | Perancangan basis data | ERD/skema relasional dan kamus data (pengerjaan mandiri perkelompok) |
| 12 | Arsitektur dan antarmuka | Deployment diagram; wireframe/mockup use case utama (pengerjaan mandiri perkelompok) |
| 13 | Melengkapi desain | Sequence diagram sisa use case dan state machine diagram (progres dikelas) |
| 14 | Draft Dokumen Desain PL lengkap | Seluruh luaran UAS dan Matriks Keterlacakan Desain (pengerjaan mandiri perkelompok) |
| 15 | Cek konsistensi tiga dokumen | Nama sistem, aktor, ID KF, dan modul sudah sama di dokumen ADPL dan Manpro (pengerjaan mandiri perkelompok) |
| 16 | **UAS: pengumpulan final** | Laporan UAS dan Dokumen Desain PL final (penilaian secara offline dikelas) |

## **Rubrik Penilaian UAS**

Nilai UAS \= Σ (skor komponen × bobot) ÷ 100, dengan skor tiap komponen 0–100.

| Komponen | Bobot | Sangat Baik (85–100) | Baik (70–84) | Cukup (55–69) | Kurang (\< 55\) |
| :---- | :---- | :---- | :---- | :---- | :---- |
| Class Diagram Desain | 20% | Atribut, method, visibility, dan relasi tepat; konsisten dengan domain model dan sequence diagram | Benar, ada kesalahan relasi atau method kecil | Banyak method tidak didukung sequence diagram | Tidak sesuai notasi UML |
| Sequence & State Machine Diagram | 20% | ≥ 5 sequence diagram sesuai alur spesifikasi use case; state machine lengkap dan logis | Benar, ada pesan atau transisi yang kurang | Tidak sesuai alur use case | Tidak ada atau tidak bermakna |
| Perancangan Basis Data | 15% | Pemetaan dari class diagram tepat; ternormalisasi; kamus data lengkap | Benar, ada kekurangan kecil | Banyak relasi atau kunci keliru | Tidak ada |
| Arsitektur & Antarmuka | 15% | Pola arsitektur jelas dan sesuai Proposal Manpro; mockup mencakup semua use case utama dengan alur navigasi | Lengkap, sebagian mockup belum ada | Arsitektur umum; mockup tidak sesuai use case | Tidak ada |
| Matriks Keterlacakan Desain | 10% | Setiap KF tertelusuri hingga antarmuka; celah dijelaskan | Sebagian kecil belum tertelusuri | Banyak yang belum tertelusuri | Tidak ada |
| Konsistensi & Kualitas Dokumen | 10% | Konsisten dengan Analisis UTS dan dokumen Manpro; revisi UTS terdokumentasi; format rapi | Umumnya konsisten, ada sedikit ketidaksesuaian | Beberapa isi saling bertentangan | Banyak inkonsistensi |
| Presentasi & Tanya Jawab | 10% | Jelas, tepat waktu, semua anggota menguasai | Jelas, sebagian anggota kurang menguasai | Kurang runtut | Tidak siap |
| **Total** | **100%** |  |  |  |  |

**Berkas pengumpulan UAS:** (1) laporan UAS PDF, (2) Dokumen Desain PL final (Analisis yang sudah direvisi \+ Desain), (3) file sumber diagram dan mockup.

**Batas pengumpulan:** Minggu ke-16.