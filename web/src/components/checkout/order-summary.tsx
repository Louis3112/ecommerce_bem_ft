import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Button } from "../ui/button";
import { formatIDR } from "../../lib/format";

export interface OrderSummaryItem {
  variantId: string;
  productName: string;
  quantity: number;
  lineTotal: number;
  saleType?: "ready_stock" | "preorder";
}

export function OrderSummary({
  items,
  subtotal,
  shippingMethod,
  shippingFee,
  total,
  isPending,
  submitDisabled,
  ease,
}: {
  items: OrderSummaryItem[];
  subtotal: number;
  shippingMethod: string;
  shippingFee: number;
  total: number;
  isPending: boolean;
  submitDisabled: boolean;
  ease: [number, number, number, number];
}) {
  return (
    <motion.aside
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.2, ease }}
      className="h-fit border border-border bg-card p-6 lg:sticky lg:top-24"
    >
      <p className="text-xs font-bold tracking-[0.2em] text-muted-foreground uppercase">
        Pesanan
      </p>
      <ul className="mt-4 flex flex-col gap-3 text-sm">
        {items.map((item) => (
          <li key={item.variantId} className="flex justify-between gap-4">
            <span className="text-muted-foreground">
              {item.productName} × {item.quantity}
              {item.saleType === "preorder" && (
                <span className="ml-1.5 inline-block bg-volt px-1.5 py-0.5 text-[10px] font-bold tracking-[0.15em] text-volt-foreground uppercase">
                  PO
                </span>
              )}
            </span>
            <span className="font-bold whitespace-nowrap">
              {formatIDR(item.lineTotal)}
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Subtotal</span>
          <span className="font-bold">{formatIDR(subtotal)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Ongkir</span>
          <span className="font-bold">
            {shippingMethod === "pickup" ? "Gratis" : formatIDR(shippingFee)}
          </span>
        </div>
        <div className="flex items-baseline justify-between border-t border-border pt-3">
          <span>Total</span>
          <span className="font-display text-2xl text-volt">
            {formatIDR(total)}
          </span>
        </div>
      </div>
      <Button
        type="submit"
        className="mt-6 w-full"
        size="lg"
        disabled={submitDisabled}
      >
        {isPending ? (
          "Memproses…"
        ) : (
          <>
            Buat pesanan
            <ArrowRight className="size-4" strokeWidth={2.5} />
          </>
        )}
      </Button>
    </motion.aside>
  );
}
