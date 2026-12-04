import type { components } from "../../../lib/api/schema";
import { parseStock, text, type ProductPhoto, type Variant } from "./shared";

type CreateVariantPayload = components["schemas"]["CreateVariantDto"];
type UpdateVariantPayload = components["schemas"]["BulkUpdateVariantItemDto"];
type CreateImagePayload = components["schemas"]["CreateImageDto"];
type UpdateImagePayload = components["schemas"]["BulkUpdateImageItemDto"];

export type DraftVariant =
  | {
      kind: "existing";
      clientId: string;
      id: string;
      sku: string;
      size: string;
      color: string;
      model: string;
      priceRaw: string;
      stockText: string;
      available: boolean;
      original: {
        priceRaw: string;
        stockText: string;
        position: number;
      };
    }
  | {
      kind: "new";
      clientId: string;
      sku: string;
      size: string;
      color: string;
      model: string;
      priceRaw: string;
      stockText: string;
    };

export type DraftPhoto =
  | {
      kind: "existing";
      clientId: string;
      id: string;
      url: string;
      alt: string;
      originalAlt: string;
      originalPosition: number;
    }
  | {
      kind: "file";
      clientId: string;
      file: File;
      previewUrl: string;
      alt: string;
    }
  | {
      kind: "url";
      clientId: string;
      url: string;
      alt: string;
    };

export function swapItems<T>(
  list: readonly T[],
  index: number,
  dir: -1 | 1,
): T[] {
  const target = index + dir;
  if (target < 0 || target >= list.length) {
    return [...list];
  }
  const next = [...list];
  const current = next[index];
  const neighbor = next[target];
  if (current === undefined || neighbor === undefined) {
    return next;
  }
  next[index] = neighbor;
  next[target] = current;
  return next;
}

export function fromServerVariants(
  variants: readonly Variant[],
): DraftVariant[] {
  return variants.map((variant, index) => {
    const priceRaw = String(variant.price);
    const stockText = String(variant.stock);
    return {
      kind: "existing",
      clientId: variant.id,
      id: variant.id,
      sku: variant.sku,
      size: text(variant.size) ?? "",
      color: text(variant.color) ?? "",
      model: text(variant.model) ?? "",
      priceRaw,
      stockText,
      available: variant.available,
      original: {
        priceRaw,
        stockText,
        position: index,
      },
    };
  });
}

export function fromServerPhotos(
  images: readonly ProductPhoto[],
): DraftPhoto[] {
  const sorted = [...images].sort((a, b) => a.position - b.position);
  return sorted.map((image, index) => {
    const alt = text(image.alt) ?? "";
    return {
      kind: "existing",
      clientId: image.id,
      id: image.id,
      url: image.url,
      alt,
      originalAlt: alt,
      originalPosition: index,
    };
  });
}

export function parseVariantPrice(raw: string): number | null | undefined {
  const clean = raw.replace(/[^0-9]/g, "");
  if (clean === "") return null;
  const n = Number(clean);
  return Number.isInteger(n) && n >= 0 ? n : undefined;
}

export function variantComboKey(variant: {
  size: string;
  color: string;
  model: string;
}): string {
  return [
    variant.size.trim().toLowerCase(),
    variant.color.trim().toLowerCase(),
    variant.model.trim().toLowerCase(),
  ].join("|");
}

export function validateDraftVariants(
  variants: readonly DraftVariant[],
): string | null {
  const combos = new Set<string>();

  for (const variant of variants) {
    const label =
      variant.kind === "existing"
        ? variant.sku
        : [variant.size, variant.color, variant.model]
            .filter(Boolean)
            .join(" / ") || "varian baru";

    if (parseVariantPrice(variant.priceRaw) === undefined) {
      return `Harga ${label} harus angka 0 atau lebih, atau kosongkan.`;
    }
    if (parseStock(variant.stockText) === null) {
      return `Stok ${label} harus angka 0 atau lebih.`;
    }

    const key = variantComboKey(variant);
    if (combos.has(key)) {
      return `Kombinasi ukuran, warna, dan model untuk ${label} duplikat.`;
    }
    combos.add(key);
  }

  return null;
}

export function isVariantsDirty(
  variants: readonly DraftVariant[],
  deletedIds: readonly string[],
): boolean {
  if (deletedIds.length > 0) return true;
  return variants.some((item, index) => {
    if (item.kind === "new") return true;
    return (
      item.priceRaw !== item.original.priceRaw ||
      item.stockText !== item.original.stockText ||
      index !== item.original.position
    );
  });
}

