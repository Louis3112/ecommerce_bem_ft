import type { components } from "../api/schema";

export type OrderStatus = components["schemas"]["OrderDto"]["status"];

const LABELS: Record<OrderStatus, string> = {
  pending_payment: "Waiting payment",
  paid: "Paid",
  processing: "Processing",
  completed: "Completed",
  cancelled: "Cancelled",
};

export function orderStatusLabel(status: OrderStatus): string {
  return LABELS[status];
}

export function isUnpaid(status: OrderStatus): boolean {
  return status === "pending_payment";
}

export function canCancel(status: OrderStatus): boolean {
  return status === "pending_payment";
}

export function canUploadReceipt(status: OrderStatus): boolean {
  return status === "pending_payment";
}
