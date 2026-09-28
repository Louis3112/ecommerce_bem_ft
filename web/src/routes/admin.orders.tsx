import { createFileRoute } from "@tanstack/react-router";
import { Fragment, useState } from "react";
import { Download } from "lucide-react";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { QueryState } from "../components/ui/QueryState";
import { useToasts } from "../components/ui/Toasts";
import { useAdminOrders, useExportOrders } from "../lib/api/hooks";
import { useIsAdmin } from "../lib/auth/guard";
import { friendlyError } from "../lib/errors";
import { formatDateTime, formatIDR } from "../lib/format";
import { cn } from "../lib/utils";
import { OrderDetail } from "../components/admin/orders/order-detail";
import { PickupVerify } from "../components/admin/orders/pickup-verify";
import {
  STATUSES,
  STATUS_LABELS,
  statusBadgeClass,
  type OrderStatus,
  type OrderSummary,
} from "../components/admin/orders/shared";

function exportOrdersMessage(err: unknown): string {
  if (err instanceof Error) {
    const lowered = err.message.toLowerCase();
    if (
      lowered.includes("validation") ||
      lowered.includes("month") ||
      lowered.includes("status")
    ) {
      return "Filter tidak valid. Periksa status dan bulan lalu coba lagi.";
    }
  }
  return friendlyError(err, {
    422: "Filter tidak valid. Periksa status dan bulan lalu coba lagi.",
  });
}

export const Route = createFileRoute("/admin/orders")({
  component: AdminOrders,
});

function AdminOrders() {
  const isAdmin = useIsAdmin();
  const { push } = useToasts();
  const [status, setStatus] = useState<OrderStatus>("pending_payment");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const list = useAdminOrders(isAdmin, { status });
  const exportOrders = useExportOrders();

  const orders: OrderSummary[] = Array.isArray(list.data) ? list.data : [];
  const activeLabel =
    STATUSES.find((entry) => entry.value === status)?.label ?? status;

  const selectStatus = (next: OrderStatus) => {
    setStatus(next);
    setSelectedId(null);
  };

  const onExport = () => {
    exportOrders.mutate(status, {
      onSuccess: () =>
        push({ kind: "success", message: "Data pesanan diunduh (CSV)." }),
      onError: (err) =>
        push({ kind: "error", message: exportOrdersMessage(err) }),
    });
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl tracking-wide uppercase">
            Pesanan
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Antrean konfirmasi transfer, pemrosesan pesanan, dan verifikasi
            pengambilan.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <p className="text-xs text-muted-foreground">
            {orders.length} pesanan · {activeLabel.toLowerCase()}
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onExport}
            disabled={exportOrders.isPending}
            className="rounded-none"
          >
            <Download className="size-4" strokeWidth={2.5} />
            {exportOrders.isPending ? "Mengunduh…" : "Unduh CSV"}
          </Button>
        </div>
      </div>

      <div
        className="mt-6 flex flex-wrap gap-2"
        role="tablist"
        aria-label="Saring status pesanan"
      >
        {STATUSES.map((entry) => {
          const active = entry.value === status;
          return (
            <button
              key={entry.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => selectStatus(entry.value)}
              className={cn(
                "border px-4 py-2 text-[11px] font-bold tracking-[0.15em] uppercase transition-colors",
                active
                  ? "border-volt bg-volt text-volt-foreground"
                  : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              {entry.label}
            </button>
          );
        })}
      </div>

      <QueryState
        isLoading={list.isLoading}
        isError={list.isError}
        error={list.error}
        isEmpty={orders.length === 0}
        onRetry={() => void list.refetch()}
        emptyMessage="Belum ada pesanan."
        skeleton="table"
      >
        <div className="mt-6 overflow-x-auto border border-border bg-card">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="text-[11px] font-bold tracking-[0.15em] text-muted-foreground uppercase">
                <th scope="col" className="px-4 py-3">
                  Nomor
                </th>
                <th scope="col" className="px-4 py-3">
                  Item
                </th>
                <th scope="col" className="px-4 py-3">
                  Total
                </th>
                <th scope="col" className="px-4 py-3">
                  Status
                </th>
                <th scope="col" className="px-4 py-3">
                  Tanggal
                </th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => {
                const selected = selectedId === order.id;
                return (
                  <Fragment key={order.id}>
                    <tr
                      onClick={() => setSelectedId(selected ? null : order.id)}
                      className={cn(
                        "cursor-pointer border-t border-border transition-colors hover:bg-muted/30",
                        selected && "bg-volt/10 hover:bg-volt/10",
                      )}
                    >
                      <td className="px-4 py-3 font-display tracking-wide">
                        {order.orderNumber}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                        {order.itemCount} item
                      </td>
                      <td className="px-4 py-3 font-bold whitespace-nowrap">
                        {formatIDR(order.total)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant="outline"
                          className={cn(
                            "rounded-none border text-[10px] font-bold tracking-[0.15em] uppercase",
                            statusBadgeClass(order.status),
                          )}
                        >
                          {STATUS_LABELS[order.status] ?? order.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                        {formatDateTime(order.createdAt)}
                      </td>
                    </tr>
                    {selected && (
                      <tr className="border-t border-border bg-muted/20">
                        <td colSpan={5} className="px-4 py-5 sm:px-6">
                          <OrderDetail order={order} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </QueryState>

      <PickupVerify />
    </div>
  );
}
