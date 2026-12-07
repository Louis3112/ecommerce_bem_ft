import { useState } from "react";
import { Button } from "../../ui/button";
import { confirmAction } from "../../ui/confirm";
import { Input } from "../../ui/input";
import { QueryState } from "../../ui/QueryState";
import { useToasts } from "../../ui/Toasts";
import { ApiError } from "../../../lib/api/client";
import { imageUrl } from "../../../lib/api/images";
import {
  useAdminOrder,
  useCancelOrderAdmin,
  useConfirmPayment,
  useUpdateOrderStatus,
} from "../../../lib/api/hooks";
import type { components } from "../../../lib/api/schema";
import { useIsAdmin } from "../../../lib/auth/guard";
import { friendlyError } from "../../../lib/errors";
import { formatDateTime, formatIDR } from "../../../lib/format";
import type { OrderSummary } from "./shared";

type OrderDetailData = components["schemas"]["OrderDto"];

function confirmPaymentMessage(err: unknown): string {
  if (err instanceof ApiError && err.status === 409) {
    const backend = err.message ?? "";
    if (backend.includes("cannot be paid again")) {
      return friendlyError(err, {
        409: "Pesanan ini sudah dibayar, muat ulang buat lihat status terbaru",
      });
    }
    if (backend.includes("Stock ran out")) {
      const skus = Array.from(
        new Set(err.details.map((d) => d.field).filter((f) => f.length > 0)),
      );
      const variantGone = err.details.some((d) =>
        d.message.includes("no longer exists"),
      );
      if (variantGone) {
        return friendlyError(err, {
          409: "Varian produk sudah dihapus, batalkan pesanan ini",
        });
      }
      if (skus.length > 0) {
        const list = skus.join(", ");
        const full = `Stok kurang (${list}), tambah stok atau batalkan`;
        if (full.length <= 120) {
          return friendlyError(err, { 409: full });
        }
        let trimmed = list;
        while (
          trimmed.includes(",") &&
          `Stok kurang (${trimmed}), tambah stok atau batalkan`.length > 120
        ) {
          trimmed = trimmed.slice(0, trimmed.lastIndexOf(","));
        }
        return friendlyError(err, {
          409: `Stok kurang (${trimmed}), tambah stok atau batalkan`,
        });
      }
      return friendlyError(err, {
        409: "Stok kurang, tambah stok dulu atau batalkan pesanan ini",
      });
    }
    if (backend.includes("stopped waiting for payment")) {
      return friendlyError(err, {
        409: "Status pesanan sudah berubah, muat ulang lalu coba lagi",
      });
    }
  }
  return friendlyError(err);
}

function advanceStatusMessage(err: unknown): string {
  if (err instanceof ApiError && err.status === 409) {
    if (err.message.includes("cannot become")) {
      return friendlyError(err, {
        409: "Urutan status tidak bisa loncat, muat ulang dulu ya",
      });
    }
    if (err.message.includes("changed while advancing")) {
      return friendlyError(err, {
        409: "Pesanan berubah saat diproses, muat ulang lalu coba lagi",
      });
    }
  }
  return friendlyError(err);
}

function cancelOrderMessage(err: unknown): string {
  if (err instanceof ApiError && err.status === 409) {
    if (err.message.includes("cannot be cancelled")) {
      return friendlyError(err, {
        409: "Pesanan ini sudah selesai atau batal, muat ulang dulu ya",
      });
    }
    if (err.message.includes("changed while cancelling")) {
      return friendlyError(err, {
        409: "Pesanan berubah saat dibatalkan, muat ulang lalu coba lagi",
      });
    }
  }
  return friendlyError(err);
}

