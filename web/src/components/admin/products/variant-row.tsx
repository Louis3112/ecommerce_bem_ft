import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useDeleteVariant, useUpdateVariant } from "../../../lib/api/hooks";
import { useToasts } from "../../ui/Toasts";
import { useRupiahInput } from "../../../lib/rupiah-input";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { Badge } from "../../ui/badge";
import {
  parseStock,
  refreshProducts,
  text,
  variantRowError,
  type Variant,
} from "./shared";

export function VariantRow({
  productId,
  variant,
}: {
  productId: string;
  variant: Variant;
}) {
  const queryClient = useQueryClient();
  const { push } = useToasts();
  const updateMut = useUpdateVariant(productId, variant.id);
  const deleteMut = useDeleteVariant(productId, variant.id);

  const price = useRupiahInput(String(variant.price));
  const [stockText, setStockText] = useState(String(variant.stock));
  const [positionText, setPositionText] = useState(String(variant.position));
  const dirty =
    price.raw !== String(variant.price) ||
    stockText !== String(variant.stock) ||
    positionText !== String(variant.position);

  const save = () => {
    const trimmed = price.raw;
    const priceValue =
      trimmed === ""
        ? null
        : (() => {
            const n = Number(trimmed);
            return Number.isInteger(n) && n >= 0 ? n : undefined;
          })();
    const stock = parseStock(stockText);
    const position = parseStock(positionText);
    if (priceValue === undefined) {
      push({
        kind: "error",
        message: "Harga varian harus angka 0 atau lebih.",
      });
      return;
    }
    if (stock === null) {
      push({ kind: "error", message: "Stok harus angka 0 atau lebih." });
      return;
    }
    if (position === null) {
      push({ kind: "error", message: "Urutan harus angka 0 atau lebih." });
      return;
    }
    updateMut.mutate(
      {
        price: priceValue,
        stock,
        position,
      },
      {
        onSuccess: () => {
          refreshProducts(queryClient);
          push({
            kind: "success",
            message: `Varian ${variant.sku} diperbarui.`,
          });
        },
        onError: (err) =>
          push({ kind: "error", message: variantRowError(err) }),
      },
    );
  };

  const remove = () => {
    if (!window.confirm(`Hapus varian ${variant.sku} dari produk ini?`)) return;
    deleteMut.mutate(undefined, {
      onSuccess: () => {
        refreshProducts(queryClient);
        push({ kind: "success", message: `Varian ${variant.sku} dihapus.` });
      },
      onError: (err) => push({ kind: "error", message: variantRowError(err) }),
    });
  };

  return (
    <li className="border border-border bg-background px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-xs font-bold tracking-wider">
          {variant.sku}
        </p>
        <p className="text-xs text-muted-foreground">
          {[
            text(variant.size) ?? "—",
            text(variant.color) ?? "—",
            text(variant.model),
          ]
            .filter((part) => part !== null)
            .join(" · ")}
        </p>
        {variant.available ? (
          <Badge className="rounded-none text-[10px] font-bold tracking-[0.15em] uppercase">
            Tersedia
          </Badge>
        ) : (
          <Badge
            variant="destructive"
            className="rounded-none text-[10px] font-bold tracking-[0.15em] uppercase"
          >
            Kosong
          </Badge>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <div className="w-32">
          <label
            className="mb-1 block text-[10px] font-bold tracking-[0.2em] text-muted-foreground uppercase"
            htmlFor={`harga-${variant.id}`}
          >
            Harga (Rp)
          </label>
          <Input
            id={`harga-${variant.id}`}
            aria-label={`Harga ${variant.sku}`}
            className="h-9 min-w-0 rounded-none"
            inputMode="numeric"
            value={price.display}
            onChange={(event) => price.onChange(event.target.value)}
            placeholder="Ikut harga dasar"
          />
        </div>
        <div className="w-24">
          <label
            className="mb-1 block text-[10px] font-bold tracking-[0.2em] text-muted-foreground uppercase"
            htmlFor={`stok-${variant.id}`}
          >
            Stok
          </label>
          <Input
            id={`stok-${variant.id}`}
            aria-label={`Stok ${variant.sku}`}
            className="h-9 min-w-0 rounded-none"
            inputMode="numeric"
            value={stockText}
            onChange={(event) => setStockText(event.target.value)}
          />
        </div>
        <div className="w-24">
          <label
            className="mb-1 block text-[10px] font-bold tracking-[0.2em] text-muted-foreground uppercase"
            htmlFor={`urutan-${variant.id}`}
          >
            Urutan
          </label>
          <Input
            id={`urutan-${variant.id}`}
            aria-label={`Urutan ${variant.sku}`}
            className="h-9 min-w-0 rounded-none"
            inputMode="numeric"
            value={positionText}
            onChange={(event) => setPositionText(event.target.value)}
          />
        </div>
        <div className="ml-auto flex gap-2">
          <Button
            size="sm"
            disabled={!dirty || updateMut.isPending}
            onClick={save}
            className="rounded-none bg-volt text-xs font-bold tracking-widest text-volt-foreground uppercase hover:bg-volt/90"
          >
            {updateMut.isPending ? "…" : "Simpan"}
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={deleteMut.isPending}
            onClick={remove}
            className="rounded-none text-xs font-bold tracking-widest text-danger uppercase"
          >
            Hapus
          </Button>
        </div>
      </div>
    </li>
  );
}
