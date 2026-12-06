import { Download, FileSpreadsheet } from "lucide-react";
import { useState } from "react";
import {
  useDownloadOrderReport,
  useExportOrders,
  type ReportSaleType,
  type ReportScope,
} from "../../../lib/api/hooks";
import { friendlyError } from "../../../lib/errors";
import { cn } from "../../../lib/utils";
import { Dialog } from "../../ui/Dialog";
import { useToasts } from "../../ui/Toasts";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import {
  presetDateRange,
  validateReportRange,
  type ReportPresetId,
} from "./report-dates";

const LABEL =
  "mb-1.5 block text-[11px] font-bold tracking-[0.2em] text-muted-foreground uppercase";

const PRESETS: { id: ReportPresetId; label: string }[] = [
  { id: "this_month", label: "Bulan ini" },
  { id: "last_month", label: "Bulan lalu" },
  { id: "last_30_days", label: "30 hari terakhir" },
  { id: "this_year", label: "Tahun ini" },
];

const SCOPE_OPTIONS: {
  value: ReportScope;
  label: string;
  hint: string;
}[] = [
  {
    value: "paid_all",
    label: "Semua terbayar (LPJ / Omzet)",
    hint: "Sudah dibayar, diproses, dan selesai (dihitung dari tanggal bayar)",
  },
  {
    value: "completed",
    label: "Selesai saja",
    hint: "Khusus pesanan yang sudah diterima pembeli (berdasarkan tanggal bayar)",
  },
  {
    value: "pending_payment",
    label: "Menunggu bayar",
    hint: "Buat follow-up penagihan, belum termasuk omzet realisasi (tanggal pesan)",
  },
  {
    value: "all",
    label: "Semua status (audit log)",
    hint: "Sheet detail memuat semua status, tapi ringkasan omzet tetap khusus terbayar",
  },
];

const SALE_TYPE_OPTIONS: {
  value: "all" | ReportSaleType;
  label: string;
}[] = [
  { value: "all", label: "Semua" },
  { value: "ready_stock", label: "Ready Stock" },
  { value: "preorder", label: "Pre-Order" },
];

function reportErrorMessage(err: unknown): string {
  if (err instanceof Error) {
    const msg = err.message.toLowerCase();
    if (msg.includes("exceed") || msg.includes("366")) {
      return "Rentang laporan maksimal 366 hari";
    }
    if (msg.includes("on or after") || msg.includes("calendar date")) {
      return "Periode tanggal kurang tepat, coba cek tanggal mulai dan akhirnya ya";
    }
  }
  return friendlyError(err, {
    400: "Parameter laporan belum sesuai, cek periode tanggal lalu coba lagi",
    422: "Parameter laporan belum sesuai, cek periode tanggal lalu coba lagi",
  });
}

