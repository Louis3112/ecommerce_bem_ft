import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { api } from "../../../lib/api/fetch";
import { unwrap } from "../../../lib/api/envelope";
import {
  adminKeys,
  useAdminCategories,
  useCreateProduct,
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
  PANEL,
  SALE_TYPE_LABEL,
  SALE_TYPE_ORDER,
  SELECT_FIELD,
  SectionTitle,
  fromDatetimeLocal,
  parseRupiah,
  productSaveError,
  refreshProducts,
  uploadError,
  validatePreorderWindow,
  type ProductDetail,
  type ProductSaleType,
} from "./shared";
import {
  buildBulkImagePayload,
  buildBulkVariantPayload,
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

export function CreateProductForm({
  onCreated,
  onCancel,
  onDirtyChange,
}: {
  onCreated: (id: string) => void;
  onCancel: () => void;
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const isAdmin = useIsAdmin();
  const { data: categories } = useAdminCategories(isAdmin);
  const queryClient = useQueryClient();
  const { push } = useToasts();
  const createMut = useCreateProduct();

  const [name, setName] = useState("");
  const price = useRupiahInput("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<"draft" | "published">("draft");
  const [saleType, setSaleType] = useState<ProductSaleType>("ready_stock");
  const [preorderStartsLocal, setPreorderStartsLocal] = useState("");
  const [preorderEndsLocal, setPreorderEndsLocal] = useState("");
  const [preorderNote, setPreorderNote] = useState("");
  const [draftVariants, setDraftVariants] = useState<DraftVariant[]>([]);
  const [draftPhotos, setDraftPhotos] = useState<DraftPhoto[]>([]);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const photosRef = useRef(draftPhotos);
  useEffect(() => {
    photosRef.current = draftPhotos;
  }, [draftPhotos]);
  useEffect(() => () => revokePhotoPreviews(photosRef.current), []);

  const dirty =
    name.trim() !== "" ||
    price.raw !== "" ||
    categoryId !== "" ||
    description.trim() !== "" ||
    saleType !== "ready_stock" ||
    preorderStartsLocal !== "" ||
    preorderEndsLocal !== "" ||
    preorderNote.trim() !== "" ||
    draftVariants.length > 0 ||
    draftPhotos.length > 0;

  useEffect(() => {
    onDirtyChange?.(dirty);
    return () => onDirtyChange?.(false);
  }, [dirty, onDirtyChange]);

  const handleSave = async () => {
    if (saving) return;

    if (!name.trim()) {
      setFormError("Isi nama produk dulu.");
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
    if (saleType === "preorder") {
      const windowErr = validatePreorderWindow(
        preorderStartsLocal,
        preorderEndsLocal,
      );
      if (windowErr) {
        setFormError(windowErr);
        return;
      }
    }

    setFormError(null);
    setSaving(true);

    try {
      const { createVariants } = buildBulkVariantPayload(draftVariants, []);
      const hasFiles = draftPhotos.some((photo) => photo.kind === "file");

      // When there are only URL images, send them inline in the same create transaction.
      const inlineImages =
        !hasFiles && draftPhotos.length > 0
          ? draftPhotos
            .filter(
              (photo): photo is Extract<DraftPhoto, { kind: "url" }> =>
                photo.kind === "url",
            )
            .map((photo, index) => ({
              url: photo.url,
              position: index,
              ...(photo.alt.trim() ? { alt: photo.alt.trim() } : {}),
            }))
          : undefined;

      const preorderStartsAt =
        saleType === "preorder" ? fromDatetimeLocal(preorderStartsLocal) : null;
      const preorderEndsAt =
        saleType === "preorder" ? fromDatetimeLocal(preorderEndsLocal) : null;
      const trimmedPreorderNote =
        saleType === "preorder" ? preorderNote.trim() : "";

      let detail = await createMut.mutateAsync({
        name: name.trim(),
        basePrice,
        status,
        saleType,
        ...(preorderStartsAt ? { preorderStartsAt } : {}),
        ...(preorderEndsAt ? { preorderEndsAt } : {}),
        ...(trimmedPreorderNote ? { preorderNote: trimmedPreorderNote } : {}),
        ...(categoryId ? { categoryId } : {}),
        ...(description.trim() ? { description: description.trim() } : {}),
        ...(createVariants ? { variants: createVariants } : {}),
        ...(inlineImages ? { images: inlineImages } : {}),
      });

      if (hasFiles) {
        const uploadedIds = new Map<string, string>();
        const knownImageIds = new Set(detail.images.map((img) => img.id));

        for (const photo of draftPhotos) {
          if (photo.kind !== "file") continue;
          const form = new FormData();
          form.append("file", photo.file);
          try {
            detail = await unwrap<ProductDetail>(
              api.POST("/admin/products/{id}/images/upload", {
                params: { path: { id: detail.id } },
                body: form as never,
              }),
            );
          } catch (err) {
            push({
              kind: "error",
              message: `Produk tersimpan, tetapi gagal unggah foto: ${uploadError(err)}`,
            });
            refreshProducts(queryClient);
            onCreated(detail.id);
            return;
          }
          const added = detail.images.find((img) => !knownImageIds.has(img.id));
          if (added) {
            knownImageIds.add(added.id);
            uploadedIds.set(photo.clientId, added.id);
          }
        }

        const imagePayload = buildBulkImagePayload(
          draftPhotos,
          uploadedIds,
          [],
        );
        if (Object.keys(imagePayload).length > 0) {
          detail = await unwrap<ProductDetail>(
            api.PATCH("/admin/products/{id}/bulk", {
              params: { path: { id: detail.id } },
              body: imagePayload,
            }),
          );
        }
      }

      revokePhotoPreviews(draftPhotos);
      queryClient.setQueryData(adminKeys.product(detail.id), detail);
      refreshProducts(queryClient);
      push({ kind: "success", message: "Produk baru tersimpan." });
      onCreated(detail.id);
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
            <label className={LABEL} htmlFor="new-name">
              Nama produk
            </label>
            <Input
              id="new-name"
              className="rounded-none"
              disabled={saving}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Hoodie FT 2026"
            />
          </div>
          <div>
            <label className={LABEL} htmlFor="new-price">
              Harga dasar (Rp)
            </label>
            <Input
              id="new-price"
              className="rounded-none"
              inputMode="numeric"
              disabled={saving}
              value={price.display}
              onChange={(event) => price.onChange(event.target.value)}
              placeholder="149.000"
            />
          </div>
          <div>
            <label className={LABEL} htmlFor="new-category">
              Kategori
            </label>
            <select
              id="new-category"
              className={SELECT_FIELD}
              disabled={saving}
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
            >
              <option value="">Tanpa kategori</option>
              {(categories ?? []).map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <span className={LABEL}>Status</span>
            <div className="flex gap-2">
              {(["draft", "published"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  disabled={saving}
                  onClick={() => setStatus(option)}
                  className={cn(
                    "flex-1 border px-3 py-2 text-xs font-bold tracking-widest uppercase transition-colors",
                    status === option
                      ? "border-volt bg-volt text-volt-foreground"
                      : "border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  {option === "draft" ? "Draft" : "Publish"}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">
              {status === "draft"
                ? "Draft: produk belum ditampilkan secara umum dan belum dapat dipesan customer (hanya terlihat di panel admin)."
                : "Publish: produk langsung tampil di katalog dan dapat dipesan customer."}
            </p>
          </div>
          <div className="sm:col-span-2">
            <span className={LABEL}>Tipe penjualan</span>
            <div className="flex gap-2">
              {SALE_TYPE_ORDER.map((option) => (
                <button
                  key={option}
                  type="button"
                  disabled={saving}
                  onClick={() => setSaleType(option)}
                  className={cn(
                    "flex-1 border px-3 py-2 text-xs font-bold tracking-widest uppercase transition-colors",
                    saleType === option
                      ? "border-volt bg-volt text-volt-foreground"
                      : "border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  {SALE_TYPE_LABEL[option]}
                </button>
              ))}
            </div>
          </div>
          {saleType === "preorder" && (
            <div className="grid gap-4 border border-volt/40 bg-volt/5 p-4 sm:col-span-2 sm:grid-cols-2">
              <p className="text-xs text-muted-foreground sm:col-span-2">
                Pelanggan dapat memesan tanpa batas stok gudang selama periode
                pre-order terbuka. Kosongkan tanggal bila PO dibuka terus selama
                produk berstatus aktif.
              </p>
              <div>
                <label className={LABEL} htmlFor="new-po-starts">
                  Mulai PO (opsional)
                </label>
                <Input
                  id="new-po-starts"
                  type="datetime-local"
                  className="rounded-none scheme-dark"
                  disabled={saving}
                  value={preorderStartsLocal}
                  onChange={(event) =>
                    setPreorderStartsLocal(event.target.value)
                  }
                />
              </div>
              <div>
                <label className={LABEL} htmlFor="new-po-ends">
                  Tutup PO (opsional)
                </label>
                <Input
                  id="new-po-ends"
                  type="datetime-local"
                  className="rounded-none scheme-dark"
                  disabled={saving}
                  value={preorderEndsLocal}
                  onChange={(event) => setPreorderEndsLocal(event.target.value)}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={LABEL} htmlFor="new-po-note">
                  Catatan estimasi PO (opsional)
                </label>
                <Input
                  id="new-po-note"
                  className="rounded-none"
                  maxLength={300}
                  disabled={saving}
                  value={preorderNote}
                  onChange={(event) => setPreorderNote(event.target.value)}
                  placeholder="Contoh: Estimasi produksi 14 hari kerja setelah PO ditutup"
                />
              </div>
            </div>
          )}
          <div className="sm:col-span-2">
            <label className={LABEL} htmlFor="new-description">
              Deskripsi
            </label>
            <textarea
              id="new-description"
              className={cn(FIELD, "min-h-20")}
              disabled={saving}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Bahan, sablon, dan potongan…"
            />
          </div>
        </div>
      </div>

      <DraftVariantsSection
        variants={draftVariants}
        onChange={setDraftVariants}
        saleType={saleType}
        disabled={saving}
      />

      <DraftPhotosSection
        photos={draftPhotos}
        onChange={setDraftPhotos}
        disabled={saving}
      />

      {formError && (
        <p className="text-sm font-medium text-danger">{formError}</p>
      )}

      <div className="sticky bottom-0 z-10 -mx-5 -mb-5 flex flex-wrap items-center justify-between gap-3 border-t border-border bg-card/95 px-5 py-3.5 backdrop-blur-sm sm:-mx-6 sm:-mb-5 sm:px-6">
        <p className="text-xs text-muted-foreground">
          {draftVariants.length} varian · {draftPhotos.length} foto siap
          disimpan
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={onCancel}
            className="rounded-none text-xs font-bold tracking-widest uppercase"
          >
            Batal
          </Button>
          <Button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="rounded-none bg-volt text-xs font-bold tracking-widest text-volt-foreground uppercase hover:bg-volt/90"
          >
            {saving ? "Menyimpan…" : "Simpan produk"}
          </Button>
        </div>
      </div>
    </div>
  );
}
