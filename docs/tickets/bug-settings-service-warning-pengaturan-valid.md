# Bug: SettingsService mencatat warning untuk pengaturan toko yang valid

Status: draf tiket lokal.

## Masalah

Backend berulang kali mencatat `Ignoring unknown setting` untuk pengaturan yang valid: `require_email_verification`, `payment_providers`, `manual_bank_name`, `manual_account_number`, dan `manual_account_name`. Warning ini menyesatkan karena checkout membaca pengaturan tersebut lewat jalur terpisah. `GET /orders` yang terlihat bersama warning tetap mengembalikan HTTP `200`.

## Cara reproduksi

1. Simpan pengaturan verifikasi email, metode pembayaran, dan rekening transfer manual di pengaturan admin.
2. Muat ulang halaman pengaturan admin (`GET /admin/settings`).
3. Cek log backend untuk warning `Ignoring unknown setting`.

## Penyebab

[`SettingsService.all()`](../../server/src/platform/settings/settings.service.ts#L148) membaca seluruh tabel `store_settings`, padahal fungsi itu hanya menangani dua pengaturan numerik: `unpaid_order_ttl_hours` dan `password_reset_ttl_minutes`. Batasi pembacaan ke kedua key tersebut. Tidak perlu menghapus atau memigrasikan data yang sudah tersimpan.

## Kriteria penerimaan

- [ ] Membaca pengaturan numerik tidak lagi memunculkan warning `Ignoring unknown setting` untuk pengaturan toko yang valid.
- [ ] Kedua pengaturan numerik tetap memakai nilai tersimpan, atau nilai dari konfigurasi jika belum ada di database.
- [ ] Verifikasi email, daftar metode pembayaran, dan instruksi transfer manual tetap memakai pengaturan yang tersimpan.
