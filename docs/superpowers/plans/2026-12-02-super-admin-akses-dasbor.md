# Akses Dasbor Super Admin Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pulihkan akses `super_admin` ke **Dasbor Toko** lewat menu profil dan URL langsung tanpa mengubah izin role lain.

**Architecture:** `requireAdmin()` memeriksa sesi, lalu `AdminGate` memeriksa role dari `/auth/me`. Menu profil dan `AdminGate` saat ini hanya menerima `admin`, sedangkan `useIsAdmin()` dan backend sudah menerima kedua role pengelola. Pakai satu fungsi pemeriksa role untuk ketiga pemanggil frontend tanpa menambah pemanggilan `useMe()`.

**Tech Stack:** Bun, React 19, TypeScript, TanStack Router, TanStack Query, Vitest.

**Spec:** [Bug: Super Admin tidak bisa membuka Dasbor Toko](../../tickets/bug-super-admin-akses-dasbor.md).

## Global Constraints

- `admin` dan `super_admin` mendapat akses dasbor; `customer` tidak.
- Ubah hanya frontend. Pertahankan `useIsSuperAdmin()` dan pemeriksaan di `UserRow`; izin backend tidak berubah.
- Pertahankan teks **Dasbor pengelola**, **Area khusus pengelola**, state loading, dan redirect `/admin` ke `/admin/orders`.
- Gunakan Bun dan dependensi yang sudah ada. Jangan ubah file generated.

## Review Focus

- Hard reload sebagai `super_admin`: dasbor terbuka setelah sesi dipulihkan (Langkah 6).
- Request identitas masih loading: jangan tampilkan dasbor atau pesan penolakan (Langkah 1).
- Identitas tidak tersedia setelah request selesai: tampilkan penolakan (Langkah 1).
- Role tak dikenal: tampilkan penolakan (Langkah 1).
- Pengunjung tanpa sesi: tetap diarahkan ke `/login` dengan `returnTo=/admin` (Langkah 6).

---

### Task 1: Samakan pemeriksaan akses di menu profil dan dasbor

**Files:**
- Modify: `web/src/lib/auth/guard.ts:20-24`, sumber aturan untuk role pengelola.
- Modify: `web/src/lib/auth/AdminGate.tsx:1-18`, pemeriksaan role setelah loading.
- Modify: `web/src/components/layout/user-menu.tsx:1-76`, visibilitas tautan dasbor.
- Create: `web/src/lib/auth/AdminGate.test.tsx`, regresi render gate dengan Vitest.

**Interfaces:** `isAdminRole(role: string | undefined): boolean` di `guard.ts` menerima hasil `user?.role`. Nilainya `true` hanya untuk `admin` dan `super_admin`. Kontrak `useIsAdmin(): boolean` tidak berubah.

- [ ] **Langkah 1: Tulis regresi untuk `AdminGate`.** Buat `renderGate(role: string | undefined, isLoading?: boolean): string` dengan `renderToStaticMarkup` dari `react-dom/server`. Mock `useMe` dari `../api/hooks` agar mengembalikan `data: { role }` (atau `data: undefined` jika role tidak diberikan) dan `isLoading` (default `false`). Render `<AdminGate><h1>Dasbor Toko</h1></AdminGate>`. Gunakan assertion berikut:

  ```tsx
  it.each(["admin", "super_admin"])("renders the dashboard for %s", (role) => {
    const html = renderGate(role);
    expect(html).toContain("Dasbor Toko");
    expect(html).not.toContain("Area khusus pengelola");
  });

  it.each(["customer", "unknown", undefined])("denies access for %s", (role) => {
    const html = renderGate(role);
    expect(html).toContain("Area khusus pengelola");
    expect(html).not.toContain("Dasbor Toko");
  });

  it("waits for the current user", () => {
    const html = renderGate(undefined, true);
    expect(html).not.toContain("Dasbor Toko");
    expect(html).not.toContain("Area khusus pengelola");
  });
  ```

