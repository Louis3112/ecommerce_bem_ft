import { createFileRoute } from "@tanstack/react-router";
import { requireAuth } from "../lib/auth/guard";

export const Route = createFileRoute("/orders")({
  beforeLoad: () => requireAuth("/orders"),
  component: OrdersPage,
});

function OrdersPage() {
  return (
    <div>
      <h1 className="text-2xl font-semibold">Orders</h1>
      <p className="mt-2 text-sm text-zinc-600">
        Order history lands here, backed by useOrders and useOrder.
      </p>
    </div>
  );
}