function asLabel(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function variantLabel(item: OrderDetailData["items"][number]): string | null {
  const parts = [
    asLabel(item.size),
    asLabel(item.color),
    asLabel(item.model),
  ].filter((part): part is string => part !== null);
  return parts.length > 0 ? ` (${parts.join(" / ")})` : null;
}

export function OrderDetail({ order }: { order: OrderSummary }) {
  const isAdmin = useIsAdmin();
  const { push } = useToasts();
  const detail = useAdminOrder(order.id, isAdmin);
  const confirm = useConfirmPayment(order.id);
  const updateStatus = useUpdateOrderStatus(order.id);
  const cancel = useCancelOrderAdmin(order.id);
  const [reason, setReason] = useState("");

  const busy = confirm.isPending || updateStatus.isPending || cancel.isPending;
  const data = detail.data ?? null;

  const handleConfirm = () => {
    confirm.mutate(undefined, {
      onSuccess: () =>
        push({
          kind: "success",
          message: `Pembayaran ${order.orderNumber} dikonfirmasi`,
        }),
      onError: (err) =>
        push({ kind: "error", message: confirmPaymentMessage(err) }),
    });
  };

  const handleStatus = (next: "processing" | "completed") => {
    updateStatus.mutate(
      { status: next },
      {
        onSuccess: () =>
          push({
            kind: "success",
            message:
              next === "processing"
                ? `Pesanan ${order.orderNumber} mulai diproses`
                : `Pesanan ${order.orderNumber} selesai`,
          }),
        onError: (err) =>
          push({ kind: "error", message: advanceStatusMessage(err) }),
      },
    );
  };

  const handleCancel = async () => {
    const trimmed = reason.trim();
    if (trimmed.length < 3) {
      push({
        kind: "error",
        message: "Tulis alasan pembatalan minimal 3 karakter ya",
      });
      return;
    }
    if (data && (data.status === "paid" || data.status === "processing")) {
      const ok = await confirmAction({
        title: `Batalkan ${order.orderNumber}?`,
        message:
          "Stok ready stock akan dikembalikan, kode ambil dinonaktifkan, dan dana perlu dikembalikan manual ke pembeli",
        confirmLabel: "Ya, batalkan pesanan",
      });
      if (!ok) return;
    }
    cancel.mutate(
      { reason: trimmed },
      {
        onSuccess: () => {
          setReason("");
          push({
            kind: "success",
            message: `Pesanan ${order.orderNumber} dibatalkan`,
          });
        },
        onError: (err) =>
          push({ kind: "error", message: cancelOrderMessage(err) }),
      },
    );
  };

  const canCancel =
    data !== null &&
    (data.status === "pending_payment" ||
      data.status === "paid" ||
      data.status === "processing");
  const isPaidCancel =
    data !== null && (data.status === "paid" || data.status === "processing");
  const paidAt = data ? asLabel(data.paidAt) : null;

  return (
    <QueryState
      isLoading={detail.isLoading}
      isError={detail.isError}
      error={detail.error}
      isEmpty={!data}
      onRetry={() => void detail.refetch()}
      emptyMessage="Rincian pesanan tidak ketemu"
      skeleton="form"
    >
      {data ? (
        <div className="flex flex-col gap-5">
          <div>
            <p className="text-[11px] font-bold tracking-[0.2em] text-muted-foreground uppercase">
              Isi pesanan
            </p>
            <ul className="mt-2 flex flex-col gap-2 text-sm">
              {data.items.map((item) => (
                <li
                  key={item.variantSku}
                  className="flex justify-between gap-4"
                >
                  <span className="text-muted-foreground">
                    {item.productName}
                    {variantLabel(item)} × {item.quantity}
                    {item.saleType === "preorder" && (
                      <span className="ml-1.5 inline-block bg-volt px-1.5 py-0.5 text-[10px] font-bold tracking-[0.15em] text-volt-foreground uppercase">
                        Pre-Order
                      </span>
                    )}
                  </span>
                  <span className="font-bold whitespace-nowrap">
                    {formatIDR(item.lineTotal)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-[11px] font-bold tracking-[0.2em] text-muted-foreground uppercase">
              Ringkasan biaya
            </p>
            <dl className="mt-2 flex flex-col gap-1.5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Subtotal</dt>
                <dd className="font-bold">{formatIDR(data.subtotal)}</dd>
              </div>
              {data.discountAmount > 0 && (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">
                    Diskon
                    {asLabel(data.voucherCode)
                      ? ` (${asLabel(data.voucherCode)})`
                      : ""}
                  </dt>
                  <dd className="font-bold text-volt">
                    −{formatIDR(data.discountAmount)}
                  </dd>
                </div>
              )}
              {data.shippingFee > 0 && (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Ongkir</dt>
                  <dd className="font-bold">{formatIDR(data.shippingFee)}</dd>
                </div>
              )}
              {data.gatewayFee > 0 && (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Biaya layanan</dt>
                  <dd className="font-bold">{formatIDR(data.gatewayFee)}</dd>
                </div>
              )}
              <div className="flex justify-between gap-4 border-t border-border pt-2">
                <dt className="font-bold">Total</dt>
                <dd className="font-display text-lg tracking-wide">
                  {formatIDR(data.total)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="flex flex-col gap-1.5 text-sm">
            <p>
              <span className="text-muted-foreground">Pengambilan: </span>
              <span className="font-bold">Ambil di counter</span>
            </p>
            {asLabel(data.pickupCode) && (
              <p>
                <span className="text-muted-foreground">Kode ambil: </span>
                <span className="font-display text-lg tracking-widest text-volt">
                  {asLabel(data.pickupCode)}
                </span>
              </p>
            )}
            {data.status === "cancelled" && asLabel(data.cancelledReason) && (
              <p className="text-danger">
                Alasan pembatalan: {asLabel(data.cancelledReason)}
              </p>
            )}
            {data.status === "cancelled" && paidAt && (
              <p className="border border-volt/40 bg-volt/10 p-3 text-xs text-foreground">
                Pembayaran sempat dikonfirmasi pada {formatDateTime(paidAt)},
                pastikan pengembalian dana ke pembeli sudah diproses
              </p>
            )}
          </div>

          {asLabel(data.receiptUrl) && (
            <a
              href={asLabel(data.receiptUrl) ?? ""}
              target="_blank"
              rel="noreferrer"
              className="w-fit text-xs font-bold tracking-widest text-volt uppercase underline underline-offset-4"
            >
              Lihat bukti transfer
            </a>
          )}

          {data.paymentInstructions &&
            typeof data.paymentInstructions === "object" &&
            data.status === "pending_payment" &&
            (() => {
              const info = data.paymentInstructions;
              const hasBank = Boolean(
                info.bankName && info.accountNumber && info.accountName,
              );
              const qrisUrl = imageUrl(
                typeof info.qrisImageUrl === "string"
                  ? info.qrisImageUrl
                  : undefined,
              );
              if (!hasBank && !qrisUrl) return null;
              return (
                <div className="border border-volt bg-volt/10 p-4">
                  <p className="text-[11px] font-bold tracking-[0.2em] text-volt uppercase">
                    Instruksi pembayaran
                  </p>
                  {hasBank && (
                    <>
                      <p className="mt-2 font-display text-xl tracking-wide">
                        {String(info.bankName)} — {String(info.accountNumber)}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        a.n. {String(info.accountName)}
                      </p>
                    </>
                  )}
                  {qrisUrl && (
                    <div className={hasBank ? "mt-3" : "mt-2"}>
                      <p className="text-[11px] font-bold tracking-[0.2em] text-muted-foreground uppercase">
                        QRIS
                      </p>
                      <div className="mt-2 w-fit overflow-hidden border border-border">
                        <img
                          src={qrisUrl}
                          alt="QRIS pembayaran"
                          className="max-h-48 w-auto object-contain"
                        />
                      </div>
                    </div>
                  )}
                  {typeof info.instructions === "string" && (
                    <p className="mt-2 text-sm text-muted-foreground">
                      {info.instructions}
                    </p>
                  )}
                </div>
              );
            })()}

          {data.status === "pending_payment" && (
            <div className="border-t border-border pt-4">
              <Button
                type="button"
                disabled={busy}
                onClick={handleConfirm}
                className="rounded-none bg-volt text-xs font-bold tracking-widest text-volt-foreground uppercase hover:bg-volt/90"
              >
                {confirm.isPending ? "Menyimpan…" : "Konfirmasi pembayaran"}
              </Button>
            </div>
          )}

          {data.status === "paid" && (
            <div className="border-t border-border pt-4">
              <Button
                type="button"
                disabled={busy}
                onClick={() => handleStatus("processing")}
                className="rounded-none bg-volt text-xs font-bold tracking-widest text-volt-foreground uppercase hover:bg-volt/90"
              >
                {updateStatus.isPending ? "Menyimpan…" : "Mulai proses"}
              </Button>
            </div>
          )}

          {data.status === "processing" && (
            <div className="border-t border-border pt-4">
              <Button
                type="button"
                disabled={busy}
                onClick={() => handleStatus("completed")}
                className="rounded-none bg-volt text-xs font-bold tracking-widest text-volt-foreground uppercase hover:bg-volt/90"
              >
                {updateStatus.isPending ? "Menyimpan…" : "Tandai selesai"}
              </Button>
            </div>
          )}

          {canCancel && (
            <div className="flex flex-col gap-2.5 border-t border-border pt-4">
              {isPaidCancel && (
                <p className="text-xs text-muted-foreground">
                  Membatalkan pesanan ini akan mengembalikan stok ready stock,
                  menonaktifkan kode ambil, dan dana perlu dikembalikan manual
                  ke pembeli
                </p>
              )}
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder="Alasan pembatalan (faktor internal/eksternal)…"
                  className="rounded-none"
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => void handleCancel()}
                  className="rounded-none text-xs font-bold tracking-widest text-danger uppercase hover:text-danger"
                >
                  {cancel.isPending ? "Menyimpan…" : "Batalkan"}
                </Button>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </QueryState>
  );
}
