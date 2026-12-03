import { useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { useAdminCategories, useCreateProduct } from "../../../lib/api/hooks";
import { useIsAdmin } from "../../../lib/auth/guard";
import { useToasts } from "../../ui/Toasts";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { cn } from "../../../lib/utils";
import {
  FIELD,
  SELECT_FIELD,
  LABEL,
  parseRupiah,
  productSaveError,
  refreshProducts,
} from "./shared";

export function CreateProductForm({
  onCreated,
  onCancel,
}: {
  onCreated: (id: string) => void;
  onCancel: () => void;
}) {
  const isAdmin = useIsAdmin();
  const { data: categories } = useAdminCategories(isAdmin);
  const queryClient = useQueryClient();
  const { push } = useToasts();
  const createMut = useCreateProduct();

  const [name, setName] = useState("");
  const [priceText, setPriceText] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<"draft" | "published">("draft");
  const [formError, setFormError] = useState<string | null>(null);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) {
      setFormError("Isi nama produk dulu.");
      return;
    }
    const price = parseRupiah(priceText);
    if (price === null) {
      setFormError("Harga harus angka rupiah lebih dari 0.");
      return;
    }
    setFormError(null);
    createMut.mutate(
      {
        name: name.trim(),
        basePrice: price,
        status,
        ...(categoryId ? { categoryId } : {}),
        ...(description.trim() ? { description: description.trim() } : {}),
      },
      {
        onSuccess: (detail) => {
          refreshProducts(queryClient);
          push({ kind: "success", message: "Produk baru tersimpan." });
          onCreated(detail.id);
        },
        onError: (err) =>
          push({ kind: "error", message: productSaveError(err) }),
      },
    );
  };

  return (
    <form onSubmit={submit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={LABEL} htmlFor="new-name">
            Nama produk
          </label>
          <Input
            id="new-name"
            className="rounded-none"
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
            value={priceText}
            onChange={(event) => setPriceText(event.target.value)}
            placeholder="149000"
          />
        </div>
        <div>
          <label className={LABEL} htmlFor="new-category">
            Kategori
          </label>
          <select
            id="new-category"
            className={SELECT_FIELD}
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
          <span className={LABEL}>Status awal</span>
          <div className="flex gap-2">
            {(["draft", "published"] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setStatus(option)}
                className={cn(
                  "flex-1 border px-3 py-2 text-xs font-bold tracking-widest uppercase transition-colors",
                  status === option
                    ? "border-volt bg-volt text-volt-foreground"
                    : "border-border text-muted-foreground hover:text-foreground",
                )}
              >
                {option === "draft" ? "Konsep" : "Langsung aktif"}
              </button>
            ))}
          </div>
        </div>
        <div className="sm:col-span-2">
          <label className={LABEL} htmlFor="new-description">
            Deskripsi
          </label>
          <textarea
            id="new-description"
            className={cn(FIELD, "min-h-20")}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Bahan, sablon, dan potongan…"
          />
        </div>
      </div>
      {formError && <p className="mt-3 text-sm text-danger">{formError}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          type="submit"
          disabled={createMut.isPending}
          className="rounded-none bg-volt font-bold tracking-widest text-volt-foreground uppercase hover:bg-volt/90"
        >
          {createMut.isPending ? "Menyimpan…" : "Simpan produk"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          className="rounded-none font-bold tracking-widest uppercase"
        >
          Batal
        </Button>
      </div>
    </form>
  );
}
