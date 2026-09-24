import { createFileRoute } from "@tanstack/react-router";
import { requireAuth } from "../lib/auth/guard";

export const Route = createFileRoute("/cart")({
  beforeLoad: () => requireAuth("/cart"),
  component: CartPage,
});

function CartPage() {
  return (
    <div>
      <h1 className="text-2xl font-semibold">Cart</h1>
      <p className="mt-2 text-sm text-zinc-600">
        Cart lines land here, using the same useCart and mutation hooks as the
        header.
      </p>
    </div>
  );
}
