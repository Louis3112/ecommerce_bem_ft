import { imageUrl } from "../../../lib/api/images";
import { formatIDR } from "../../../lib/format";
import { Badge } from "../../ui/badge";
import { text, type ProductSummary } from "./shared";

export function ProductRow({
  product,
  index,
  total,
  reordering,
  onSelect,
  onMove,
}: {
  product: ProductSummary;
  index: number;
  total: number;
  reordering?: boolean;
  onSelect: () => void;
  onMove: (delta: -1 | 1) => void;
}) {
  const category = text(product.categoryName);
  const thumb = imageUrl(text(product.primaryImageUrl));

  return (
    <li className="flex items-center gap-3 border border-border bg-card p-3 transition-colors hover:border-muted-foreground">
      <button
        type="button"
        onClick={onSelect}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        {thumb ? (
          <img
            src={thumb}
            alt=""
            loading="lazy"
            className="h-12 w-12 shrink-0 border border-border object-cover"
          />
        ) : (
          <span className="flex h-12 w-12 shrink-0 items-center justify-center border border-border bg-muted text-[10px] text-muted-foreground">
            Foto
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold">
            {product.name}
          </span>
          <span className="mt-0.5 block text-xs text-muted-foreground">
            {category ?? "Tanpa kategori"} · Urutan {index + 1}/{total}
          </span>
        </span>
      </button>
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={() => onMove(-1)}
          disabled={index === 0 || reordering}
          aria-label={`Naikkan urutan ${product.name}`}
          className="border border-border px-2.5 py-1.5 text-xs leading-none font-bold text-muted-foreground transition-colors hover:border-volt hover:text-volt disabled:cursor-not-allowed disabled:opacity-40"
        >
          ↑
        </button>
        <button
          type="button"
          onClick={() => onMove(1)}
          disabled={index === total - 1 || reordering}
          aria-label={`Turunkan urutan ${product.name}`}
          className="border border-border px-2.5 py-1.5 text-xs leading-none font-bold text-muted-foreground transition-colors hover:border-volt hover:text-volt disabled:cursor-not-allowed disabled:opacity-40"
        >
          ↓
        </button>
      </div>
      <button
        type="button"
        onClick={onSelect}
        className="flex shrink-0 flex-col items-end gap-1 text-right"
      >
        <span className="text-sm font-bold whitespace-nowrap">
          {formatIDR(product.priceFrom)}
        </span>
        {product.saleType === "preorder" ? (
          product.preorderOpen ? (
            <Badge className="rounded-none bg-volt text-[10px] font-bold tracking-[0.15em] text-volt-foreground uppercase">
              Pre-Order
            </Badge>
          ) : (
            <Badge
              variant="destructive"
              className="rounded-none text-[10px] font-bold tracking-[0.15em] uppercase"
            >
              PO Ditutup
            </Badge>
          )
        ) : product.inStock ? (
          <Badge className="rounded-none text-[10px] font-bold tracking-[0.15em] uppercase">
            Stok ada
          </Badge>
        ) : (
          <Badge
            variant="destructive"
            className="rounded-none text-[10px] font-bold tracking-[0.15em] uppercase"
          >
            Habis
          </Badge>
        )}
      </button>
    </li>
  );
}
