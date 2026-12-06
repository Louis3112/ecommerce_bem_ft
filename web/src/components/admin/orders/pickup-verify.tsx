import { useState } from "react";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { useToasts } from "../../ui/Toasts";
import { useVerifyPickup } from "../../../lib/api/hooks";
import { friendlyError } from "../../../lib/errors";

function verifyPickupMessage(err: unknown): string {
  return friendlyError(err, {
    404: "Nomor atau kode ambilnya salah, atau pesanan belum siap diambil",
  });
}

export function PickupVerify() {
  const { push } = useToasts();
  const verify = useVerifyPickup();
  const [orderNumber, setOrderNumber] = useState("");
  const [pickupCode, setPickupCode] = useState("");

  const handleVerify = () => {
    const number = orderNumber.trim();
    const code = pickupCode.trim();
    if (number.length === 0 || code.length === 0) {
      push({
        kind: "error",
        message: "Isi nomor pesanan dan kode ambilnya dulu ya",
      });
      return;
    }
    verify.mutate(
      { orderNumber: number, pickupCode: code },
      {
        onSuccess: () => {
          setOrderNumber("");
          setPickupCode("");
          push({
            kind: "success",
            message: `Pengambilan ${number} tercatat, pesanan selesai`,
          });
        },
        onError: (err) =>
          push({ kind: "error", message: verifyPickupMessage(err) }),
      },
    );
  };

  return (
    <section className="mt-8 border border-border bg-card p-5">
      <h3 className="font-display text-xl tracking-wide uppercase">
        Verifikasi pengambilan
      </h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Cocokkan nomor pesanan dengan kode yang ditunjukkan pembeli di counter
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <div>
          <label
            htmlFor="pickup-order-number"
            className="mb-1.5 block text-[11px] font-bold tracking-[0.2em] text-muted-foreground uppercase"
          >
            Nomor pesanan
          </label>
          <Input
            id="pickup-order-number"
            value={orderNumber}
            onChange={(event) => setOrderNumber(event.target.value)}
            placeholder="INV-202609-0001"
            autoComplete="off"
            className="rounded-none"
          />
        </div>
        <div>
          <label
            htmlFor="pickup-code"
            className="mb-1.5 block text-[11px] font-bold tracking-[0.2em] text-muted-foreground uppercase"
          >
            Kode ambil
          </label>
          <Input
            id="pickup-code"
            value={pickupCode}
            onChange={(event) => setPickupCode(event.target.value)}
            placeholder="A3F9K2"
            autoComplete="off"
            className="rounded-none"
          />
        </div>
        <Button
          type="button"
          disabled={verify.isPending}
          onClick={handleVerify}
          className="rounded-none bg-volt text-xs font-bold tracking-widest text-volt-foreground uppercase hover:bg-volt/90"
        >
          {verify.isPending ? "Memeriksa…" : "Verifikasi pengambilan"}
        </Button>
      </div>
    </section>
  );
}
