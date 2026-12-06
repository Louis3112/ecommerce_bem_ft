import { useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { ApiError } from "../../../lib/api/client";
import { friendlyError } from "../../../lib/errors";
import type { components } from "../../../lib/api/schema";

export type ProductSummary = components["schemas"]["ProductSummaryDto"];
export type ProductDetail = components["schemas"]["ProductDetailDto"];
export type Variant = components["schemas"]["VariantDto"];
export type ProductPhoto = components["schemas"]["ProductImageDto"];
export type ProductStatus = ProductDetail["status"];
export type ProductSaleType = ProductDetail["saleType"];

export const STATUS_ORDER: ProductStatus[] = ["draft", "published", "archived"];
export const STATUS_LABEL: Record<ProductStatus, string> = {
  draft: "Konsep",
  published: "Aktif",
  archived: "Diarsipkan",
};
export const SALE_TYPE_ORDER: ProductSaleType[] = ["ready_stock", "preorder"];
export const SALE_TYPE_LABEL: Record<ProductSaleType, string> = {
  ready_stock: "Ready Stock",
  preorder: "Pre-Order",
};
export const NO_CATEGORY = "__none";

export const LABEL =
  "mb-1.5 block text-[11px] font-bold tracking-[0.2em] text-muted-foreground uppercase";
export const FIELD =
  "w-full rounded-none border border-input bg-transparent px-3 py-2 text-sm outline-none placeholder:text-placeholder focus-visible:border-ring disabled:cursor-not-allowed disabled:opacity-50";
export const SELECT_FIELD = `${FIELD} scheme-dark [&>option]:bg-popover [&>option]:text-popover-foreground`;
export const PANEL = "border border-border bg-card p-5";

export function text(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

export function parseRupiah(raw: string): number | null {
  const clean = raw.replace(/[^0-9]/g, "");
  if (clean === "") return null;
  const n = Number(clean);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export function parseStock(raw: string): number | null {
  const clean = raw.replace(/[^0-9]/g, "");
  if (clean === "") return null;
  const n = Number(clean);
  return Number.isInteger(n) && n >= 0 ? n : null;
}

export function toDatetimeLocal(value: unknown): string {
  if (typeof value !== "string" || value.length === 0) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function fromDatetimeLocal(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed === "") return null;
  const date = new Date(trimmed);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function validatePreorderWindow(
  startsLocal: string,
  endsLocal: string,
): string | null {
  if (!startsLocal.trim() || !endsLocal.trim()) return null;
  const starts = new Date(startsLocal);
  const ends = new Date(endsLocal);
  if (Number.isNaN(starts.getTime()) || Number.isNaN(ends.getTime())) {
    return "Format tanggal pre-order tidak valid";
  }
  if (ends <= starts) {
    return "Waktu tutup PO harus setelah waktu mulai PO";
  }
  return null;
}

export function refreshProducts(
  queryClient: ReturnType<typeof useQueryClient>,
) {
  queryClient.invalidateQueries({ queryKey: ["products"] });
  queryClient.invalidateQueries({ queryKey: ["admin"] });
}

export function productSaveError(error: unknown): string {
  if (error instanceof ApiError && error.status === 400) {
    if (error.message.includes("No category")) {
      return friendlyError(error, {
        400: "Kategorinya sudah dihapus, pilih kategori lain ya",
      });
    }
    if (error.message.includes("Pre-order end time must be after start time")) {
      return friendlyError(error, {
        400: "Waktu tutup PO harus setelah waktu mulai PO",
      });
    }
  }
  return friendlyError(error, {
    400: "Cek lagi isian produknya, ada yang belum sesuai",
    409: "Nama atau SKU sudah dipakai produk lain, ganti yang lain ya",
  });
}

export function variantSaveError(error: unknown): string {
  if (error instanceof ApiError && error.status === 409) {
    if (error.message.includes("already has a variant")) {
      return friendlyError(error, {
        409: "Kombinasi ukuran, warna, dan model ini sudah ada",
      });
    }
    return friendlyError(error, {
      409: "SKU ini sudah dipakai, ganti SKU lain ya",
    });
  }
  return friendlyError(error, {
    400: "Cek lagi isian variannya, ada yang belum sesuai",
    404: "Produknya sudah tidak ada, coba muat ulang daftarnya",
  });
}

export function variantRowError(error: unknown): string {
  return friendlyError(error, {
    400: "Cek lagi isian variannya, ada yang belum sesuai",
    404: "Varian ini sudah tidak ada, coba muat ulang daftarnya",
  });
}

export function photoError(error: unknown): string {
  return friendlyError(error, {
    400: "Cek lagi isian fotonya, ada yang belum sesuai",
    404: "Foto atau produknya sudah tidak ada, coba muat ulang daftarnya",
  });
}

export function uploadError(error: unknown): string {
  return friendlyError(error, {
    400: "Pilih foto dulu ya",
    404: "Produknya sudah tidak ada, coba muat ulang daftarnya",
    413: "Ukuran foto maksimal 5 MB, pilih foto yang lebih kecil ya",
    415: "Pakai foto format JPG, PNG, WebP, atau AVIF aja ya",
    422: "Fotonya gagal dibaca, coba pilih foto lain ya",
  });
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h3 className="font-display text-lg tracking-wide uppercase">{children}</h3>
  );
}
