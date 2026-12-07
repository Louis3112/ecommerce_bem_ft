import type { components } from "../../../lib/api/schema";

export type OrderStatus = components["schemas"]["OrderSummaryDto"]["status"];
export type OrderSummary = components["schemas"]["OrderSummaryDto"];

export const STATUSES: { value: OrderStatus; label: string }[] = [
  { value: "pending_payment", label: "Menunggu pembayaran" },
  { value: "paid", label: "Sudah dibayar" },
  { value: "processing", label: "Diproses" },
  { value: "completed", label: "Selesai" },
  { value: "cancelled", label: "Dibatalkan" },
];

export const STATUS_LABELS: Record<OrderStatus, string> = {
  pending_payment: "Menunggu pembayaran",
  paid: "Sudah dibayar",
  processing: "Diproses",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

export function statusBadgeClass(status: OrderStatus): string {
  switch (status) {
    case "pending_payment":
      return "border-volt text-volt";
    case "paid":
    case "processing":
      return "border-volt bg-volt text-volt-foreground";
    case "completed":
      return "border-border text-muted-foreground";
    case "cancelled":
      return "border-destructive bg-destructive text-destructive-foreground";
  }
}
