import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { motion, type MotionValue } from "framer-motion";
import { imageUrl } from "../../lib/api/images";
import { formatIDR } from "../../lib/format";
import type { ProductSummary } from "./products";

function str(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

export function ProductPanel({
  product,
  index,
  total,
  parallax,
}: {
  product: ProductSummary;
  index: number;
  total: number;
  parallax?: MotionValue<string>;
}) {
  const src = imageUrl(str(product.primaryImageUrl));
  const category = str(product.categoryName);

  return (
    <Link
      to="/products/$slug"
      params={{ slug: product.slug }}
      className="group relative flex h-full w-[86vw] shrink-0 snap-center flex-col overflow-hidden border-r border-border bg-background sm:w-[70vw] md:w-[52vw] lg:w-[44vw]"
    >
      <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-muted">
        {src ? (
          <motion.img
            src={src}
            alt={product.name}
            style={parallax ? { x: parallax } : undefined}
            className="h-full w-full scale-115 object-cover transition-transform duration-700 ease-out group-hover:scale-[1.2]"
            loading="lazy"
          />
        ) : (
          <p
            aria-hidden
            className="font-display text-8xl text-border transition-colors duration-500 select-none group-hover:text-volt/40"
          >
            FT
          </p>
        )}
        {product.saleType === "preorder" ? (
          product.preorderOpen ? (
            <span className="absolute top-4 left-4 bg-volt px-3 py-1 text-[10px] font-bold tracking-[0.2em] text-volt-foreground uppercase">
              Pre-Order
            </span>
          ) : (
            <span className="absolute top-4 left-4 bg-destructive px-3 py-1 text-[10px] font-bold tracking-[0.2em] text-destructive-foreground uppercase">
              PO Ditutup
            </span>
          )
        ) : (
          !product.inStock && (
            <span className="absolute top-4 left-4 bg-destructive px-3 py-1 text-[10px] font-bold tracking-[0.2em] text-destructive-foreground uppercase">
              Habis
            </span>
          )
        )}
        <span className="absolute right-4 bottom-4 inline-flex translate-y-full items-center gap-1.5 bg-volt px-4 py-2 text-xs font-bold tracking-widest text-volt-foreground uppercase transition-transform duration-300 group-hover:translate-y-0">
          Lihat
          <ArrowRight className="size-3.5" strokeWidth={2.5} />
        </span>
      </div>

      <div className="flex items-end justify-between gap-4 border-t border-border px-5 py-5 sm:px-8">
        <div>
          <p className="text-[10px] font-bold tracking-[0.3em] text-muted-foreground uppercase">
            {String(index + 1).padStart(2, "0")} /{" "}
            {String(total).padStart(2, "0")}
            {category ? ` — ${category}` : ""}
          </p>
          <p className="mt-2 font-display text-2xl tracking-wide uppercase sm:text-4xl">
            {product.name}
          </p>
        </div>
        <p className="font-display text-xl text-volt sm:text-2xl">
          {formatIDR(product.priceFrom)}
        </p>
      </div>
    </Link>
  );
}
