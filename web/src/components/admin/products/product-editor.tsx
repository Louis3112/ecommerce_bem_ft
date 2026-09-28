import { useQueryClient } from "@tanstack/react-query";
import { useState, type ChangeEvent, type FormEvent } from "react";
import {
  useAdminCategories,
  useCreateProductImage,
  useUpdateProduct,
  useUploadProductImage,
} from "../../../lib/api/hooks";
import { useIsAdmin } from "../../../lib/auth/guard";
import { useToasts } from "../../ui/Toasts";
import { useRupiahInput } from "../../../lib/rupiah-input";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { cn } from "../../../lib/utils";
import {
  FIELD,
  LABEL,
  NO_CATEGORY,
  PANEL,
  STATUS_LABEL,
  STATUS_ORDER,
  parseRupiah,
  photoError,
  productSaveError,
  refreshProducts,
  text,
  uploadError,
  SectionTitle,
  type ProductDetail,
  type ProductStatus,
  type Variant,
} from "./shared";
import { VariantRow } from "./variant-row";
import { AddVariantForm } from "./add-variant-form";
import { ProductPhotoItem } from "./product-photo-item";

export function ProductEditor({ detail }: { detail: ProductDetail }) {
  const isAdmin = useIsAdmin();
  const { data: categories } = useAdminCategories(isAdmin);
  const queryClient = useQueryClient();
  const { push } = useToasts();
  const updateMut = useUpdateProduct(detail.id);
  const uploadMut = useUploadProductImage(detail.id);
  const createUrlMut = useCreateProductImage(detail.id);

  const [name, setName] = useState(detail.name);
  const price = useRupiahInput(String(detail.basePrice));
  const [description, setDescription] = useState(
    text(detail.description) ?? "",
  );
  const [status, setStatus] = useState<ProductStatus>(detail.status);
  const [categoryPick, setCategoryPick] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const [showUrlForm, setShowUrlForm] = useState(false);
  const [urlText, setUrlText] = useState("");
  const [urlAlt, setUrlAlt] = useState("");
  const [urlFormError, setUrlFormError] = useState<string | null>(null);

  const currentCategory = text(detail.categoryName);

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) {
      setFormError("Nama produk tidak boleh kosong.");
      return;
    }
    const priceValue = parseRupiah(price.raw);
    if (priceValue === null) {
      setFormError("Harga harus angka rupiah lebih dari 0.");
      return;
    }
    setFormError(null);
    updateMut.mutate(
      {
        name: name.trim(),
        basePrice: priceValue,
        description: description.trim(),
        status,
        ...(categoryPick === ""
          ? {}
          : {
              categoryId: (categoryPick === NO_CATEGORY
                ? null
                : categoryPick) as unknown as Record<string, never> | null,
            }),
      },
      {
        onSuccess: () => {
          refreshProducts(queryClient);
          push({ kind: "success", message: "Perubahan produk tersimpan." });
          setCategoryPick("");
        },
        onError: (err) =>
          push({ kind: "error", message: productSaveError(err) }),
      },
    );
  };

  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      push({ kind: "error", message: "Pilih foto dulu." });
      return;
    }
    const form = new FormData();
    form.append("file", file);
    uploadMut.mutate(form, {
      onSuccess: () => {
        refreshProducts(queryClient);
        push({ kind: "success", message: "Foto produk diunggah." });
      },
      onError: (err) => push({ kind: "error", message: uploadError(err) }),
    });
  };

  const sortedImages = [...detail.images].sort(
    (a, b) => a.position - b.position,
  );

  const saveUrlImage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const url = urlText.trim();
    if (url === "") {
      setUrlFormError("Isi URL gambar dulu.");
      return;
    }
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      setUrlFormError("URL-nya kelihatan tidak valid. Coba periksa lagi.");
      return;
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      setUrlFormError("URL harus diawali http:// atau https://.");
      return;
    }
    setUrlFormError(null);
    createUrlMut.mutate(
      {
        url,
        ...(urlAlt.trim() ? { alt: urlAlt.trim() } : {}),
      },
      {
        onSuccess: () => {
          refreshProducts(queryClient);
          push({ kind: "success", message: "Foto ditambahkan dari URL." });
          setShowUrlForm(false);
          setUrlText("");
          setUrlAlt("");
        },
        onError: (err) => push({ kind: "error", message: photoError(err) }),
      },
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <div className={PANEL}>
        <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={LABEL} htmlFor="edit-name">
              Nama produk
            </label>
            <Input
              id="edit-name"
              className="rounded-none"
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
              className={FIELD}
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
              className={FIELD}
              value={categoryPick}
              onChange={(event) => setCategoryPick(event.target.value)}
            >
              <option value="">Jangan diubah</option>
              <option value={NO_CATEGORY}>Lepas dari kategori</option>
              {(categories ?? []).map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
          {formError && (
            <p className="text-sm text-danger sm:col-span-2">{formError}</p>
          )}
          <div className="sm:col-span-2">
            <Button
              type="submit"
              disabled={updateMut.isPending}
              className="rounded-none bg-volt font-bold tracking-widest text-volt-foreground uppercase hover:bg-volt/90"
            >
              {updateMut.isPending ? "Menyimpan…" : "Simpan info produk"}
            </Button>
          </div>
        </form>
      </div>

      <div className={PANEL}>
        <SectionTitle>Varian ({detail.variants.length})</SectionTitle>
        {detail.variants.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            Belum ada varian. Tambahkan ukuran atau warna pertama di bawah.
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {detail.variants.map((variant: Variant) => (
              <VariantRow
                key={variant.id}
                productId={detail.id}
                variant={variant}
              />
            ))}
          </ul>
        )}
        <AddVariantForm productId={detail.id} />
      </div>

      <div className={PANEL}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SectionTitle>Foto ({detail.images.length})</SectionTitle>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setShowUrlForm((value) => !value);
                setUrlFormError(null);
              }}
              className="rounded-none text-xs font-bold tracking-widest uppercase"
            >
              {showUrlForm ? "Tutup URL" : "Tambah via URL"}
            </Button>
            <label
              className={cn(
                "cursor-pointer bg-volt px-4 py-2 text-xs font-bold tracking-widest text-volt-foreground uppercase transition-transform hover:-translate-y-0.5",
                uploadMut.isPending && "pointer-events-none opacity-60",
              )}
            >
              {uploadMut.isPending ? "Mengunggah…" : "Unggah foto"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                className="hidden"
                disabled={uploadMut.isPending}
                onChange={onFile}
              />
            </label>
          </div>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          JPG, PNG, WebP, atau AVIF sampai 5 MB — atau pasang tautan gambar.
        </p>

        {showUrlForm && (
          <form
            onSubmit={saveUrlImage}
            className="mt-3 border border-dashed border-border p-4"
          >
            <p className="text-[11px] font-bold tracking-[0.2em] text-muted-foreground uppercase">
              Tambah foto dari URL
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
              <div>
                <label className={LABEL} htmlFor="img-url">
                  URL gambar
                </label>
                <Input
                  id="img-url"
                  className="rounded-none"
                  value={urlText}
                  onChange={(event) => setUrlText(event.target.value)}
                  placeholder="https://cdn.example.com/foto.webp"
                />
              </div>
              <div>
                <label className={LABEL} htmlFor="img-url-alt">
                  Teks alternatif (opsional)
                </label>
                <Input
                  id="img-url-alt"
                  className="rounded-none"
                  value={urlAlt}
                  onChange={(event) => setUrlAlt(event.target.value)}
                  placeholder="Hoodie, tampak depan"
                />
              </div>
              <div className="flex items-end">
                <Button
                  type="submit"
                  size="sm"
                  disabled={createUrlMut.isPending}
                  className="rounded-none bg-volt font-bold tracking-widest text-volt-foreground uppercase hover:bg-volt/90"
                >
                  {createUrlMut.isPending ? "Menambahkan…" : "Tambahkan"}
                </Button>
              </div>
            </div>
            {urlFormError && (
              <p className="mt-2 text-sm text-danger">{urlFormError}</p>
            )}
          </form>
        )}

        {detail.images.length === 0 ? (
          <p className="mt-3 border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            Belum ada foto untuk produk ini.
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {sortedImages.map((photo, index) => (
              <ProductPhotoItem
                key={photo.id}
                productId={detail.id}
                photo={photo}
                index={index}
                total={sortedImages.length}
                neighbor={(dir) => sortedImages[index + dir] ?? null}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
