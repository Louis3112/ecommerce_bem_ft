import { motion } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import { cartKeys, useRemoveItem, useUpdateItem } from "../../lib/api/hooks";
import { ApiError } from "../../lib/api/client";
import { useToasts } from "../ui/Toasts";
import { imageUrl } from "../../lib/api/images";
import { formatDateTime, formatIDR } from "../../lib/format";
import { Badge } from "../ui/badge";
import { EASE, cartStockMessage } from "./shared";

const MAX_PREORDER_QTY = 99;

function asLabel(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function isCartGoneError(err: unknown): boolean {
  return (
    err instanceof ApiError &&
    err.status === 404 &&
    (err.message ?? "").includes("is not in the cart")
  );
}

export function CartLine({
  item,
}: {
  item: {
    variantId: string;
    sku: string;
    productName: string;
    productSlug: string;
    size?: unknown;
    color?: unknown;
    model?: unknown;
    imageUrl?: unknown;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    stock: number;
    available: boolean;
    saleType?: "ready_stock" | "preorder";
    preorderEndsAt?: string | null;
    preorderNote?: string | null;
  };
}) {
  const isPreorder = item.saleType === "preorder";
  const maxQty = isPreorder ? MAX_PREORDER_QTY : item.stock;
  const update = useUpdateItem(item.variantId);
  const remove = useRemoveItem();
  const queryClient = useQueryClient();
  const { push } = useToasts();
  const src = imageUrl(asLabel(item.imageUrl) ?? undefined);
  const variantLabel = [
    asLabel(item.size),
    asLabel(item.color),
    asLabel(item.model),
  ]
    .filter(Boolean)
    .join(" / ");
  const refreshCart = () => {
    queryClient.invalidateQueries({ queryKey: cartKeys.all });
  };
  const handleUpdateError = (err: unknown) => {
    if (isCartGoneError(err)) {
      refreshCart();
      push({
        kind: "success",
        message: "Barang ini sudah tidak ada di keranjang",
      });
      return;
    }
    push({ kind: "error", message: cartStockMessage(err) });
  };
  const handleRemoveError = (err: unknown) => {
    if (isCartGoneError(err)) {
      refreshCart();
      push({
        kind: "success",
        message: "Barang ini sudah tidak ada di keranjang",
      });
      return;
    }
    push({ kind: "error", message: cartStockMessage(err) });
  };

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -32 }}
      transition={{ duration: 0.4, ease: EASE }}
      className="flex gap-5 border border-border bg-card p-4 sm:p-5"
    >
      <div className="h-24 w-20 shrink-0 overflow-hidden bg-muted sm:h-28 sm:w-24">
        {src ? (
          <img
            src={src}
            alt={item.productName}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center font-display text-lg text-muted-foreground">
            FT
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-display text-lg tracking-wide uppercase">
                {item.productName}
              </p>
              {isPreorder && (
                <Badge className="rounded-none bg-volt text-[10px] font-bold tracking-[0.15em] text-volt-foreground uppercase">
                  Pre-Order
                </Badge>
              )}
            </div>
            <p className="mt-0.5 text-xs font-bold tracking-[0.15em] text-muted-foreground uppercase">
              {variantLabel || item.sku}
            </p>
            {isPreorder && asLabel(item.preorderEndsAt) && (
              <p className="mt-1 text-xs text-muted-foreground">
                Batas PO: {formatDateTime(asLabel(item.preorderEndsAt)!)}
              </p>
            )}
            {isPreorder && asLabel(item.preorderNote) && (
              <p className="mt-0.5 text-xs text-muted-foreground">
                {asLabel(item.preorderNote)}
              </p>
            )}
            {!item.available && (
              <p className="mt-1 text-xs font-bold text-danger">
                {isPreorder
                  ? "Periode pre-order sedang ditutup, hapus item ini dulu untuk checkout"
                  : `Stok tinggal ${item.stock}, kurangi jumlahnya dulu ya`}
              </p>
            )}
          </div>
          <p className="font-bold whitespace-nowrap">
            {formatIDR(item.lineTotal)}
          </p>
        </div>
        <div className="mt-auto flex items-center justify-between pt-3">
          <div className="flex items-center border border-border">
            <button
              type="button"
              aria-label="Kurangi"
              disabled={item.quantity <= 1 || update.isPending}
              onClick={() =>
                update.mutate(
                  { quantity: item.quantity - 1 },
                  { onError: handleUpdateError },
                )
              }
              className="px-3 py-1.5 text-sm font-bold transition-colors hover:bg-muted disabled:opacity-40"
            >
              −
            </button>
            <span className="min-w-10 border-x border-border px-3 py-1.5 text-center text-sm font-bold">
              {item.quantity}
            </span>
            <button
              type="button"
              aria-label="Tambah"
              disabled={
                !item.available || item.quantity >= maxQty || update.isPending
              }
              onClick={() =>
                update.mutate(
                  { quantity: item.quantity + 1 },
                  { onError: handleUpdateError },
                )
              }
              className="px-3 py-1.5 text-sm font-bold transition-colors hover:bg-muted disabled:opacity-40"
            >
              +
            </button>
          </div>
          <button
            type="button"
            onClick={() =>
              remove.mutate(item.variantId, { onError: handleRemoveError })
            }
            disabled={remove.isPending}
            className="text-xs font-bold tracking-widest text-muted-foreground uppercase underline-offset-4 transition-colors hover:text-danger hover:underline"
          >
            Hapus
          </button>
        </div>
      </div>
    </motion.li>
  );
}
