import { useMemo, useState, type FormEvent } from "react";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { QueryState } from "../../ui/QueryState";
import { useToasts } from "../../ui/Toasts";
import {
  useAdminZones,
  useCreateZone,
  useDeleteZone,
  useUpdateZone,
} from "../../../lib/api/hooks";
import { friendlyError } from "../../../lib/errors";
import { formatIDR } from "../../../lib/format";
import { useRupiahInput } from "../../../lib/rupiah-input";
import {
  ActiveBadge,
  BTN_OUTLINE,
  BTN_VOLT,
  LABEL,
  TogglePair,
  parseIntText,
  type DeliveryZone,
} from "./shared";

const ZONE_NAME_TAKEN = "Nama zona ini sudah dipakai. Pakai nama lain.";
const ZONE_GONE = "Zona ini sudah tidak ada. Muat ulang daftarnya.";

function zoneSaveError(err: unknown): string {
  return friendlyError(err, { 409: ZONE_NAME_TAKEN });
}

function zoneDeleteError(err: unknown): string {
  return friendlyError(err, { 404: ZONE_GONE });
}

function ZoneRow({ zone }: { zone: DeliveryZone }) {
  const { push } = useToasts();
  const updateMut = useUpdateZone(zone.id);
  const deleteMut = useDeleteZone(zone.id);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(zone.name);
  const fee = useRupiahInput(String(zone.fee));
  const [sortText, setSortText] = useState(String(zone.sortOrder));
  const [isActive, setIsActive] = useState(zone.isActive);

  const remove = () => {
    if (
      !window.confirm(
        `Hapus zona "${zone.name}"? Tindakan ini tidak bisa dibatalkan.`,
      )
    ) {
      return;
    }
    deleteMut.mutate(undefined, {
      onSuccess: () =>
        push({ kind: "success", message: `Zona ${zone.name} dihapus.` }),
      onError: (err) => push({ kind: "error", message: zoneDeleteError(err) }),
    });
  };

  const dirty =
    name !== zone.name ||
    fee.raw !== String(zone.fee) ||
    sortText !== String(zone.sortOrder) ||
    isActive !== zone.isActive;

  const toggleActive = () => {
    const next = !zone.isActive;
    updateMut.mutate(
      {
        name: zone.name,
        fee: zone.fee,
        isActive: next,
        sortOrder: zone.sortOrder,
      },
      {
        onSuccess: () => {
          setIsActive(next);
          push({
            kind: "success",
            message: next
              ? `Zona ${zone.name} aktif lagi.`
              : `Zona ${zone.name} dimatikan.`,
          });
        },
        onError: (err) => push({ kind: "error", message: zoneSaveError(err) }),
      },
    );
  };

  const cancel = () => {
    setName(zone.name);
    fee.reset(String(zone.fee));
    setSortText(String(zone.sortOrder));
    setIsActive(zone.isActive);
    setEditing(false);
  };

  const save = () => {
    const cleanName = name.trim();
    if (cleanName.length === 0) {
      push({ kind: "error", message: "Nama zona tidak boleh kosong." });
      return;
    }
    const feeValue = parseIntText(fee.raw);
    if (feeValue === null) {
      push({
        kind: "error",
        message: "Ongkos harus angka rupiah 0 atau lebih.",
      });
      return;
    }
    const sortOrder = parseIntText(sortText);
    if (sortOrder === null) {
      push({ kind: "error", message: "Urutan harus angka 0 atau lebih." });
      return;
    }
    updateMut.mutate(
      { name: cleanName, fee: feeValue, isActive, sortOrder },
      {
        onSuccess: () => {
          setEditing(false);
          push({
            kind: "success",
            message: `Zona ${cleanName} diperbarui.`,
          });
        },
        onError: (err) => push({ kind: "error", message: zoneSaveError(err) }),
      },
    );
  };

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 border border-border bg-background px-4 py-3">
      <div className="min-w-0 flex-1">
        {editing ? (
          <div className="grid gap-3 sm:grid-cols-[1fr_140px_110px]">
            <div>
              <label className={LABEL} htmlFor={`zona-nama-${zone.id}`}>
                Nama zona
              </label>
              <Input
                id={`zona-nama-${zone.id}`}
                className="rounded-none"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            <div>
              <label className={LABEL} htmlFor={`zona-ongkos-${zone.id}`}>
                Ongkos (Rp)
              </label>
              <Input
                id={`zona-ongkos-${zone.id}`}
                className="rounded-none"
                inputMode="numeric"
                value={fee.display}
                onChange={(event) => fee.onChange(event.target.value)}
              />
            </div>
            <div>
              <label className={LABEL} htmlFor={`zona-urutan-${zone.id}`}>
                Urutan
              </label>
              <Input
                id={`zona-urutan-${zone.id}`}
                className="rounded-none"
                inputMode="numeric"
                value={sortText}
                onChange={(event) => setSortText(event.target.value)}
              />
            </div>
          </div>
        ) : (
          <>
            <p className="truncate text-sm font-bold">{zone.name}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {formatIDR(zone.fee)} · Urutan {zone.sortOrder}
            </p>
          </>
        )}
      </div>
      {editing ? (
        <div className="w-40">
          <TogglePair
            value={isActive}
            onChange={setIsActive}
            trueLabel="Aktif"
            falseLabel="Mati"
            label="Status"
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={toggleActive}
          disabled={updateMut.isPending}
          title={
            zone.isActive
              ? "Klik untuk mematikan zona ini"
              : "Klik untuk mengaktifkan zona ini"
          }
          className="transition-opacity hover:opacity-70 disabled:opacity-50"
        >
          <ActiveBadge active={zone.isActive} />
        </button>
      )}
      <div className="flex gap-2">
        {editing ? (
          <>
            <Button
              type="button"
              size="sm"
              disabled={updateMut.isPending || !dirty}
              onClick={save}
              className={BTN_VOLT}
            >
              {updateMut.isPending ? "Menyimpan…" : "Simpan"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={cancel}
              className={BTN_OUTLINE}
            >
              Batal
            </Button>
          </>
        ) : (
          <>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setEditing(true)}
              className={BTN_OUTLINE}
            >
              Ubah
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={remove}
              disabled={deleteMut.isPending}
              className={`${BTN_OUTLINE} text-danger hover:text-danger`}
            >
              {deleteMut.isPending ? "Menghapus…" : "Hapus"}
            </Button>
          </>
        )}
      </div>
    </li>
  );
}

