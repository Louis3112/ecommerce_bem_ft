# Bug: Super Admin tidak bisa membuka Dasbor Toko

Status: draf tiket, belum dibuat di issue tracker.

## Masalah

Akun dengan role `super_admin` tidak melihat menu **Dasbor pengelola**. Saat membuka `/admin` langsung, frontend menampilkan pesan **Area khusus pengelola**, padahal backend sudah mengizinkan `super_admin` mengakses endpoint admin.

## Cara reproduksi

1. Masuk ke SIMBA dengan akun `super_admin`.
2. Buka menu profil dan cek apakah **Dasbor pengelola** muncul.
3. Buka `/admin` langsung. Dasbor ditolak meskipun akun sudah masuk.

## Penyebab

- [Menu pengguna](../../web/src/components/layout/user-menu.tsx#L76) hanya menampilkan tautan untuk `admin`.
- [AdminGate](../../web/src/lib/auth/AdminGate.tsx#L18) juga hanya menerima `admin`.
- [Aturan role frontend](../../web/src/lib/auth/guard.ts#L20) dan [guard backend](../../server/src/features/auth/guards/roles.guard.ts#L30) sudah mengakui `admin` dan `super_admin` sebagai pengelola. Selaraskan menu dan gate frontend dengan aturan tersebut tanpa mengubah izin backend.

## Kriteria penerimaan

- [ ] `super_admin` melihat menu **Dasbor pengelola** dan bisa membuka dasbor lewat menu maupun URL langsung.
- [ ] `admin` tetap melihat menu dan bisa membuka dasbor.
- [ ] `customer` tidak melihat menu dan tetap ditolak saat membuka `/admin` langsung.
- [ ] Aksi yang khusus untuk `super_admin`, seperti mengubah role dan menghapus akun, tetap tidak tersedia bagi `admin`.
