import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Clock, Maximize2, Send, Upload } from "lucide-react";
import {
  useOrder,
  useStoreStatus,
  useUploadReceipt,
  useCancelOrder,
} from "../../lib/api/hooks";
import { ApiError } from "../../lib/api/client";
import { imageUrl } from "../../lib/api/images";
import { friendlyError } from "../../lib/errors";
import { Button } from "../ui/button";
import { confirmAction } from "../ui/confirm";
import { ImageLightbox } from "../ui/ImageLightbox";
import { useToasts } from "../ui/Toasts";
import { formatDateTime, formatIDR } from "../../lib/format";
import { PaymentAction, asLabel } from "./payment-action";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function variantLabel(item: {
  size?: unknown;
  color?: unknown;
  model?: unknown;
}) {
  const parts = [
    asLabel(item.size),
    asLabel(item.color),
    asLabel(item.model),
  ].filter((part): part is string => part !== null);

  return parts.length > 0 ? ` (${parts.join(" / ")})` : "";
}

function receiptUploadMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 409) {
      return friendlyError(err, {
        409: "Status pesanan ini sudah berubah, jadi tidak perlu unggah bukti lagi ya",
      });
    }
    if (err.status === 400 || err.status === 413 || err.status === 415) {
      return friendlyError(err, {
        400: "Pilih dulu foto bukti pembayarannya ya",
        413: "Ukuran fotonya kebesaran, maksimal 5 MB ya",
        415: "Format foto harus JPG, PNG, WebP, atau AVIF ya",
      });
    }
  }
  return friendlyError(err);
}

function cancelOrderMessage(err: unknown): string {
  return friendlyError(err, {
    409: "Pesanan ini sudah tidak bisa dibatalkan",
  });
}