export function ZoneSection({ isAdmin }: { isAdmin: boolean }) {
  const { push } = useToasts();
  const { data, isLoading, isError, error, refetch } = useAdminZones(isAdmin);
  const createMut = useCreateZone();
  const [name, setName] = useState("");
  const fee = useRupiahInput("");
  const [sortText, setSortText] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const zones = useMemo(
    () => [...(data ?? [])].sort((a, b) => a.sortOrder - b.sortOrder),
    [data],
  );

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanName = name.trim();
    if (cleanName.length === 0) {
      setFormError("Isi nama zona dulu.");
      return;
    }
    const feeValue = parseIntText(fee.raw);
    if (feeValue === null) {
      setFormError("Ongkos harus angka rupiah 0 atau lebih.");
      return;
    }
    const trimmedSort = sortText.trim();
    const sortOrder = trimmedSort === "" ? null : parseIntText(trimmedSort);
    if (trimmedSort !== "" && sortOrder === null) {
      setFormError("Urutan harus angka 0 atau lebih.");
      return;
    }
    setFormError(null);
    createMut.mutate(
      {
        name: cleanName,
        fee: feeValue,
        isActive,
        ...(sortOrder === null ? {} : { sortOrder }),
      },
      {
        onSuccess: () => {
          setName("");
          fee.reset("");
          setSortText("");
          setIsActive(true);
          push({ kind: "success", message: `Zona ${cleanName} tersimpan.` });
        },
        onError: (err) => push({ kind: "error", message: zoneSaveError(err) }),
      },
    );
  };

  return (
    <div>
      <form
        onSubmit={submit}
        className="grid gap-4 border border-border bg-background p-4 sm:grid-cols-[1fr_150px_110px_1fr_auto] sm:items-end"
      >
        <div>
          <label className={LABEL} htmlFor="zona-baru-nama">
            Nama zona baru
          </label>
          <Input
            id="zona-baru-nama"
            className="rounded-none"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Dalam kampus"
          />
        </div>
        <div>
          <label className={LABEL} htmlFor="zona-baru-ongkos">
            Ongkos (Rp)
          </label>
          <Input
            id="zona-baru-ongkos"
            className="rounded-none"
            inputMode="numeric"
            value={fee.display}
            onChange={(event) => fee.onChange(event.target.value)}
            placeholder="5.000"
          />
        </div>
        <div>
          <label className={LABEL} htmlFor="zona-baru-urutan">
            Urutan
          </label>
          <Input
            id="zona-baru-urutan"
            className="rounded-none"
            inputMode="numeric"
            value={sortText}
            onChange={(event) => setSortText(event.target.value)}
            placeholder="Opsional"
          />
        </div>
        <TogglePair
          value={isActive}
          onChange={setIsActive}
          trueLabel="Aktif"
          falseLabel="Mati"
          label="Status awal"
        />
        <Button
          type="submit"
          disabled={createMut.isPending}
          className={BTN_VOLT}
        >
          {createMut.isPending ? "Menyimpan…" : "Tambah"}
        </Button>
      </form>
      {formError && <p className="mt-2 text-sm text-danger">{formError}</p>}

      <QueryState
        isLoading={isLoading}
        isError={isError}
        error={error}
        isEmpty={zones.length === 0}
        onRetry={() => void refetch()}
        emptyMessage="Belum ada zona pengiriman."
        skeleton="list"
      >
        <ul className="mt-4 flex flex-col gap-2">
          {zones.map((zone) => (
            <ZoneRow key={zone.id} zone={zone} />
          ))}
        </ul>
      </QueryState>
    </div>
  );
}
