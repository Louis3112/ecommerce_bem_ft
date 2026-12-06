import { ApiError } from "../../lib/api/client";
import { friendlyError } from "../../lib/errors";

export const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function cartStockMessage(err: unknown): string {
  if (err instanceof ApiError && err.status === 409) {
    const backend = err.message ?? "";
    if (backend.includes("This product is not available")) {
      return friendlyError(err, {
        409: "Produk ini lagi tidak tersedia, coba lihat yang lain ya",
      });
    }
    if (backend.includes("Pre-order for")) {
      return friendlyError(err, {
        409: "Periode pre-order produk ini lagi ditutup",
      });
    }
    if (backend.includes("Maximum ")) {
      return friendlyError(err, {
        409: "Maksimal 99 item per varian",
      });
    }
    if (backend.includes("is out of stock")) {
      return friendlyError(err, {
        409: "Stok produk ini lagi habis, cek lagi nanti ya",
      });
    }
    if (backend.includes("Only ") && backend.includes("left of")) {
      return friendlyError(err, {
        409: "Sisa stoknya tidak cukup, kurangi jumlahnya dulu ya",
      });
    }
    return friendlyError(err, {
      409: "Stok produk ini baru berubah, coba lagi ya",
    });
  }
  return friendlyError(err);
}
