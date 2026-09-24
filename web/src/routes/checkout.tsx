import { createFileRoute } from "@tanstack/react-router";
import { requireAuth } from "../lib/auth/guard";

export const Route = createFileRoute("/checkout")({
  beforeLoad: () => requireAuth("/checkout"),
  component: CheckoutPage,
});

function CheckoutPage() {
  return (
    <div>
      <h1 className="text-2xl font-semibold">Checkout</h1>
      <p className="mt-2 text-sm text-zinc-600">
        Delivery details and payment method land here, submitted through
        useCheckout with a fresh idempotency key per attempt.
      </p>
    </div>
  );
}
