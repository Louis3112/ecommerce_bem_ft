import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import { useCart, useClearCart } from "../lib/api/hooks";
import { useToasts } from "../components/ui/Toasts";
import { useSession } from "../lib/session/store";
import { QueryState } from "../components/ui/QueryState";
import { PageContainer } from "../components/ui/PageContainer";
import { Button } from "../components/ui/button";
import { formatIDR } from "../lib/format";
import { EASE, cartStockMessage } from "../components/cart/shared";
import { CartLine } from "../components/cart/cart-line";

export const Route = createFileRoute("/cart")({
  component: CartPage,
});

function CartPage() {
  const { refreshToken } = useSession();
  const isAuthed = !!refreshToken;
  const { data, isLoading, isError, error, refetch } = useCart(isAuthed);
  const clearCart = useClearCart();
  const { push } = useToasts();

  const items =
    data && "items" in data && Array.isArray(data.items) ? data.items : [];

  return (
    <PageContainer>
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: EASE }}
      >
        <p className="text-xs font-bold tracking-[0.3em] text-volt uppercase">
          Keranjang
        </p>
        <h1 className="mt-2 font-display text-4xl tracking-wide uppercase md:text-6xl">
          Barang Kamu
        </h1>
      </motion.div>

      <QueryState
        isLoading={isLoading}
        isError={isError}
        error={error}
        isEmpty={items.length === 0}
        onRetry={() => void refetch()}
        emptyMessage="Keranjang masih kosong"
        skeleton="lines"
      >
        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_320px]">
          <ul className="flex flex-col gap-4">
            {items.map((item) => (
              <CartLine key={item.variantId} item={item} />
            ))}
          </ul>

          <motion.aside
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15, ease: EASE }}
            className="h-fit border border-border bg-card p-6 lg:sticky lg:top-24"
          >
            <p className="text-xs font-bold tracking-[0.2em] text-muted-foreground uppercase">
              Ringkasan
            </p>
            <div className="mt-4 flex items-baseline justify-between">
              <p className="text-sm">Subtotal</p>
              <p className="font-display text-2xl text-volt">
                {formatIDR(
                  typeof data?.subtotal === "number" ? data.subtotal : 0,
                )}
              </p>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Pesanan diambil langsung di counter, dan stok baru berkurang
              setelah pembayaran dikonfirmasi
            </p>
            {data?.hasMixedSaleTypes && (
              <p className="mt-3 border border-destructive bg-destructive px-3 py-2 text-xs font-bold text-destructive-foreground">
                Barang Ready Stock dan Pre-Order belum bisa digabung dalam satu
                pesanan, pisahkan dulu sebelum checkout ya
              </p>
            )}
            {data?.hasUnavailableItems && (
              <p className="mt-3 border border-destructive bg-destructive px-3 py-2 text-xs font-bold text-destructive-foreground">
                Ada barang yang stoknya kurang atau lagi tidak tersedia,
                sesuaikan dulu sebelum checkout ya
              </p>
            )}
            {!isAuthed && (
              <p className="mt-3 border border-volt/50 bg-volt/10 px-3 py-2 text-xs text-muted-foreground">
                Keranjang tersimpan di perangkat ini, nanti begitu kamu masuk
                untuk checkout barangmu otomatis pindah ke akun
              </p>
            )}
            {isAuthed ? (
              <Link to="/checkout">
                <Button
                  className="mt-6 w-full"
                  size="lg"
                  disabled={
                    data?.hasUnavailableItems === true ||
                    data?.hasMixedSaleTypes === true
                  }
                >
                  Lanjut checkout
                  <ArrowRight className="size-4" strokeWidth={2.5} />
                </Button>
              </Link>
            ) : (
              <Link to="/login" search={{ returnTo: "/checkout" }}>
                <Button
                  className="mt-6 w-full"
                  size="lg"
                  disabled={
                    data?.hasUnavailableItems === true ||
                    data?.hasMixedSaleTypes === true
                  }
                >
                  Masuk untuk checkout
                  <ArrowRight className="size-4" strokeWidth={2.5} />
                </Button>
              </Link>
            )}
            <button
              type="button"
              onClick={() =>
                clearCart.mutate(undefined, {
                  onError: (err) =>
                    push({ kind: "error", message: cartStockMessage(err) }),
                })
              }
              disabled={clearCart.isPending}
              className="mt-3 w-full text-center text-xs font-bold tracking-widest text-muted-foreground uppercase transition-colors hover:text-danger"
            >
              Kosongkan keranjang
            </button>
          </motion.aside>
        </div>
      </QueryState>

      {!isLoading && items.length === 0 && (
        <div className="mt-6">
          <Link
            to="/katalog"
            search={{}}
            className="inline-block bg-volt px-6 py-3 text-sm font-bold tracking-widest text-volt-foreground uppercase transition-transform hover:-translate-y-0.5"
          >
            Mulai belanja
          </Link>
        </div>
      )}
    </PageContainer>
  );
}
