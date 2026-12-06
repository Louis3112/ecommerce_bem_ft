import { useMemo, useState, type FormEvent } from "react";
import { Button } from "../../ui/button";
import { confirmAction } from "../../ui/confirm";
import { Input } from "../../ui/input";
import { QueryState } from "../../ui/QueryState";
import { useToasts } from "../../ui/Toasts";
import {
  useAdminVouchers,
  useCreateVoucher,
  useDeleteVoucher,
  useUpdateVoucher,
} from "../../../lib/api/hooks";
import { friendlyError } from "../../../lib/errors";
import { formatIDR } from "../../../lib/format";
import { cn } from "../../../lib/utils";
import {
  BTN_VOLT,
  LABEL,
  asNumber,
  parseIntText,
  type Voucher,
} from "./shared";

const VOUCHER_CODE_TAKEN = "Kode voucher ini sudah dipakai";
const VOUCHER_GONE = "Voucher ini sudah tidak ada, coba muat ulang daftarnya";

function voucherCreateError(err: unknown): string {
  return friendlyError(err, { 500: VOUCHER_CODE_TAKEN });
}

function voucherToggleError(err: unknown): string {
  return friendlyError(err, { 404: VOUCHER_GONE });
}

function voucherDeleteError(err: unknown): string {
  return friendlyError(err, { 404: VOUCHER_GONE });
}

function discountLabel(voucher: Voucher): string {
  const percent = asNumber(voucher.percentOff);
  if (percent !== null) {
    return `${percent}%`;
  }
  const amount = asNumber(voucher.amountOff);
  if (amount !== null) {
    return formatIDR(amount);
  }
  return "—";
}

function usageLabel(voucher: Voucher): string {
  const max = asNumber(voucher.maxUses);
  if (max === null) {
    return `${voucher.usedCount} kali dipakai`;
  }
  return `${voucher.usedCount}/${max} terpakai`;
}

function VoucherRow({ voucher }: { voucher: Voucher }) {
  const { push } = useToasts();
  const updateMut = useUpdateVoucher(voucher.id);
  const deleteMut = useDeleteVoucher(voucher.id);

  const toggle = () => {
    updateMut.mutate(
      { isActive: !voucher.isActive },
      {
        onSuccess: () =>
          push({
            kind: "success",
            message: voucher.isActive
              ? `Voucher ${voucher.code} dinonaktifkan`
              : `Voucher ${voucher.code} diaktifkan`,
          }),
        onError: (err) =>
          push({ kind: "error", message: voucherToggleError(err) }),
      },
    );
  };

  const remove = async () => {
    const ok = await confirmAction({
      title: `Hapus voucher ${voucher.code}?`,
      message: "Tindakan ini tidak bisa dibatalkan",
      confirmLabel: "Ya, hapus voucher",
    });
    if (!ok) {
      return;
    }
    deleteMut.mutate(undefined, {
      onSuccess: () =>
        push({
          kind: "success",
          message: `Voucher ${voucher.code} dihapus`,
        }),
      onError: (err) =>
        push({ kind: "error", message: voucherDeleteError(err) }),
    });
  };

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 border border-border bg-background px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="font-mono text-sm font-bold">{voucher.code}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Potongan {discountLabel(voucher)} · Minimal{" "}
          {formatIDR(voucher.minSubtotal)} · {usageLabel(voucher)}
        </p>
      </div>
      <button
        type="button"
        onClick={toggle}
        disabled={updateMut.isPending || deleteMut.isPending}
        className={cn(
          "rounded-none border px-3 py-1 text-[10px] font-bold tracking-[0.15em] uppercase transition-colors disabled:cursor-wait disabled:opacity-60",
          voucher.isActive
            ? "border-volt bg-volt text-volt-foreground hover:bg-volt/90"
            : "border-border text-muted-foreground hover:border-volt hover:text-foreground",
        )}
      >
        {updateMut.isPending
          ? "Menyimpan…"
          : voucher.isActive
            ? "Aktif"
            : "Nonaktif"}
      </button>
      <button
        type="button"
        onClick={remove}
        disabled={deleteMut.isPending || updateMut.isPending}
        className={cn(
          "rounded-none border border-border px-3 py-1 text-[10px] font-bold tracking-[0.15em] uppercase transition-colors disabled:cursor-wait disabled:opacity-60",
          "text-danger hover:border-danger",
        )}
      >
        {deleteMut.isPending ? "Menghapus…" : "Hapus"}
      </button>
    </li>
  );
}

