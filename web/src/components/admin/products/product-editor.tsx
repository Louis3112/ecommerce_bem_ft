import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import {
  adminKeys,
  useAdminCategories,
  useSaveProductBulk,
  useUploadProductImage,
} from "../../../lib/api/hooks";
import { useIsAdmin } from "../../../lib/auth/guard";
import { useRupiahInput } from "../../../lib/rupiah-input";
import { cn } from "../../../lib/utils";
import { useToasts } from "../../ui/Toasts";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import {
  FIELD,
  LABEL,
  NO_CATEGORY,
  PANEL,
  SELECT_FIELD,
  STATUS_LABEL,
  STATUS_ORDER,
  SectionTitle,
  parseRupiah,
  productSaveError,
  refreshProducts,
  text,
  uploadError,
  type ProductDetail,
  type ProductStatus,
} from "./shared";
import {
  buildBulkImagePayload,
  buildBulkVariantPayload,
  fromServerPhotos,
  fromServerVariants,
  isPhotosDirty,
  isVariantsDirty,
  validateDraftVariants,
  type DraftPhoto,
  type DraftVariant,
} from "./draft";
import { DraftVariantsSection } from "./draft-variants-section";
import { DraftPhotosSection } from "./draft-photos-section";

function revokePhotoPreviews(photos: readonly DraftPhoto[]) {
  for (const photo of photos) {
    if (photo.kind === "file") {
      URL.revokeObjectURL(photo.previewUrl);
    }
  }
}

