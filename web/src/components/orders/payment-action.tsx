import { QRCodeSVG } from "qrcode.react";
import { Button } from "../ui/button";
import { formatDateTime } from "../../lib/format";
import { CopyButton } from "./copy-button";

export function asLabel(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

export function PaymentAction({ action }: { action: Record<string, string> }) {
  const qrString = asLabel(action.qrString);
  const vaNumber = asLabel(action.vaNumber);
  const paymentLink = asLabel(action.paymentLink);
  const expiredAt = asLabel(action.expiredAt);
  const expiredTime = expiredAt === null ? NaN : Date.parse(expiredAt);
  const expired =
    Number.isNaN(expiredTime) === false && expiredTime < Date.now();

  return (
    <div className="border border-volt bg-volt/10 p-4">
      <p className="text-xs font-bold tracking-[0.2em] text-volt uppercase">
        Bayar sekarang
      </p>
      {expired ? (
        <p className="mt-3 border border-destructive bg-destructive px-4 py-3 text-sm font-bold text-destructive-foreground">
          Waktu bayar sudah habis, buat pesanan baru ya
        </p>
      ) : (
        <>
          {qrString && (
            <div className="mt-3 w-fit bg-white p-3">
              <QRCodeSVG value={qrString} size={180} level="M" />
            </div>
          )}
          {vaNumber && (
            <div className="mt-3 flex items-center gap-2">
              <p className="font-mono text-xl font-bold tracking-widest">
                {vaNumber}
              </p>
              <CopyButton text={vaNumber} />
            </div>
          )}
          {paymentLink && (
            <Button
              className="mt-3"
              size="sm"
              onClick={() => window.open(paymentLink, "_blank", "noopener")}
            >
              Buka tautan pembayaran
            </Button>
          )}
        </>
      )}
      {expiredAt && !expired && (
        <p className="mt-2 text-xs text-muted-foreground">
          Berlaku sampai {formatDateTime(expiredAt)}
        </p>
      )}
      {!expired && (
        <p className="mt-2 text-xs text-muted-foreground">
          Status pesanan otomatis berubah begitu pembayaran terkonfirmasi
        </p>
      )}
    </div>
  );
}
