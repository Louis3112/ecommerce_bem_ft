import { useEffect, useState } from "react";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { QueryState } from "../../ui/QueryState";
import { useToasts } from "../../ui/Toasts";
import { useAdminSettings, useUpdateSettings } from "../../../lib/api/hooks";
import { BTN_VOLT, LABEL, TogglePair } from "./shared";
import { settingsSaveError } from "./store-section";

export function PaymentSection({ isAdmin }: { isAdmin: boolean }) {
  const { push } = useToasts();
  const { data, isLoading, isError, error, refetch } =
    useAdminSettings(isAdmin);
  const updateMut = useUpdateSettings();
  const [checkoutEnabled, setCheckoutEnabled] = useState(true);
  const [manualEnabled, setManualEnabled] = useState(true);
  const [linkEnabled, setLinkEnabled] = useState(false);
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountName, setAccountName] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (data && !ready) {
      const providers = data.paymentProviders ?? [];
      setLinkEnabled(providers.includes("pakasir:payment_link"));
      setCheckoutEnabled(data.checkoutEnabled);
      setManualEnabled(data.manualEnabled);
      setBankName(data.manualBankName ?? "");
      setAccountNumber(data.manualAccountNumber ?? "");
      setAccountName(data.manualAccountName ?? "");
      setReady(true);
    }
  }, [data, ready]);

  const saveRekening = () => {
    updateMut.mutate(
      {
        manualBankName: bankName.trim(),
        manualAccountNumber: accountNumber.trim(),
        manualAccountName: accountName.trim(),
      },
      {
        onSuccess: () =>
          push({ kind: "success", message: "Rekening tersimpan." }),
        onError: (err) =>
          push({ kind: "error", message: settingsSaveError(err) }),
      },
    );
  };

  const toggleManual = (next: boolean) => {
    setManualEnabled(next);
    updateMut.mutate(
      { manualEnabled: next },
      {
        onSuccess: () =>
          push({
            kind: "success",
            message: next
              ? "Transfer manual aktif lagi."
              : "Transfer manual disembunyikan dari checkout.",
          }),
        onError: (err) => {
          setManualEnabled(!next);
          push({ kind: "error", message: settingsSaveError(err) });
        },
      },
    );
  };

  const toggleLink = (next: boolean) => {
    setLinkEnabled(next);
    updateMut.mutate(
      { paymentProviders: next ? ["pakasir:payment_link"] : [] },
      {
        onSuccess: () =>
          push({
            kind: "success",
            message: next
              ? "QRIS / VA / Lainnya aktif."
              : "QRIS / VA / Lainnya disembunyikan dari checkout.",
          }),
        onError: (err) => {
          setLinkEnabled(!next);
          push({ kind: "error", message: settingsSaveError(err) });
        },
      },
    );
  };

  const toggleCheckout = (next: boolean) => {
    setCheckoutEnabled(next);
    updateMut.mutate(
      { checkoutEnabled: next },
      {
        onSuccess: () =>
          push({
            kind: "success",
            message: next
              ? "Checkout kembali aktif."
              : "Checkout dijeda untuk sementara.",
          }),
        onError: (err) => {
          setCheckoutEnabled(!next);
          push({ kind: "error", message: settingsSaveError(err) });
        },
      },
    );
  };

  return (
    <QueryState
      isLoading={isLoading || !ready}
      isError={isError}
      error={error}
      isEmpty={!data}
      onRetry={() => void refetch()}
      emptyMessage="Pengaturan pembayaran belum tersedia."
      skeleton="list"
    >
      <div className="grid gap-4 border border-border bg-background p-4">
        <div className="sm:max-w-xs">
          <TogglePair
            value={checkoutEnabled}
            onChange={toggleCheckout}
            trueLabel="Aktif"
            falseLabel="Jeda"
            label="Checkout aktif"
            disabled={updateMut.isPending}
          />
        </div>
        <p className="-mt-2 text-xs text-muted-foreground">
          Matikan untuk menjeda checkout sementara.
        </p>

        <div className="sm:max-w-xs">
          <TogglePair
            value={manualEnabled}
            onChange={toggleManual}
            trueLabel="Aktif"
            falseLabel="Mati"
            label="Transfer manual"
            disabled={updateMut.isPending}
          />
        </div>
        <p className="-mt-2 text-xs text-muted-foreground">
          Matikan untuk menyembunyikan transfer dari checkout. Minimal satu
          metode harus tetap aktif.
        </p>
        {manualEnabled ? (
          <>
            <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-3">
              <div>
                <label className={LABEL} htmlFor="rekening-bank">
                  Bank tujuan
                </label>
                <Input
                  id="rekening-bank"
                  className="rounded-none"
                  value={bankName}
                  onChange={(event) => setBankName(event.target.value)}
                  placeholder="BCA"
                />
              </div>
              <div>
                <label className={LABEL} htmlFor="rekening-nomor">
                  Nomor rekening
                </label>
                <Input
                  id="rekening-nomor"
                  className="rounded-none"
                  inputMode="numeric"
                  value={accountNumber}
                  onChange={(event) => setAccountNumber(event.target.value)}
                  placeholder="8212345678"
                />
              </div>
              <div>
                <label className={LABEL} htmlFor="rekening-nama">
                  Atas nama
                </label>
                <Input
                  id="rekening-nama"
                  className="rounded-none"
                  value={accountName}
                  onChange={(event) => setAccountName(event.target.value)}
                  placeholder="FT UNESA Store"
                />
              </div>
            </div>
            <p className="-mt-2 text-xs text-muted-foreground">
              Rekening yang tampil di instruksi bayar pembeli. Kosongkan kalau
              belum ada — pembeli diminta hubungi toko.
            </p>
          </>
        ) : null}

        <div className="sm:max-w-xs">
          <TogglePair
            value={linkEnabled}
            onChange={toggleLink}
            trueLabel="Aktif"
            falseLabel="Mati"
            label="QRIS / VA / Lainnya"
            disabled={updateMut.isPending}
          />
        </div>
        <p className="-mt-2 text-xs text-muted-foreground">
          Bayar via halaman Pakasir. Pembeli kembali ke pesanan setelah bayar.
          Minimal satu metode harus tetap aktif.
        </p>

        {manualEnabled ? (
          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
            <Button
              type="button"
              onClick={saveRekening}
              disabled={updateMut.isPending}
              className={BTN_VOLT}
            >
              {updateMut.isPending ? "Menyimpan…" : "Simpan rekening"}
            </Button>
          </div>
        ) : null}
      </div>
    </QueryState>
  );
}