export function ProductEditor({
  detail,
  onDirtyChange,
}: {
  detail: ProductDetail;
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const isAdmin = useIsAdmin();
  const { data: categories } = useAdminCategories(isAdmin);
  const queryClient = useQueryClient();
  const { push } = useToasts();
  const bulkMut = useSaveProductBulk(detail.id);
  const uploadMut = useUploadProductImage(detail.id);

  const [name, setName] = useState(detail.name);
  const price = useRupiahInput(String(detail.basePrice));
  const [description, setDescription] = useState(
    text(detail.description) ?? "",
  );
  const [status, setStatus] = useState<ProductStatus>(detail.status);
  const [categoryPick, setCategoryPick] = useState("");

  const [draftVariants, setDraftVariants] = useState<DraftVariant[]>(() =>
    fromServerVariants(detail.variants),
  );
  const [deletedVariantIds, setDeletedVariantIds] = useState<string[]>([]);

  const [draftPhotos, setDraftPhotos] = useState<DraftPhoto[]>(() =>
    fromServerPhotos(detail.images),
  );
  const [deletedImageIds, setDeletedImageIds] = useState<string[]>([]);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const photosRef = useRef(draftPhotos);
  useEffect(() => {
    photosRef.current = draftPhotos;
  }, [draftPhotos]);
  useEffect(() => () => revokePhotoPreviews(photosRef.current), []);

  const currentCategory = text(detail.categoryName);
  const originalDescription = text(detail.description) ?? "";

  const productDirty =
    name.trim() !== detail.name ||
    price.raw !== String(detail.basePrice) ||
    description.trim() !== originalDescription ||
    status !== detail.status ||
    categoryPick !== "";

  const variantsDirty = isVariantsDirty(draftVariants, deletedVariantIds);
  const photosDirty = isPhotosDirty(draftPhotos, deletedImageIds);
  const dirty = productDirty || variantsDirty || photosDirty;

  useEffect(() => {
    onDirtyChange?.(dirty);
    return () => onDirtyChange?.(false);
  }, [dirty, onDirtyChange]);

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const resetFromDetail = (nextDetail: ProductDetail) => {
    revokePhotoPreviews(draftPhotos);
    setName(nextDetail.name);
    price.reset(String(nextDetail.basePrice));
    setDescription(text(nextDetail.description) ?? "");
    setStatus(nextDetail.status);
    setCategoryPick("");
    setDraftVariants(fromServerVariants(nextDetail.variants));
    setDeletedVariantIds([]);
    setDraftPhotos(fromServerPhotos(nextDetail.images));
    setDeletedImageIds([]);
    setFormError(null);
  };

  const handleDiscard = () => {
    resetFromDetail(detail);
    push({ kind: "success", message: "Perubahan draft dibatalkan." });
  };

  const handleSaveAll = async () => {
    if (!dirty || saving) return;

    if (!name.trim()) {
      setFormError("Nama produk tidak boleh kosong.");
      return;
    }
    const basePrice = parseRupiah(price.raw);
    if (basePrice === null) {
      setFormError("Harga dasar harus angka rupiah lebih dari 0.");
      return;
    }
    const variantErr = validateDraftVariants(draftVariants);
    if (variantErr) {
      setFormError(variantErr);
      return;
    }

    setFormError(null);
    setSaving(true);

    try {
      const uploadedIds = new Map<string, string>();
      const knownImageIds = new Set(detail.images.map((img) => img.id));
      let latestDetail: ProductDetail = detail;

      for (const photo of draftPhotos) {
        if (photo.kind !== "file") continue;
        const form = new FormData();
        form.append("file", photo.file);
        try {
          latestDetail = await uploadMut.mutateAsync(form);
        } catch (err) {
          push({ kind: "error", message: uploadError(err) });
          return;
        }
        const added = latestDetail.images.find(
          (img) => !knownImageIds.has(img.id),
        );
        if (added) {
          knownImageIds.add(added.id);
          uploadedIds.set(photo.clientId, added.id);
        }
      }

      const productPatch = productDirty
        ? {
            ...(name.trim() !== detail.name ? { name: name.trim() } : {}),
            ...(basePrice !== detail.basePrice ? { basePrice } : {}),
            ...(description.trim() !== originalDescription
              ? { description: description.trim() }
              : {}),
            ...(status !== detail.status ? { status } : {}),
            ...(categoryPick === ""
              ? {}
              : {
                  categoryId:
                    categoryPick === NO_CATEGORY ? null : categoryPick,
                }),
          }
        : undefined;

      const variantPayload = variantsDirty
        ? buildBulkVariantPayload(draftVariants, deletedVariantIds)
        : {};

      const imagePayload = photosDirty
        ? buildBulkImagePayload(draftPhotos, uploadedIds, deletedImageIds)
        : {};

      const bulkBody = {
        ...(productPatch && Object.keys(productPatch).length > 0
          ? { product: productPatch }
          : {}),
        ...variantPayload,
        ...imagePayload,
      };

      const saved =
        Object.keys(bulkBody).length > 0
          ? await bulkMut.mutateAsync(bulkBody)
          : latestDetail;

      queryClient.setQueryData(adminKeys.product(detail.id), saved);
      refreshProducts(queryClient);
      resetFromDetail(saved);
      push({ kind: "success", message: "Semua perubahan produk tersimpan." });
    } catch (err) {
      push({ kind: "error", message: productSaveError(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-2">
      <div className={PANEL}>
        <SectionTitle>Info produk</SectionTitle>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className={LABEL} htmlFor="edit-name">
              Nama produk
            </label>
            <Input
              id="edit-name"
              className="rounded-none"
              disabled={saving}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <div>
            <label className={LABEL} htmlFor="edit-price">
              Harga dasar (Rp)
            </label>
            <Input
              id="edit-price"
              className="rounded-none"
              inputMode="numeric"
              disabled={saving}
              value={price.display}
              onChange={(event) => price.onChange(event.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={LABEL} htmlFor="edit-description">
              Deskripsi
            </label>
            <textarea
              id="edit-description"
              className={cn(FIELD, "min-h-20")}
              disabled={saving}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>
          <div>
            <label className={LABEL} htmlFor="edit-status">
              Status
            </label>
            <select
              id="edit-status"
              className={SELECT_FIELD}
              disabled={saving}
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as ProductStatus)
              }
            >
              {STATUS_ORDER.map((option) => (
                <option key={option} value={option}>
                  {STATUS_LABEL[option]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL} htmlFor="edit-category">
              Kategori — sekarang: {currentCategory ?? "tanpa kategori"}
            </label>
            <select
              id="edit-category"
              className={SELECT_FIELD}
              disabled={saving}
              value={categoryPick}
              onChange={(event) => setCategoryPick(event.target.value)}
            >
              <option value="">Biarkan seperti sekarang</option>
              <option value={NO_CATEGORY}>Tanpa kategori</option>
              {(categories ?? []).map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <DraftVariantsSection
        variants={draftVariants}
        onChange={setDraftVariants}
        onDeleteExisting={(id) =>
          setDeletedVariantIds((prev) =>
            prev.includes(id) ? prev : [...prev, id],
          )
        }
        disabled={saving}
      />

      <DraftPhotosSection
        photos={draftPhotos}
        onChange={setDraftPhotos}
        onDeleteExisting={(id) =>
          setDeletedImageIds((prev) =>
            prev.includes(id) ? prev : [...prev, id],
          )
        }
        disabled={saving}
      />

      {formError && (
        <p className="text-sm font-medium text-danger">{formError}</p>
      )}

      <div className="sticky bottom-0 z-10 -mx-5 -mb-5 flex flex-wrap items-center justify-between gap-3 border-t border-border bg-card/95 px-5 py-3.5 backdrop-blur-sm sm:-mx-6 sm:-mb-5 sm:px-6">
        <p className="text-xs font-bold tracking-[0.15em] uppercase">
          {dirty ? (
            <span className="text-volt">Ada perubahan belum disimpan</span>
          ) : (
            <span className="text-muted-foreground">
              Semua perubahan tersimpan
            </span>
          )}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={!dirty || saving}
            onClick={handleDiscard}
            className="rounded-none text-xs font-bold tracking-widest uppercase"
          >
            Batalkan
          </Button>
          <Button
            type="button"
            disabled={!dirty || saving}
            onClick={() => void handleSaveAll()}
            className="rounded-none bg-volt text-xs font-bold tracking-widest text-volt-foreground uppercase hover:bg-volt/90"
          >
            {saving ? "Menyimpan…" : "Simpan semua perubahan"}
          </Button>
        </div>
      </div>
    </div>
  );
}
