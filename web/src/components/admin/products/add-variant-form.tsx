import { useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { useCreateVariant } from "../../../lib/api/hooks";
import { useToasts } from "../../ui/Toasts";
import { useRupiahInput } from "../../../lib/rupiah-input";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import {
  LABEL,
  parseRupiah,
  parseStock,
  refreshProducts,
  variantSaveError,
} from "./shared";

export function AddVariantForm({ productId }: { productId: string }) {
  const queryClient = useQueryClient();
  const { push } = useToasts();
  const createMut = useCreateVariant(productId);

  const [open, setOpen] = useState(false);
  const [sku, setSku] = useState("");
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [model, setModel] = useState("");
  const price = useRupiahInput("");
  const [stockText, setStockText] = useState("");
  const [positionText, setPositionText] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const stock = parseStock(stockText);
    if (stock === null) {
      setFormError("Stok harus angka 0 atau lebih.");
      return;
    }
    const priceValue = price.raw === "" ? null : parseRupiah(price.raw);
    if (price.raw !== "" && priceValue === null) {
      setFormError("Harga harus angka rupiah lebih dari 0, atau kosongkan.");
      return;
    }
    const positionValue =
      positionText.trim() === "" ? null : parseStock(positionText);
    if (positionText.trim() !== "" && positionValue === null) {
      setFormError("Urutan harus angka 0 atau lebih, atau kosongkan.");
      return;
    }
    setFormError(null);
    createMut.mutate(
      {
        stock,
        ...(sku.trim() ? { sku: sku.trim() } : {}),
        ...(size.trim() ? { size: size.trim() } : {}),
        ...(color.trim() ? { color: color.trim() } : {}),
        ...(model.trim() ? { model: model.trim() } : {}),
        ...(priceValue !== null ? { price: priceValue } : {}),
        ...(positionValue !== null ? { position: positionValue } : {}),
      },
      {
        onSuccess: () => {
          refreshProducts(queryClient);
          push({ kind: "success", message: "Varian baru ditambahkan." });
          setSku("");
          setSize("");
          setColor("");
          setModel("");
          price.reset("");
          setStockText("");
          setPositionText("");
          setOpen(false);
        },
        onError: (err) =>
          push({ kind: "error", message: variantSaveError(err) }),
      },
    );
  };

  if (!open) {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className="mt-3 rounded-none text-xs font-bold tracking-widest uppercase"
      >
        + Tambah varian
      </Button>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="mt-3 border border-dashed border-border p-4"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] font-bold tracking-[0.2em] text-muted-foreground uppercase">
          Tambah varian
        </p>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-[11px] font-bold tracking-widest text-muted-foreground uppercase transition-colors hover:text-foreground"
        >
          Tutup
        </button>
      </div>
      <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label className={LABEL} htmlFor="var-sku">
            SKU
          </label>
          <Input
            id="var-sku"
            className="min-w-0 rounded-none"
            value={sku}
            onChange={(event) => setSku(event.target.value)}
            placeholder="Kosongkan = otomatis"
          />
        </div>
        <div>
          <label className={LABEL} htmlFor="var-size">
            Ukuran
          </label>
          <Input
            id="var-size"
            className="min-w-0 rounded-none"
            value={size}
            onChange={(event) => setSize(event.target.value)}
            placeholder="L"
          />
        </div>
        <div>
          <label className={LABEL} htmlFor="var-color">
            Warna
          </label>
          <Input
            id="var-color"
            className="min-w-0 rounded-none"
            value={color}
            onChange={(event) => setColor(event.target.value)}
            placeholder="Hitam"
          />
        </div>
        <div>
          <label className={LABEL} htmlFor="var-model">
            Model
          </label>
          <Input
            id="var-model"
            className="min-w-0 rounded-none"
            value={model}
            onChange={(event) => setModel(event.target.value)}
            placeholder="Oversized"
          />
        </div>
        <div>
          <label className={LABEL} htmlFor="var-price">
            Harga (Rp)
          </label>
          <Input
            id="var-price"
            className="min-w-0 rounded-none"
            inputMode="numeric"
            value={price.display}
            onChange={(event) => price.onChange(event.target.value)}
            placeholder="Ikut harga dasar"
          />
        </div>
        <div>
          <label className={LABEL} htmlFor="var-stock">
            Stok
          </label>
          <Input
            id="var-stock"
            className="min-w-0 rounded-none"
            inputMode="numeric"
            value={stockText}
            onChange={(event) => setStockText(event.target.value)}
            placeholder="0"
          />
        </div>
        <div>
          <label className={LABEL} htmlFor="var-position">
            Urutan
          </label>
          <Input
            id="var-position"
            className="min-w-0 rounded-none"
            inputMode="numeric"
            value={positionText}
            onChange={(event) => setPositionText(event.target.value)}
            placeholder="0 (kecil = duluan)"
          />
        </div>
      </div>
      {formError && <p className="mt-2 text-sm text-danger">{formError}</p>}
      <Button
        type="submit"
        size="sm"
        disabled={createMut.isPending}
        className="mt-4 rounded-none bg-volt font-bold tracking-widest text-volt-foreground uppercase hover:bg-volt/90"
      >
        {createMut.isPending ? "Menambahkan…" : "Tambah varian"}
      </Button>
    </form>
  );
}
