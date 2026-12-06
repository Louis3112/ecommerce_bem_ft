import { useMutation } from "@tanstack/react-query";
import { useSession } from "../../../session/store";

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

export type ReportScope = "paid_all" | "completed" | "pending_payment" | "all";
export type ReportSaleType = "ready_stock" | "preorder";

export interface OrderReportParams {
  startDate: string;
  endDate: string;
  scope: ReportScope;
  saleType?: ReportSaleType;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function filenameFromDisposition(
  header: string | null,
  fallback: string,
): string {
  if (!header) return fallback;
  const match = /filename="([^"]+)"/i.exec(header);
  return match?.[1] ?? fallback;
}

async function fetchAuthorizedBlob(path: string): Promise<{
  blob: Blob;
  disposition: string | null;
}> {
  const token = useSession.getState().accessToken;
  const response = await fetch(`${API_BASE}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as {
      error?: { message?: string };
    } | null;
    throw new Error(body?.error?.message ?? "Gagal mengunduh laporan.");
  }

  return {
    blob: await response.blob(),
    disposition: response.headers.get("Content-Disposition"),
  };
}

/** Downloads the formatted 3-sheet Excel (.xlsx) report for the selected period and filters. */
export function useDownloadOrderReport() {
  return useMutation({
    mutationFn: async (params: OrderReportParams): Promise<void> => {
      const search = new URLSearchParams({
        startDate: params.startDate,
        endDate: params.endDate,
        scope: params.scope,
      });
      if (params.saleType) {
        search.set("saleType", params.saleType);
      }

      const { blob, disposition } = await fetchAuthorizedBlob(
        `/admin/orders/report?${search.toString()}`,
      );
      const fallback = `laporan-pemesanan-${params.startDate}_sd_${params.endDate}${params.saleType ? `-${params.saleType}` : ""}.xlsx`;
      triggerBlobDownload(blob, filenameFromDisposition(disposition, fallback));
    },
  });
}

/** Raw CSV export: accepts either a legacy status string or full period/scope/saleType parameters. */
export function useExportOrders() {
  return useMutation({
    mutationFn: async (input?: string | OrderReportParams): Promise<void> => {
      const search = new URLSearchParams();
      let fallback = "pesanan.csv";

      if (typeof input === "string" && input.length > 0) {
        search.set("status", input);
        fallback = `pesanan-${input}.csv`;
      } else if (input && typeof input === "object") {
        search.set("startDate", input.startDate);
        search.set("endDate", input.endDate);
        search.set("scope", input.scope);
        if (input.saleType) {
          search.set("saleType", input.saleType);
        }
        fallback = `pesanan-${input.startDate}_sd_${input.endDate}${input.saleType ? `-${input.saleType}` : ""}.csv`;
      }

      const qs = search.toString();
      const { blob } = await fetchAuthorizedBlob(
        `/admin/orders/export${qs ? `?${qs}` : ""}`,
      );
      triggerBlobDownload(blob, fallback);
    },
  });
}