export function isPhotosDirty(
  photos: readonly DraftPhoto[],
  deletedIds: readonly string[],
): boolean {
  if (deletedIds.length > 0) return true;
  return photos.some((photo, index) => {
    if (photo.kind !== "existing") return true;
    return (
      photo.alt.trim() !== photo.originalAlt || index !== photo.originalPosition
    );
  });
}

/**
 * Builds the transactional diff for variants. Only sends fields that actually
 * changed on existing rows so concurrent buyer stock deductions are never
 * overwritten when reordering or updating unrelated fields.
 */
export function buildBulkVariantPayload(
  variants: readonly DraftVariant[],
  deletedIds: readonly string[],
): {
  createVariants?: CreateVariantPayload[];
  updateVariants?: UpdateVariantPayload[];
  deleteVariantIds?: string[];
} {
  const createVariants: CreateVariantPayload[] = [];
  const updateVariants: UpdateVariantPayload[] = [];
  const anyOrderChanged = variants.some(
    (item, index) => item.kind === "new" || index !== item.original.position,
  );

  for (const [index, item] of variants.entries()) {
    const price = parseVariantPrice(item.priceRaw);
    const stock = parseStock(item.stockText) ?? 0;

    if (item.kind === "new") {
      createVariants.push({
        stock,
        position: index,
        ...(item.sku.trim() ? { sku: item.sku.trim() } : {}),
        ...(item.size.trim() ? { size: item.size.trim() } : {}),
        ...(item.color.trim() ? { color: item.color.trim() } : {}),
        ...(item.model.trim() ? { model: item.model.trim() } : {}),
        ...(price !== null && price !== undefined ? { price } : {}),
      });
      continue;
    }

    const priceDirty = item.priceRaw !== item.original.priceRaw;
    const stockDirty = item.stockText !== item.original.stockText;
    const posDirty = anyOrderChanged || index !== item.original.position;

    if (!priceDirty && !stockDirty && !posDirty) {
      continue;
    }

    updateVariants.push({
      id: item.id,
      ...(priceDirty ? { price: price ?? null } : {}),
      ...(stockDirty ? { stock } : {}),
      ...(posDirty ? { position: index } : {}),
    });
  }

  return {
    ...(createVariants.length > 0 ? { createVariants } : {}),
    ...(updateVariants.length > 0 ? { updateVariants } : {}),
    ...(deletedIds.length > 0 ? { deleteVariantIds: [...deletedIds] } : {}),
  };
}

/** Builds the transactional diff for images after any newly queued files are uploaded. */
export function buildBulkImagePayload(
  photos: readonly DraftPhoto[],
  uploadedIdsByClientId: ReadonlyMap<string, string>,
  deletedIds: readonly string[],
): {
  createImages?: CreateImagePayload[];
  updateImages?: UpdateImagePayload[];
  deleteImageIds?: string[];
} {
  const createImages: CreateImagePayload[] = [];
  const updateImages: UpdateImagePayload[] = [];
  const anyOrderChanged = photos.some(
    (photo, index) =>
      photo.kind !== "existing" || index !== photo.originalPosition,
  );

  for (const [index, photo] of photos.entries()) {
    const alt = photo.alt.trim();

    if (photo.kind === "url") {
      createImages.push({
        url: photo.url,
        position: index,
        ...(alt ? { alt } : {}),
      });
      continue;
    }

    if (photo.kind === "file") {
      const uploadedId = uploadedIdsByClientId.get(photo.clientId);
      if (!uploadedId) continue;
      updateImages.push({
        id: uploadedId,
        alt: alt === "" ? null : alt,
        position: index,
      });
      continue;
    }

    const altDirty = alt !== photo.originalAlt;
    const posDirty = anyOrderChanged || index !== photo.originalPosition;
    if (!altDirty && !posDirty) continue;

    updateImages.push({
      id: photo.id,
      ...(altDirty ? { alt: alt === "" ? null : alt } : {}),
      ...(posDirty ? { position: index } : {}),
    });
  }

  return {
    ...(createImages.length > 0 ? { createImages } : {}),
    ...(updateImages.length > 0 ? { updateImages } : {}),
    ...(deletedIds.length > 0 ? { deleteImageIds: [...deletedIds] } : {}),
  };
}