export function VoucherSection({ isAdmin }: { isAdmin: boolean }) {
  const { push } = useToasts();
  const { data, isLoading, isError, error, refetch } =
    useAdminVouchers(isAdmin);
  const createMut = useCreateVoucher();
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"persen" | "nominal">(
    "persen",
  );
  const [discountText, setDiscountText] = useState("");
  const [minSubtotalText, setMinSubtotalText] = useState("0");
  const [maxUsesText, setMaxUsesText] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const vouchers = useMemo(() => data ?? [], [data]);

  const toIso = (raw: string): string | null => {
    if (raw.trim() === "") {
      return null;
    }
    const time = new Date(raw).getTime();
    if (Number.isNaN(time)) {
      return null;
    }
    return new Date(raw).toISOString();
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalized = code.trim().toUpperCase();
    if (!/^[A-Za-z0-9_-]{3,32}$/.test(normalized)) {
      setFormError(
        "Kode 3–32 karakter, khusus huruf, angka, strip, dan garis bawah",
      );
      return;
    }
    const discount = parseIntText(discountText);
    if (discount === null || discount < 1) {
      setFormError("Besaran potongan harus angka lebih dari 0");
      return;
    }
    if (discountType === "persen" && discount > 100) {
      setFormError("Potongan persen maksimal 100");
      return;
    }
    const minSubtotal = parseIntText(minSubtotalText);
    if (minSubtotal === null) {
      setFormError("Belanja minimal harus angka 0 atau lebih");
      return;
    }
    const trimmedMax = maxUsesText.trim();
    const maxUses = trimmedMax === "" ? null : parseIntText(trimmedMax);
    if (trimmedMax !== "" && (maxUses === null || maxUses < 1)) {
      setFormError("Batas pakai harus angka 1 atau lebih, atau kosongkan");
      return;
    }
    const startsAtIso = toIso(startsAt);
    if (startsAt.trim() !== "" && startsAtIso === null) {
      setFormError("Tanggal mulai tidak valid");
      return;
    }
    const endsAtIso = toIso(endsAt);
    if (endsAt.trim() !== "" && endsAtIso === null) {
      setFormError("Tanggal berakhir tidak valid");
      return;
    }
    if (
      startsAtIso !== null &&
      endsAtIso !== null &&
      endsAtIso <= startsAtIso
    ) {
      setFormError("Tanggal berakhir harus setelah tanggal mulai");
      return;
    }
    setFormError(null);
    createMut.mutate(
      {
        code: normalized,
        minSubtotal,
        ...(discountType === "persen"
          ? { percentOff: discount }
          : { amountOff: discount }),
        ...(maxUses === null ? {} : { maxUses }),
        ...(startsAtIso === null ? {} : { startsAt: startsAtIso }),
        ...(endsAtIso === null ? {} : { endsAt: endsAtIso }),
      },
      {
        onSuccess: () => {
          setCode("");
          setDiscountText("");
          setMinSubtotalText("0");
          setMaxUsesText("");
          setStartsAt("");
          setEndsAt("");
          push({
            kind: "success",
            message: `Voucher ${normalized} tersimpan`,
          });
        },
        onError: (err) =>
          push({ kind: "error", message: voucherCreateError(err) }),
      },
    );
  };

  return (
    <div>
      <form
        onSubmit={submit}
        className="grid gap-4 border border-border bg-background p-4 sm:grid-cols-2"
      >
        <div>
          <label className={LABEL} htmlFor="voucher-kode">
            Kode voucher
          </label>
          <Input
            id="voucher-kode"
            className="rounded-none font-mono uppercase"
            value={code}
            onChange={(event) => setCode(event.target.value.toUpperCase())}
            placeholder="HEMAT10"
            autoComplete="off"
          />
        </div>
        <div>
          <span className={LABEL}>Jenis potongan</span>
          <div className="flex gap-2">
            {(
              [
                { option: "persen", label: "Persen (%)" },
                { option: "nominal", label: "Nominal (Rp)" },
              ] as const
            ).map(({ option, label: optionLabel }) => (
              <button
                key={option}
                type="button"
                onClick={() => setDiscountType(option)}
                className={cn(
                  "flex-1 border px-3 py-2 text-xs font-bold tracking-widest uppercase transition-colors",
                  discountType === option
                    ? "border-volt bg-volt text-volt-foreground"
                    : "border-border text-muted-foreground hover:text-foreground",
                )}
              >
                {optionLabel}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className={LABEL} htmlFor="voucher-besaran">
            {discountType === "persen"
              ? "Besar persen (1–100)"
              : "Besar nominal (Rp)"}
          </label>
          <Input
            id="voucher-besaran"
            className="rounded-none"
            inputMode="numeric"
            value={discountText}
            onChange={(event) => setDiscountText(event.target.value)}
            placeholder={discountType === "persen" ? "10" : "15000"}
          />
        </div>
        <div>
          <label className={LABEL} htmlFor="voucher-minimal">
            Belanja minimal (Rp)
          </label>
          <Input
            id="voucher-minimal"
            className="rounded-none"
            inputMode="numeric"
            value={minSubtotalText}
            onChange={(event) => setMinSubtotalText(event.target.value)}
            placeholder="0"
          />
        </div>
        <div>
          <label className={LABEL} htmlFor="voucher-batas">
            Batas pakai (opsional)
          </label>
          <Input
            id="voucher-batas"
            className="rounded-none"
            inputMode="numeric"
            value={maxUsesText}
            onChange={(event) => setMaxUsesText(event.target.value)}
            placeholder="Tanpa batas"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={LABEL} htmlFor="voucher-mulai">
              Mulai (opsional)
            </label>
            <Input
              id="voucher-mulai"
              type="datetime-local"
              className="rounded-none"
              value={startsAt}
              onChange={(event) => setStartsAt(event.target.value)}
            />
          </div>
          <div>
            <label className={LABEL} htmlFor="voucher-berakhir">
              Berakhir (opsional)
            </label>
            <Input
              id="voucher-berakhir"
              type="datetime-local"
              className="rounded-none"
              value={endsAt}
              onChange={(event) => setEndsAt(event.target.value)}
            />
          </div>
        </div>
        <div className="sm:col-span-2">
          <Button
            type="submit"
            disabled={createMut.isPending}
            className={BTN_VOLT}
          >
            {createMut.isPending ? "Menyimpan…" : "Buat voucher"}
          </Button>
        </div>
      </form>
      {formError && <p className="mt-2 text-sm text-danger">{formError}</p>}

      <QueryState
        isLoading={isLoading}
        isError={isError}
        error={error}
        isEmpty={vouchers.length === 0}
        onRetry={() => void refetch()}
        emptyMessage="Belum ada voucher"
        skeleton="list"
      >
        <ul className="mt-4 flex flex-col gap-2">
          {vouchers.map((voucher) => (
            <VoucherRow key={voucher.id} voucher={voucher} />
          ))}
        </ul>
      </QueryState>
    </div>
  );
}