export function OrderDetail({ id }: { id: string }) {
  const { data, isLoading, isError, error, refetch } = useOrder(id);
  const { data: storeStatus } = useStoreStatus();
  const { push } = useToasts();
  const upload = useUploadReceipt(id);
  const cancel = useCancelOrder(id);
  const fileRef = useRef<HTMLInputElement>(null);
  const pendingUrlRef = useRef<string | null>(null);
  const [pendingReceipt, setPendingReceipt] = useState<{
    file: File;
    url: string;
  } | null>(null);
  const [qrisOpen, setQrisOpen] = useState(false);

  const replacePending = (nextFile: File | null) => {
    if (pendingUrlRef.current) {
      URL.revokeObjectURL(pendingUrlRef.current);
      pendingUrlRef.current = null;
    }
    if (nextFile) {
      const nextUrl = URL.createObjectURL(nextFile);
      pendingUrlRef.current = nextUrl;
      setPendingReceipt({ file: nextFile, url: nextUrl });
    } else {
      setPendingReceipt(null);
    }
    if (fileRef.current) {
      fileRef.current.value = "";
    }
  };

  useEffect(() => {
    return () => {
      if (pendingUrlRef.current) {
        URL.revokeObjectURL(pendingUrlRef.current);
        pendingUrlRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (
      !data ||
      data.status !== "pending_payment" ||
      data.paymentMethod === "manual"
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      void refetch();
    }, 20_000);
    return () => window.clearInterval(timer);
  }, [data, refetch]);

  if (isLoading) {
    return <div className="mt-4 h-24 animate-pulse bg-muted/60" />;
  }
  if (isError) {
    return (
      <div className="mt-4 border border-border bg-card p-5 text-center">
        <p className="text-sm font-bold">{friendlyError(error)}</p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="mt-3 border border-volt px-5 py-2 text-xs font-bold tracking-widest text-volt uppercase transition-colors hover:bg-volt hover:text-volt-foreground"
        >
          Coba lagi
        </button>
      </div>
    );
  }
  if (!data) {
    return null;
  }

  const rawInstructions =
    data.paymentInstructions && typeof data.paymentInstructions === "object"
      ? data.paymentInstructions
      : null;
  const hasBankDetails = Boolean(
    rawInstructions?.bankName &&
    rawInstructions?.accountNumber &&
    rawInstructions?.accountName,
  );
  const qrisUrl = imageUrl(
    typeof rawInstructions?.qrisImageUrl === "string"
      ? rawInstructions.qrisImageUrl
      : undefined,
  );
  const instructions = hasBankDetails || qrisUrl ? rawInstructions : null;
  const pickupCode = asLabel(data.pickupCode);
  const pickupLocation = storeStatus?.pickupLocation || null;
  const pickupHours = storeStatus?.pickupHours || null;
  const showPickupInfo = Boolean(pickupLocation || pickupHours);
  const receiptUrl = asLabel(data.receiptUrl);
  const receiptUploadedAt = asLabel(data.receiptUploadedAt);
  const paidAt = asLabel(data.paidAt);
  const isManual = data.paymentMethod === "manual";
  const isPaidConfirmed =
    data.status === "paid" ||
    data.status === "processing" ||
    data.status === "completed";

  const handleSubmitReceipt = () => {
    if (!pendingReceipt) return;
    upload.mutate(pendingReceipt.file, {
      onSuccess: () => {
        replacePending(null);
        push({
          kind: "success",
          message: "Bukti pembayaran terkirim, menunggu verifikasi admin",
        });
      },
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.35, ease: EASE }}
      className="overflow-hidden"
    >
      <div className="mt-4 flex flex-col gap-6 border-t border-border pt-5">
        <ul className="flex flex-col gap-2 text-sm">
          {data.items.map((item) => (
            <li key={item.variantSku} className="flex justify-between gap-4">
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

        {data.status === "pending_payment" &&
          data.paymentAction &&
          typeof data.paymentAction === "object" &&
          Object.keys(data.paymentAction).length > 0 && (
            <PaymentAction action={data.paymentAction} />
          )}

        {!isManual &&
          data.status === "pending_payment" &&
          (data.paymentAction === null ||
            data.paymentAction === undefined ||
            (typeof data.paymentAction === "object" &&
              Object.keys(data.paymentAction).length === 0)) && (
            <div className="border border-border bg-card p-4">
              <p className="text-xs font-bold tracking-[0.2em] text-muted-foreground uppercase">
                Bayar sekarang
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                Info pembayaran untuk pesanan ini belum tersedia, hubungi
                pengelola toko buat lanjut bayar ya
              </p>
            </div>
          )}

        {instructions && data.status === "pending_payment" && (
          <div className="border border-volt bg-volt/10 p-4">
            <p className="text-xs font-bold tracking-[0.2em] text-volt uppercase">
              Instruksi pembayaran
            </p>
            {hasBankDetails && (
              <>
                <p className="mt-2 font-display text-xl tracking-wide">
                  {String(instructions.bankName)} —{" "}
                  {String(instructions.accountNumber)}
                </p>
                <p className="text-sm text-muted-foreground">
                  a.n. {String(instructions.accountName)}
                </p>
              </>
            )}
            {qrisUrl && (
              <div className={hasBankDetails ? "mt-4" : "mt-3"}>
                <p className="text-xs font-bold tracking-[0.2em] text-muted-foreground uppercase">
                  Scan QRIS
                </p>
                <button
                  type="button"
                  onClick={() => setQrisOpen(true)}
                  aria-label="Perbesar gambar QRIS"
                  className="group mt-2 block w-fit cursor-zoom-in overflow-hidden border border-border transition-colors hover:border-volt"
                >
                  <img
                    src={qrisUrl}
                    alt="QRIS pembayaran"
                    className="max-h-64 w-auto object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setQrisOpen(true)}
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.15em] text-volt uppercase underline-offset-4 hover:underline"
                >
                  <Maximize2
                    className="size-3.5"
                    strokeWidth={2.5}
                    aria-hidden
                  />
                  Buka gambar QRIS
                </button>
                <ImageLightbox
                  open={qrisOpen}
                  src={qrisUrl}
                  alt="QRIS pembayaran"
                  caption="Scan QRIS untuk membayar"
                  onClose={() => setQrisOpen(false)}
                />
              </div>
            )}
            {typeof instructions.instructions === "string" && (
              <p className="mt-2 text-sm text-muted-foreground">
                {instructions.instructions}
              </p>
            )}
          </div>
        )}

        {isManual && !instructions && data.status === "pending_payment" && (
          <div className="border border-border bg-card p-4">
            <p className="text-xs font-bold tracking-[0.2em] text-muted-foreground uppercase">
              Instruksi pembayaran
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Rekening toko belum tersedia, hubungi pengelola toko buat detail
              transfernya ya
            </p>
          </div>
        )}

        {isManual && data.status === "pending_payment" && (
          <div className="border border-border bg-card p-4">
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) {
                  upload.reset();
                  replacePending(file);
                }
              }}
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold tracking-[0.2em] text-muted-foreground uppercase">
                Bukti pembayaran
              </p>
              {pendingReceipt ? (
                <span className="border border-volt/60 bg-volt/10 px-2.5 py-0.5 text-[10px] font-bold tracking-[0.15em] text-volt uppercase">
                  Belum dikirim
                </span>
              ) : receiptUrl ? (
                <span className="inline-flex items-center gap-1.5 border border-volt bg-volt/15 px-2.5 py-0.5 text-[10px] font-bold tracking-[0.15em] text-volt uppercase">
                  <Clock className="size-3" strokeWidth={2.5} aria-hidden />
                  Menunggu verifikasi admin
                </span>
              ) : (
                <span className="border border-border px-2.5 py-0.5 text-[10px] font-bold tracking-[0.15em] text-muted-foreground uppercase">
                  Belum diunggah
                </span>
              )}
            </div>

            {pendingReceipt ? (
              <div className="mt-3">
                <div className="w-fit border border-volt/60">
                  <img
                    src={pendingReceipt.url}
                    alt="Pratinjau bukti pembayaran"
                    className="max-h-48 w-auto object-contain"
                  />
                </div>
                <p className="mt-2 truncate text-xs text-muted-foreground">
                  {pendingReceipt.file.name}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Pastikan foto bukti pembayaran sudah jelas, lalu tekan Kirim
                  bukti pembayaran
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    disabled={upload.isPending}
                    onClick={handleSubmitReceipt}
                    className="rounded-none bg-volt text-xs font-bold tracking-widest text-volt-foreground uppercase hover:bg-volt/90"
                  >
                    <Send className="size-3.5" strokeWidth={2.5} aria-hidden />
                    {upload.isPending ? "Mengirim…" : "Kirim bukti pembayaran"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={upload.isPending}
                    onClick={() => fileRef.current?.click()}
                  >
                    Pilih ulang
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={upload.isPending}
                    onClick={() => {
                      upload.reset();
                      replacePending(null);
                    }}
                  >
                    Batal
                  </Button>
                </div>
              </div>
            ) : receiptUrl ? (
              <div className="mt-3">
                <div className="border border-volt/40 bg-volt/10 p-3 text-xs">
                  <p className="font-bold text-foreground">
                    Bukti pembayaran sudah terkirim ke admin
                  </p>
                  <p className="mt-1 text-muted-foreground">
                    {receiptUploadedAt
                      ? `Dikirim pada ${formatDateTime(receiptUploadedAt)}, status pesanan akan berubah menjadi Sudah dibayar begitu admin mengonfirmasi`
                      : "Status pesanan akan berubah menjadi Sudah dibayar begitu admin mengonfirmasi"}
                  </p>
                </div>
                <a
                  href={receiptUrl}
                  target="_blank"
                  rel="noopener"
                  className="mt-3 block w-fit border border-border"
                >
                  <img
                    src={receiptUrl}
                    alt="Bukti pembayaran"
                    className="max-h-48 w-auto object-contain"
                  />
                </a>
                <Button
                  type="button"
                  className="mt-4"
                  size="sm"
                  variant="outline"
                  disabled={upload.isPending}
                  onClick={() => fileRef.current?.click()}
                >
                  Ganti bukti pembayaran
                </Button>
              </div>
            ) : (
              <div className="mt-3">
                <p className="text-sm text-muted-foreground">
                  Pilih foto bukti transfer atau QRIS, lalu tekan tombol kirim
                  agar admin bisa memverifikasi pembayaranmu
                </p>
                <Button
                  type="button"
                  size="sm"
                  className="mt-4"
                  disabled={upload.isPending}
                  onClick={() => fileRef.current?.click()}
                >
                  <Upload className="size-3.5" strokeWidth={2.5} aria-hidden />
                  Pilih bukti pembayaran
                </Button>
              </div>
            )}

            {upload.isError && (
              <p className="mt-3 text-sm text-danger">
                {receiptUploadMessage(upload.error)}
              </p>
            )}
          </div>
        )}

        {isManual && isPaidConfirmed && (
          <div className="border border-volt/50 bg-volt/10 p-4">
            <p className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-volt uppercase">
              <CheckCircle2 className="size-4" strokeWidth={2.5} aria-hidden />
              Pembayaran diterima admin
            </p>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {paidAt
                ? `Pembayaranmu sudah dikonfirmasi admin pada ${formatDateTime(paidAt)}`
                : "Pembayaranmu sudah dikonfirmasi oleh admin"}
            </p>
          </div>
        )}

        {data.status === "pending_payment" && (
          <div className="border-t border-border pt-4">
            <Button
              variant="outline"
              size="sm"
              disabled={cancel.isPending || cancel.isSuccess}
              onClick={() => {
                void confirmAction({
                  title: "Batalkan pesanan?",
                  message:
                    "Pesanan yang dibatalkan tidak bisa dikembalikan lagi",
                  confirmLabel: "Ya, batalkan",
                }).then((ok) => {
                  if (!ok) return;
                  cancel.mutate(
                    {},
                    {
                      onSuccess: () =>
                        push({
                          kind: "success",
                          message: "Pesanan berhasil dibatalkan",
                        }),
                      onError: (err) =>
                        push({
                          kind: "error",
                          message: cancelOrderMessage(err),
                        }),
                    },
                  );
                });
              }}
              className="border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
            >
              {cancel.isPending
                ? "Membatalkan…"
                : cancel.isSuccess
                  ? "Pesanan dibatalkan"
                  : "Batalkan pesanan"}
            </Button>
            {cancel.isError && (
              <p className="mt-2 text-sm text-danger">
                {cancelOrderMessage(cancel.error)}
              </p>
            )}
          </div>
        )}

        {pickupCode && data.status !== "cancelled" && (
          <div className="border border-volt bg-volt p-4 text-volt-foreground">
            <p className="text-xs font-bold tracking-[0.2em] uppercase">
              Kode ambil di counter
            </p>
            <p className="mt-1 font-display text-3xl tracking-widest">
              {pickupCode}
            </p>
          </div>
        )}

        {showPickupInfo && data.status !== "cancelled" && (
          <div className="border border-border bg-card p-4">
            <p className="text-xs font-bold tracking-[0.2em] text-muted-foreground uppercase">
              Ambil di counter
            </p>
            {pickupLocation && (
              <p className="mt-2 text-sm font-bold">{pickupLocation}</p>
            )}
            {pickupHours && (
              <p className="mt-1 text-sm text-muted-foreground">
                {pickupHours}
              </p>
            )}
          </div>
        )}

        {data.status === "cancelled" && (
          <div className="flex flex-col gap-2">
            {asLabel(data.cancelledReason) && (
              <p className="text-sm text-danger">
                Alasan pembatalan: {asLabel(data.cancelledReason)}
              </p>
            )}
            {paidAt && (
              <p className="border border-volt/40 bg-volt/10 p-3 text-xs text-muted-foreground">
                Pesanan ini dibatalkan setelah pembayaran dikonfirmasi, tim toko
                akan menghubungi kamu untuk proses pengembalian dana
              </p>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}
