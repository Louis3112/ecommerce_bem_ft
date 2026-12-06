import { useEffect, useState, type FormEvent } from "react";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { QueryState } from "../../ui/QueryState";
import { useToasts } from "../../ui/Toasts";
import { useAdminSettings, useUpdateSettings } from "../../../lib/api/hooks";
import { friendlyError } from "../../../lib/errors";
import { BTN_VOLT, LABEL, TogglePair, parseIntText } from "./shared";

const SETTINGS_OUT_OF_RANGE =
  "Nilainya di luar batas, cek lagi lalu simpan ulang ya";

export function settingsSaveError(err: unknown): string {
  return friendlyError(err, {
    400: "Minimal satu metode pembayaran harus tetap aktif",
    422: SETTINGS_OUT_OF_RANGE,
  });
}

export function SettingsSection({ isAdmin }: { isAdmin: boolean }) {
  const { push } = useToasts();
  const { data, isLoading, isError, error, refetch } =
    useAdminSettings(isAdmin);
  const updateMut = useUpdateSettings();
  const [ttlHours, setTtlHours] = useState("");
  const [resetMinutes, setResetMinutes] = useState("");
  const [deliveryEnabled, setDeliveryEnabled] = useState(true);
  const [requireEmailVerification, setRequireEmailVerification] =
    useState(true);
  const [pickupLocation, setPickupLocation] = useState("");
  const [pickupHours, setPickupHours] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (data && !ready) {
      setTtlHours(String(data.unpaidOrderTtlHours));
      setResetMinutes(String(data.passwordResetTtlMinutes));
      setDeliveryEnabled(data.deliveryEnabled);
      setRequireEmailVerification(data.requireEmailVerification);
      setPickupLocation(data.pickupLocation ?? "");
      setPickupHours(data.pickupHours ?? "");
      setReady(true);
    }
  }, [data, ready]);

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const ttl = parseIntText(ttlHours);
    if (ttl === null || ttl < 1 || ttl > 720) {
      push({
        kind: "error",
        message: "Batas pesanan belum dibayar harus antara 1–720 jam",
      });
      return;
    }
    const reset = parseIntText(resetMinutes);
    if (reset === null || reset < 5 || reset > 1440) {
      push({
        kind: "error",
        message:
          "Masa berlaku tautan reset kata sandi harus antara 5–1440 menit",
      });
      return;
    }
    if (pickupLocation.length > 500 || pickupHours.length > 500) {
      push({
        kind: "error",
        message: "Lokasi dan jam pengambilan maksimal 500 karakter",
      });
      return;
    }
    updateMut.mutate(
      {
        unpaidOrderTtlHours: ttl,
        passwordResetTtlMinutes: reset,
        pickupLocation,
        pickupHours,
      },
      {
        onSuccess: () =>
          push({ kind: "success", message: "Pengaturan toko tersimpan" }),
        onError: (err) =>
          push({ kind: "error", message: settingsSaveError(err) }),
      },
    );
  };

  const toggleDelivery = (next: boolean) => {
    setDeliveryEnabled(next);
    updateMut.mutate(
      { deliveryEnabled: next },
      {
        onSuccess: () =>
          push({
            kind: "success",
            message: next
              ? "Pengiriman diantar aktif lagi"
              : "Checkout sementara khusus ambil di counter",
          }),
        onError: (err) => {
          setDeliveryEnabled(!next);
          push({ kind: "error", message: settingsSaveError(err) });
        },
      },
    );
  };

  const toggleVerification = (next: boolean) => {
    setRequireEmailVerification(next);
    updateMut.mutate(
      { requireEmailVerification: next },
      {
        onSuccess: () =>
          push({
            kind: "success",
            message: next
              ? "Checkout wajib verifikasi email lagi"
              : "Checkout tanpa verifikasi email diizinkan",
          }),
        onError: (err) => {
          setRequireEmailVerification(!next);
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
      emptyMessage="Pengaturan toko belum tersedia"
      skeleton="list"
    >
      <form
        onSubmit={save}
        className="grid gap-4 border border-border bg-background p-4 sm:grid-cols-2"
      >
        <div className="sm:max-w-xs">
          <TogglePair
            value={deliveryEnabled}
            onChange={toggleDelivery}
            trueLabel="Aktif"
            falseLabel="Mati"
            label="Antar pesanan"
            disabled={updateMut.isPending}
          />
        </div>
        <div className="sm:max-w-xs">
          <TogglePair
            value={requireEmailVerification}
            onChange={toggleVerification}
            trueLabel="Wajib"
            falseLabel="Bebas"
            label="Verifikasi email buat checkout"
            disabled={updateMut.isPending}
          />
        </div>
        <p className="-mt-2 text-xs text-muted-foreground sm:col-span-2">
          Matikan antar pesanan kalau cuma melayani ambil di counter, atau
          longgarkan verifikasi email kalau pembeli kesulitan terima tautan
        </p>
        <div>
          <label className={LABEL} htmlFor="pengaturan-ttl">
            Pesanan hangus setelah (jam)
          </label>
          <Input
            id="pengaturan-ttl"
            className="rounded-none"
            inputMode="numeric"
            value={ttlHours}
            onChange={(event) => setTtlHours(event.target.value)}
            placeholder="24"
          />
          <p className="mt-1.5 text-xs text-muted-foreground">
            Pesanan belum dibayar yang lewat batas ini otomatis batal (isi
            1–720)
          </p>
        </div>
        <div>
          <label className={LABEL} htmlFor="pengaturan-reset">
            Tautan atur kata sandi berlaku (menit)
          </label>
          <Input
            id="pengaturan-reset"
            className="rounded-none"
            inputMode="numeric"
            value={resetMinutes}
            onChange={(event) => setResetMinutes(event.target.value)}
            placeholder="60"
          />
          <p className="mt-1.5 text-xs text-muted-foreground">
            Lewat batas ini tautannya tidak bisa dipakai lagi (isi 5–1440)
          </p>
        </div>
        <div>
          <label className={LABEL} htmlFor="pengaturan-pickup-lokasi">
            Lokasi pengambilan
          </label>
          <Input
            id="pengaturan-pickup-lokasi"
            className="rounded-none"
            maxLength={500}
            value={pickupLocation}
            onChange={(event) => setPickupLocation(event.target.value)}
            placeholder="Gedung A1 Fakultas Teknik UNESA, Ketintang"
          />
          <p className="mt-1.5 text-xs text-muted-foreground">
            Tampil di pesanan ambil di counter, kosongkan kalau ingin
            disembunyikan
          </p>
        </div>
        <div>
          <label className={LABEL} htmlFor="pengaturan-pickup-jam">
            Jam operasional pengambilan
          </label>
          <Input
            id="pengaturan-pickup-jam"
            className="rounded-none"
            maxLength={500}
            value={pickupHours}
            onChange={(event) => setPickupHours(event.target.value)}
            placeholder="Senin–Jumat 08.00–16.00 WIB"
          />
          <p className="mt-1.5 text-xs text-muted-foreground">
            Jam buka counter pengambilan, kosongkan kalau ingin disembunyikan
          </p>
        </div>
        <div className="sm:col-span-2">
          <Button
            type="submit"
            disabled={updateMut.isPending}
            className={BTN_VOLT}
          >
            {updateMut.isPending ? "Menyimpan…" : "Simpan pengaturan"}
          </Button>
        </div>
      </form>
    </QueryState>
  );
}