- [ ] **Langkah 2: Konfirmasi regresi sebelum mengubah kode.** Jalankan `cd web && bun run test src/lib/auth/AdminGate.test.tsx`. Hanya kasus `super_admin` yang harus gagal, karena gate masih menampilkan **Area khusus pengelola**.
- [ ] **Langkah 3: Konfirmasi gejala di browser.** Jalankan API dan web lokal (`bun run start:dev` di `server/`, `bun run dev` di `web/`) dengan akun uji. Sebagai `super_admin`, pastikan menu profil belum menampilkan **Dasbor pengelola** dan URL langsung `/admin` menampilkan **Area khusus pengelola**. Gunakan akun lokal sesuai bagian [Roles di README](../../../server/README.md#roles), bukan akun produksi.
- [ ] **Langkah 4: Satukan aturan frontend.** Ekspor `isAdminRole` dari `guard.ts` dan panggil dari `useIsAdmin()`. Di `AdminGate`, gunakan `!isAdminRole(user?.role)` setelah cabang `isLoading`. Di `UserMenu`, gunakan `isAdminRole(user.role)` untuk tautan `to="/admin"` saja. Jangan ubah cara kedua komponen mengambil user.
- [ ] **Langkah 5: Jalankan ulang regresi.** Jalankan `cd web && bun run test src/lib/auth/AdminGate.test.tsx`. Semua kasus harus lulus.
- [ ] **Langkah 6: Jalankan matriks browser.** Pakai profil browser terpisah per role, dan cek hasil setelah sesi serta `/auth/me` selesai. Uji klik menu dari halaman toko dan masukkan `/admin` langsung di address bar sebagai dua pemeriksaan terpisah.

  | Role | Menu profil | URL langsung `/admin` |
  | --- | --- | --- |
  | `super_admin` | **Dasbor pengelola** muncul; klik membuka **Dasbor Toko** di `/admin/orders`. | Hard reload membuka **Dasbor Toko** di `/admin/orders` setelah sesi pulih. |
  | `admin` | Tautan yang sama tetap muncul dan membuka dasbor. | Dasbor tetap terbuka di `/admin/orders`. |
  | `customer` | **Dasbor pengelola** tidak muncul. | **Area khusus pengelola** muncul; **Dasbor Toko** tidak tampil. |
  | Tanpa sesi | Tidak ada tautan dasbor. | Redirect ke `/login` dengan `returnTo=/admin`. |

- [ ] **Langkah 7: Periksa aksi khusus `super_admin`.** Sebagai `admin`, buka `/admin/users`, lalu menu **Aksi** pada baris `customer` uji. **Jadikan Admin** dan **Hapus akun** harus tetap nonaktif dengan petunjuk **Hanya Super Admin yang bisa melakukan ini.** Jangan kirim mutasi. Pastikan kedua tombol masih memakai `!viewerIsSuperAdmin` di `web/src/components/admin/users/user-row.tsx`; status aktif akun target juga bisa membuat tombol hapus nonaktif.
- [ ] **Langkah 8: Jalankan regresi izin backend yang sudah ada.** Jalankan `cd server && bun run test:e2e test/users.e2e-spec.ts` dengan PostgreSQL lokal khusus tes. Pastikan `E2E_DATABASE_URL`, jika disetel, tidak menunjuk ke database dev atau produksi. Kasus `refuses an admin on the super-admin-only role and delete routes` harus lulus; kedua aksi ditolak dengan `403`.
- [ ] **Langkah 9: Jalankan pemeriksaan web.** Jalankan `cd web && bun run check`; TypeScript, Oxlint, dan Prettier harus selesai tanpa error.
- [ ] **Langkah 10: Commit perbaikan setelah disetujui.** Stage hanya empat file web di atas dan gunakan pesan `fix(web): allow super admins to open the dashboard`.
