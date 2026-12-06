import { createFileRoute } from "@tanstack/react-router";
import { Fragment, useState } from "react";
import { CheckCheck, ChevronDown, FileSpreadsheet } from "lucide-react";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Dialog } from "../components/ui/Dialog";
import { QueryState } from "../components/ui/QueryState";
import { useToasts } from "../components/ui/Toasts";
import { useAdminOrders, useProcessAllPaidOrders } from "../lib/api/hooks";
import { useIsAdmin } from "../lib/auth/guard";
import { friendlyError } from "../lib/errors";
import { formatDateTime, formatIDR } from "../lib/format";
import { cn } from "../lib/utils";
import { OrderDetail } from "../components/admin/orders/order-detail";
import { PickupVerify } from "../components/admin/orders/pickup-verify";
import { OrderReportDialog } from "../components/admin/orders/report-dialog";
import {
  STATUSES,
  STATUS_LABELS,
  statusBadgeClass,
  type OrderStatus,
  type OrderSummary,
} from "../components/admin/orders/shared";

export const Route = createFileRoute("/admin/orders")({
  component: AdminOrders,
});

function AdminOrders() {
  const isAdmin = useIsAdmin();
  const { push } = useToasts();
  const [status, setStatus] = useState<OrderStatus>("pending_payment");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [confirmProcessOpen, setConfirmProcessOpen] = useState(false);
  const list = useAdminOrders(isAdmin, { status });
  const processAllPaid = useProcessAllPaidOrders();

  const orders: OrderSummary[] = Array.isArray(list.data) ? list.data : [];
  const activeLabel =
    STATUSES.find((entry) => entry.value === status)?.label ?? status;
  const showPaidAt =
    status === "paid" || status === "processing" || status === "completed";

  const selectStatus = (next: OrderStatus) => {
    setStatus(next);
    setSelectedId(null);
  };

  const handleConfirmProcessAll = () => {
    processAllPaid.mutate(undefined, {
      onSuccess: (result) => {
        setConfirmProcessOpen(false);
        setSelectedId(null);
        push({
          kind: "success",
          message:
            result.processedCount > 0
              ? `${result.processedCount} pesanan mulai diproses`
              : "Tidak ada pesanan yang perlu diproses",
        });
      },
      onError: (err) => {
        setConfirmProcessOpen(false);
        push({ kind: "error", message: friendlyError(err) });
      },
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
            Kelola konfirmasi transfer, proses pesanan, dan verifikasi
            pengambilan di sini
          </p>
        </div>
        <div className="flex items-center gap-3">
          <p className="text-xs text-muted-foreground">
            {orders.length} pesanan · {activeLabel.toLowerCase()}
          </p>
          <Button
            type="button"
            size="sm"
            onClick={() => setReportOpen(true)}
            className="rounded-none bg-volt text-xs font-bold tracking-widest text-volt-foreground uppercase hover:bg-volt/90"
          >
            <FileSpreadsheet className="size-4" strokeWidth={2.5} />
            Buat Laporan
          </Button>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex flex-wrap gap-2"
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
        {status === "paid" && orders.length > 0 && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={processAllPaid.isPending}
            onClick={() => setConfirmProcessOpen(true)}
            className="rounded-none border-volt text-xs font-bold tracking-widest text-volt uppercase hover:bg-volt hover:text-volt-foreground"
          >
            <CheckCheck className="size-4" strokeWidth={2.5} aria-hidden />
            {processAllPaid.isPending ? "Memproses…" : "Proses semua"}
          </Button>
        )}
      </div>

      <QueryState
        isLoading={list.isLoading}
        isError={list.isError}
        error={list.error}
        isEmpty={orders.length === 0}
        onRetry={() => void list.refetch()}
        emptyMessage="Belum ada pesanan"
        skeleton="table"
      >
        <div className="mt-6 overflow-x-auto border border-border bg-card">
          <table
            className={cn(
              "w-full text-left text-sm",
              showPaidAt ? "min-w-[880px]" : "min-w-[760px]",
            )}
          >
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
                <th scope="col" className="px-4 py-3 whitespace-nowrap">
                  Tanggal Pemesanan
                </th>
                {showPaidAt && (
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">
                    Tanggal Pembayaran
                  </th>
                )}
                <th scope="col" className="w-10 px-4 py-3 text-right">
                  <span className="sr-only">Detail</span>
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
                        "group cursor-pointer border-t border-border transition-colors hover:bg-muted/30",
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
                      {showPaidAt && (
                        <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                          {order.paidAt ? formatDateTime(order.paidAt) : "-"}
                        </td>
                      )}
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          aria-expanded={selected}
                          aria-label={
                            selected
                              ? `Tutup detail pesanan ${order.orderNumber}`
                              : `Buka detail pesanan ${order.orderNumber}`
                          }
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelectedId(selected ? null : order.id);
                          }}
                          className="inline-flex items-center justify-center p-1 text-muted-foreground transition-colors group-hover:text-foreground"
                        >
                          <ChevronDown
                            className={cn(
                              "size-4 transition-transform duration-200",
                              selected && "rotate-180 text-volt",
                            )}
                            strokeWidth={2.5}
                            aria-hidden
                          />
                        </button>
                      </td>
                    </tr>
                    {selected && (
                      <tr className="border-t border-border bg-muted/20">
                        <td
                          colSpan={showPaidAt ? 7 : 6}
                          className="px-4 py-5 sm:px-6"
                        >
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
      <OrderReportDialog
        open={reportOpen}
        onClose={() => setReportOpen(false)}
      />
      <Dialog
        open={confirmProcessOpen}
        onClose={() => {
          if (!processAllPaid.isPending) setConfirmProcessOpen(false);
        }}
        eyebrow="Konfirmasi"
        title="Proses Semua Pesanan"
        size="sm"
      >
        <p className="text-sm text-muted-foreground">
          Semua pesanan berstatus 'Sudah dibayar' akan langsung dipindahkan ke
          'Diproses'
        </p>
        <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-border pt-4">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={processAllPaid.isPending}
            onClick={() => setConfirmProcessOpen(false)}
            className="rounded-none text-xs font-bold tracking-widest uppercase"
          >
            Batal
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={processAllPaid.isPending}
            onClick={handleConfirmProcessAll}
            className="rounded-none bg-volt text-xs font-bold tracking-widest text-volt-foreground uppercase hover:bg-volt/90"
          >
            <CheckCheck className="size-4" strokeWidth={2.5} aria-hidden />
            {processAllPaid.isPending ? "Memproses…" : "Ya, proses semua"}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
