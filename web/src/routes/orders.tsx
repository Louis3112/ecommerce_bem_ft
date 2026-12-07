import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { requireAuth } from "../lib/auth/guard";
import { useOrders, type OrderStatusFilter } from "../lib/api/hooks";
import { QueryState } from "../components/ui/QueryState";
import { PageContainer } from "../components/ui/PageContainer";
import { formatIDR, formatDateTime } from "../lib/format";
import { cn } from "../lib/utils";
import { OrderDetail } from "../components/orders/order-detail";

export const Route = createFileRoute("/orders")({
  beforeLoad: () => requireAuth("/orders"),
  validateSearch: (search: Record<string, unknown>): { open?: string } => ({
    open: typeof search.open === "string" ? search.open : undefined,
  }),
  component: OrdersPage,
});

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const STATUS_LABELS: Record<string, string> = {
  pending_payment: "Menunggu pembayaran",
  paid: "Sudah dibayar",
  processing: "Diproses",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

const STATUS_STYLES: Record<string, string> = {
  pending_payment: "border-volt text-volt",
  paid: "border-volt bg-volt text-volt-foreground",
  processing: "border-volt bg-volt text-volt-foreground",
  completed: "border-border text-muted-foreground",
  cancelled: "border-destructive bg-destructive text-destructive-foreground",
};

const FILTER_TABS: { value: OrderStatusFilter | "all"; label: string }[] = [
  { value: "all", label: "Semua" },
  { value: "pending_payment", label: "Menunggu pembayaran" },
  { value: "paid", label: "Sudah dibayar" },
  { value: "processing", label: "Diproses" },
  { value: "completed", label: "Selesai" },
  { value: "cancelled", label: "Dibatalkan" },
];

function OrdersPage() {
  const [status, setStatus] = useState<OrderStatusFilter | "all">("all");
  const { data, isLoading, isError, error, refetch } = useOrders(
    status === "all" ? undefined : status,
  );
  const { open: openSearch } = Route.useSearch();
  const [openId, setOpenId] = useState<string | null>(openSearch ?? null);

  useEffect(() => {
    if (openSearch) {
      setOpenId(openSearch);
      window.setTimeout(() => {
        document
          .getElementById(`order-${openSearch}`)
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 350);
    }
  }, [openSearch]);

  const orders = Array.isArray(data) ? data : [];

  return (
    <PageContainer>
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: EASE }}
      >
        <p className="text-xs font-bold tracking-[0.3em] text-volt uppercase">
          Riwayat
        </p>
        <h1 className="mt-2 font-display text-4xl tracking-wide uppercase md:text-6xl">
          Pesanan Kamu
        </h1>
      </motion.div>

      <div className="mt-8 flex flex-wrap gap-2">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setStatus(tab.value)}
            className={cn(
              "border px-4 py-2 text-xs font-bold tracking-[0.15em] uppercase transition-colors",
              status === tab.value
                ? "border-volt bg-volt text-volt-foreground"
                : "border-border text-muted-foreground hover:border-muted-foreground hover:text-foreground",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <QueryState
        isLoading={isLoading}
        isError={isError}
        error={error}
        isEmpty={orders.length === 0}
        onRetry={() => void refetch()}
        emptyMessage="Belum ada pesanan"
      >
        <ul className="mt-10 flex flex-col gap-4">
          {orders.map((order, index) => (
            <motion.li
              key={order.id}
              id={`order-${order.id}`}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.06, ease: EASE }}
              className="border border-border bg-card p-5"
            >
              <button
                type="button"
                onClick={() => setOpenId(openId === order.id ? null : order.id)}
                className="flex w-full flex-wrap items-center justify-between gap-3 text-left"
              >
                <div>
                  <p className="font-display text-lg tracking-wide">
                    {order.orderNumber}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {formatDateTime(order.createdAt)} · {order.itemCount} item
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span
                    className={cn(
                      "border px-3 py-1 text-[10px] font-bold tracking-[0.15em] uppercase",
                      STATUS_STYLES[order.status] ?? "border-border",
                    )}
                  >
                    {STATUS_LABELS[order.status] ?? order.status}
                  </span>
                  <span className="font-bold whitespace-nowrap">
                    {formatIDR(order.total)}
                  </span>
                  <span
                    aria-hidden
                    className={cn(
                      "text-muted-foreground transition-transform",
                      openId === order.id && "rotate-180",
                    )}
                  >
                    ▼
                  </span>
                </div>
              </button>
              {openId === order.id && <OrderDetail id={order.id} />}
            </motion.li>
          ))}
        </ul>
      </QueryState>
    </PageContainer>
  );
}
