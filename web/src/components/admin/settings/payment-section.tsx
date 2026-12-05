import { useEffect, useRef, useState } from "react";
import { Button } from "../../ui/button";
import { ImageLightbox } from "../../ui/ImageLightbox";
import { Input } from "../../ui/input";
import { QueryState } from "../../ui/QueryState";
import { useToasts } from "../../ui/Toasts";
import {
  useAdminSettings,
  useDeleteQris,
  useUpdateSettings,
  useUploadQris,
} from "../../../lib/api/hooks";
import { imageUrl } from "../../../lib/api/images";
import { friendlyError } from "../../../lib/errors";
import { BTN_VOLT, LABEL, TogglePair } from "./shared";
import { settingsSaveError } from "./store-section";

function qrisUploadError(err: unknown): string {
  return friendlyError(err, {
    400: "Pilih dulu gambar QRIS-nya.",
    413: "Ukuran gambar QRIS maksimal 5 MB.",
    415: "Format gambar harus JPG, PNG, WebP, atau AVIF.",
  });
}

export function PaymentSection({ isAdmin }: { isAdmin: boolean }) {
  const { push } = useToasts();
  const { data, isLoading, isError, error, refetch } =
    useAdminSettings(isAdmin);
  const updateMut = useUpdateSettings();
  const uploadQrisMut = useUploadQris();
  const deleteQrisMut = useDeleteQris();
  const qrisInputRef = useRef<HTMLInputElement>(null);
  const [checkoutEnabled, setCheckoutEnabled] = useState(true);
  const [manualEnabled, setManualEnabled] = useState(true);
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountName, setAccountName] = useState("");
  const [qrisOpen, setQrisOpen] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (data && !ready) {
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

  const handleUploadQris = (file: File) => {
    uploadQrisMut.mutate(file, {
      onSuccess: () =>
        push({ kind: "success", message: "Gambar QRIS tersimpan." }),
      onError: (err) => push({ kind: "error", message: qrisUploadError(err) }),
    });
  };

  const handleDeleteQris = () => {
    deleteQrisMut.mutate(undefined, {
      onSuccess: () =>
        push({ kind: "success", message: "Gambar QRIS dihapus." }),
      onError: (err) =>
        push({ kind: "error", message: settingsSaveError(err) }),
    });
  };

  const qrisPreview = imageUrl(data?.manualQrisUrl);
  const qrisBusy = uploadQrisMut.isPending || deleteQrisMut.isPending;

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
              belum ada — pembeli diminta hubungi toko (atau gunakan QRIS di
              bawah).
            </p>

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

            <div className="grid gap-3 border-t border-border pt-4">
              <p className={LABEL}>Gambar QRIS</p>
              <input
                ref={qrisInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/avif"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) {
                    handleUploadQris(file);
                  }
                }}
              />
              {qrisPreview ? (
                <>
                  <button
                    type="button"
                    onClick={() => setQrisOpen(true)}
                    aria-label="Perbesar gambar QRIS"
                    className="group w-fit cursor-zoom-in overflow-hidden border border-border transition-colors hover:border-volt"
                  >
                    <img
                      src={qrisPreview}
                      alt="QRIS toko"
                      className="max-h-56 w-auto object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </button>
                  <ImageLightbox
                    open={qrisOpen}
                    src={qrisPreview}
                    alt="QRIS toko"
                    caption="QRIS pembayaran toko"
                    onClose={() => setQrisOpen(false)}
                  />
                </>
              ) : null}
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  onClick={() => qrisInputRef.current?.click()}
                  disabled={qrisBusy}
                  className={BTN_VOLT}
                >
                  {uploadQrisMut.isPending
                    ? "Mengunggah…"
                    : qrisPreview
                      ? "Ganti QRIS"
                      : "Unggah QRIS"}
                </Button>
                {qrisPreview ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleDeleteQris}
                    disabled={qrisBusy}
                    className="rounded-none text-xs font-bold tracking-widest uppercase"
                  >
                    {deleteQrisMut.isPending ? "Menghapus…" : "Hapus QRIS"}
                  </Button>
                ) : null}
              </div>
              <p className="text-xs text-muted-foreground">
                Format PNG/JPG/WebP/AVIF, maksimal 5 MB.
              </p>
            </div>
          </>
        ) : null}
      </div>
    </QueryState>
  );
}
