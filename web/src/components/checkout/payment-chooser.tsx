import { cn } from "../../lib/utils";

export function paymentLabel(provider: string): string {
  if (provider === "manual") return "Transfer manual";
  if (provider === "pakasir:payment_link") return "QRIS / VA / Lainnya";
  return provider;
}

export function paymentHint(provider: string): string {
  if (provider === "manual") return "Transfer ke rekening, kirim bukti";
  if (provider === "pakasir:payment_link") return "Bayar di halaman Pakasir";
  return "";
}

export function PaymentChooser({
  providers,
  paymentMethod,
  setPaymentMethod,
}: {
  providers: string[];
  paymentMethod: string | null;
  setPaymentMethod: (provider: string) => void;
}) {
  return (
    <>
      {providers.length > 1 && (
        <div>
          <p className="text-xs font-bold tracking-[0.2em] text-muted-foreground uppercase">
            Cara bayar
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {providers.map((provider) => (
              <button
                key={provider}
                type="button"
                onClick={() => setPaymentMethod(provider)}
                className={cn(
                  "border p-4 text-left transition-colors",
                  paymentMethod === provider
                    ? "border-volt bg-volt/10"
                    : "border-border hover:border-muted-foreground",
                )}
              >
                <p className="font-display tracking-wide uppercase">
                  {paymentLabel(provider)}
                </p>
                {paymentHint(provider) !== "" && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {paymentHint(provider)}
                  </p>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