export function OrderReportDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { push } = useToasts();
  const initial = presetDateRange("this_month");
  const [startDate, setStartDate] = useState(initial.startDate);
  const [endDate, setEndDate] = useState(initial.endDate);
  const [activePreset, setActivePreset] = useState<ReportPresetId | null>(
    "this_month",
  );
  const [scope, setScope] = useState<ReportScope>("paid_all");
  const [saleType, setSaleType] = useState<"all" | ReportSaleType>("all");
  const [formError, setFormError] = useState<string | null>(null);

  const downloadXlsx = useDownloadOrderReport();
  const downloadCsv = useExportOrders();
  const busy = downloadXlsx.isPending || downloadCsv.isPending;

  const applyPreset = (preset: ReportPresetId) => {
    const next = presetDateRange(preset);
    setStartDate(next.startDate);
    setEndDate(next.endDate);
    setActivePreset(preset);
    setFormError(null);
  };

  const buildParams = () => {
    const err = validateReportRange(startDate, endDate);
    if (err) {
      setFormError(err);
      return null;
    }
    setFormError(null);
    return {
      startDate,
      endDate,
      scope,
      ...(saleType === "all" ? {} : { saleType }),
    };
  };

  const handleDownloadXlsx = () => {
    const params = buildParams();
    if (!params) return;
    downloadXlsx.mutate(params, {
      onSuccess: () => {
        push({
          kind: "success",
          message: "Laporan Excel (.xlsx) berhasil diunduh",
        });
        onClose();
      },
      onError: (err) =>
        push({ kind: "error", message: reportErrorMessage(err) }),
    });
  };

  const handleDownloadCsv = () => {
    const params = buildParams();
    if (!params) return;
    downloadCsv.mutate(params, {
      onSuccess: () => {
        push({
          kind: "success",
          message: "Data pesanan mentah (CSV) berhasil diunduh",
        });
        onClose();
      },
      onError: (err) =>
        push({ kind: "error", message: reportErrorMessage(err) }),
    });
  };

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!busy) onClose();
      }}
      eyebrow="Laporan"
      title="Buat Laporan Pemesanan"
      size="md"
    >
      <div className="flex flex-col gap-5">
        <div>
          <span className={LABEL}>Periode laporan</span>
          <div className="mb-3 flex flex-wrap gap-1.5">
            {PRESETS.map((preset) => {
              const active = activePreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={active}
                  disabled={busy}
                  onClick={() => applyPreset(preset.id)}
                  className={cn(
                    "border px-2.5 py-1 text-[11px] font-bold tracking-[0.12em] uppercase transition-colors disabled:opacity-50",
                    active
                      ? "border-volt bg-volt text-volt-foreground"
                      : "border-border text-muted-foreground hover:border-volt hover:text-volt",
                  )}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={LABEL} htmlFor="report-start-date">
                Dari tanggal
              </label>
              <Input
                id="report-start-date"
                type="date"
                disabled={busy}
                value={startDate}
                onChange={(event) => {
                  setStartDate(event.target.value);
                  setActivePreset(null);
                  setFormError(null);
                }}
                className="rounded-none scheme-dark"
              />
            </div>
            <div>
              <label className={LABEL} htmlFor="report-end-date">
                Sampai tanggal
              </label>
              <Input
                id="report-end-date"
                type="date"
                disabled={busy}
                value={endDate}
                onChange={(event) => {
                  setEndDate(event.target.value);
                  setActivePreset(null);
                  setFormError(null);
                }}
                className="rounded-none scheme-dark"
              />
            </div>
          </div>
        </div>

        <div>
          <span className={LABEL}>Tipe penjualan</span>
          <div className="grid grid-cols-3 gap-2">
            {SALE_TYPE_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                disabled={busy}
                onClick={() => setSaleType(option.value)}
                className={cn(
                  "border px-3 py-2 text-xs font-bold tracking-widest uppercase transition-colors",
                  saleType === option.value
                    ? "border-volt bg-volt text-volt-foreground"
                    : "border-border text-muted-foreground hover:text-foreground",
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className={LABEL}>Cakupan status pesanan</span>
          <div className="flex flex-col gap-2">
            {SCOPE_OPTIONS.map((option) => {
              const active = scope === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  disabled={busy}
                  onClick={() => setScope(option.value)}
                  className={cn(
                    "border p-3 text-left transition-colors",
                    active
                      ? "border-volt bg-volt/10"
                      : "border-border hover:border-muted-foreground",
                  )}
                >
                  <p className="text-xs font-bold tracking-[0.15em] uppercase">
                    {option.label}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {option.hint}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="border border-border bg-background p-3.5 text-xs text-muted-foreground">
          <p className="font-bold tracking-[0.15em] text-foreground uppercase">
            Isi file Excel (.xlsx)
          </p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4">
            <li>
              <strong className="text-foreground">Ringkasan Pemesanan:</strong>{" "}
              rekap item, tipe (Ready Stock / PO), jumlah pcs, harga satuan,
              potongan voucher, ongkir, total omzet, plus tanggal & nama
              pencetak otomatis
            </li>
            <li>
              <strong className="text-foreground">Rekap Varian:</strong> rincian
              warna, model, dan ukuran buat kebutuhan gudang atau konveksi
            </li>
            <li>
              <strong className="text-foreground">Detail Transaksi:</strong>{" "}
              daftar pesanan lengkap buat cek mutasi rekening
            </li>
          </ul>
        </div>

        {formError && (
          <p className="text-sm font-medium text-danger">{formError}</p>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={handleDownloadCsv}
            className="rounded-none text-xs font-bold tracking-widest uppercase"
          >
            <Download className="size-4" strokeWidth={2.5} />
            {downloadCsv.isPending ? "Mengunduh…" : "Unduh CSV"}
          </Button>
          <Button
            type="button"
            disabled={busy}
            onClick={handleDownloadXlsx}
            className="rounded-none bg-volt text-xs font-bold tracking-widest text-volt-foreground uppercase hover:bg-volt/90"
          >
            <FileSpreadsheet className="size-4" strokeWidth={2.5} />
            {downloadXlsx.isPending ? "Membuat Excel…" : "Unduh Excel (.xlsx)"}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
