import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { requireAuth } from "../lib/auth/guard";
import {
  useCart,
  useCheckout,
  useDeliveryZones,
  useMe,
  usePaymentProviders,
  useStoreStatus,
} from "../lib/api/hooks";
import { useSession } from "../lib/session/store";
import { ApiError } from "../lib/api/client";
import { friendlyError } from "../lib/errors";
import { applyFormError } from "../lib/forms";
import { QueryState } from "../components/ui/QueryState";
import { PageContainer } from "../components/ui/PageContainer";
import { Field } from "../components/forms/Field";
import { formatIDR } from "../lib/format";
import { cn } from "../lib/utils";
import {
  checkoutSchema,
  type CheckoutValues,
} from "../components/checkout/schema";
import { PaymentChooser } from "../components/checkout/payment-chooser";
import { VerificationBanner } from "../components/checkout/verification-banner";
import { OrderSummary } from "../components/checkout/order-summary";

export const Route = createFileRoute("/checkout")({
  beforeLoad: () => requireAuth("/checkout"),
  component: CheckoutPage,
});

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const inputClass =
  "w-full border border-input bg-card px-4 py-2.5 text-sm text-card-foreground outline-none placeholder:text-placeholder focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30";

function checkoutItemsMessage(err: unknown): string {
  const base = friendlyError(err, {
    409: "Ada barang di keranjang yang berubah, coba cek lagi ya",
  });
  if (err instanceof ApiError && err.details.length > 0) {
    const skus = [
      ...new Set(
        err.details
          .map((detail) => detail.field)
          .filter((sku) => sku.length > 0),
      ),
    ].slice(0, 3);
    if (skus.length === 0) {
      return base;
    }
    const more = err.details.length > skus.length ? ", …" : "";
    const message = `${base} (${skus.join(", ")}${more})`;
    return message.length > 120 ? base : message;
  }
  return base;
}

function CheckoutPage() {
  const navigate = useNavigate();
  const { refreshToken } = useSession();
  const {
    data: cart,
    isLoading,
    isError,
    error,
    refetch,
  } = useCart(!!refreshToken);
  const { data: zones } = useDeliveryZones();
  const { data: me } = useMe(!!refreshToken);
  const emailUnverified =
    me && "emailVerified" in me && me.emailVerified === false;
  const myEmail = me && "email" in me ? String(me.email) : "";
  const checkout = useCheckout();
  const { data: providersData } = usePaymentProviders();
  const providers = providersData?.providers ?? ["manual"];
  const { data: storeStatus } = useStoreStatus();
  const deliveryOn = storeStatus?.deliveryEnabled !== false;
  const verificationOn = storeStatus?.requireEmailVerification !== false;
  const [paymentMethod, setPaymentMethod] = useState<string | null>(null);
  const [checkoutPaused, setCheckoutPaused] = useState(false);

  useEffect(() => {
    if (providers.length === 1) {
      const only = providers[0];
      if (only && paymentMethod !== only) {
        setPaymentMethod(only);
      }
    }
  }, [providers, paymentMethod]);

  const form = useForm<CheckoutValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { shippingMethod: "pickup" },
  });
  const shippingMethod = form.watch("shippingMethod");

  useEffect(() => {
    if (!deliveryOn && shippingMethod !== "pickup") {
      form.setValue("shippingMethod", "pickup");
    }
  }, [deliveryOn, shippingMethod, form]);

  const activeZones = (zones ?? []).filter((zone) => zone.isActive);
  const selectedZone = activeZones.find(
    (zone) => zone.id === form.watch("deliveryZoneId"),
  );
  const subtotal = typeof cart?.subtotal === "number" ? cart.subtotal : 0;
  const shippingFee =
    shippingMethod === "delivery" ? (selectedZone?.fee ?? 0) : 0;
  const total = subtotal + shippingFee;

  const onSubmit = form.handleSubmit((values) => {
    const voucherCode = values.voucherCode?.trim().toUpperCase();
    if (!paymentMethod) {
      form.setError("root", { message: "Pilih cara bayar dulu ya" });
      return;
    }
    checkout.mutate(
      {
        ...values,
        voucherCode: voucherCode ? voucherCode : undefined,
        paymentMethod,
        idempotencyKey: crypto.randomUUID(),
      },
      {
        onSuccess: (order) => {
          const action = order.paymentAction;
          const link =
            action !== null &&
            typeof action === "object" &&
            typeof action.paymentLink === "string"
              ? action.paymentLink
              : null;
          if (link !== null && /^https?:\/\//.test(link)) {
            window.location.href = link;
            return;
          }
          void navigate({ to: "/orders", search: { open: order.id } });
        },
        onError: (err) => {
          if (err instanceof ApiError && err.status === 503) {
            const backend = err.message ?? "";
            if (backend.includes("Payment gateway")) {
              form.setError("root", {
                message: friendlyError(err, {
                  503: "Pembayaran otomatis lagi bermasalah, coba transfer manual dulu ya",
                }),
              });
              return;
            }
            setCheckoutPaused(true);
            return;
          }
          if (err instanceof ApiError) {
            const backend = err.message ?? "";
            if (err.status === 409 && backend.includes("Your cart is empty")) {
              form.setError("root", {
                message: friendlyError(err, {
                  409: "Keranjangmu masih kosong, yuk pilih barang dulu",
                }),
              });
              return;
            }
            if (
              err.status === 409 &&
              backend.includes("cannot be combined in one order")
            ) {
              form.setError("root", {
                message: friendlyError(err, {
                  409: "Barang Ready Stock dan Pre-Order tidak bisa digabung dalam satu pesanan, pisahkan di keranjang dulu ya",
                }),
              });
              return;
            }
            if (
              err.status === 409 &&
              backend.includes("Some items in the cart are no longer available")
            ) {
              form.setError("root", { message: checkoutItemsMessage(err) });
              return;
            }
            if (
              err.status === 400 &&
              backend.includes(
                "That delivery zone does not exist or is not active",
              )
            ) {
              form.setError("root", {
                message: friendlyError(err, {
                  400: "Zona pengirimannya berubah, pilih ulang ya",
                }),
              });
              return;
            }
            if (
              err.status === 400 &&
              backend.includes("Payment method") &&
              backend.includes("is not available")
            ) {
              form.setError("root", {
                message: friendlyError(err, {
                  400: "Cara bayar itu lagi tidak aktif, pilih yang lain ya",
                }),
              });
              return;
            }
            if (
              err.status === 400 &&
              backend.includes("Delivery is turned off")
            ) {
              form.setError("root", {
                message: friendlyError(err, {
                  400: "Pengiriman lagi tutup, pilih ambil di counter dulu ya",
                }),
              });
              return;
            }
          }
          if (
            voucherCode &&
            err instanceof ApiError &&
            (err.status === 404 || err.status === 409)
          ) {
            form.setError("voucherCode", {
              message:
                err.status === 404
                  ? "Kode voucher tidak ditemukan, coba cek lagi ya"
                  : "Voucher ini lagi tidak bisa dipakai, coba kode lain ya",
            });
            return;
          }
          applyFormError(
            form,
            err,
            new Set([
              "shippingMethod",
              "deliveryZoneId",
              "recipientName",
              "recipientPhone",
              "address",
              "note",
              "voucherCode",
            ]),
            {
              403: "Emailmu belum terverifikasi, cek inbox buat tautannya lalu coba lagi ya",
            },
          );
        },
      },
    );
  });

  const items =
    cart && "items" in cart && Array.isArray(cart.items) ? cart.items : [];

  return (
    <PageContainer>
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: EASE }}
      >
        <p className="text-xs font-bold tracking-[0.3em] text-volt uppercase">
          Checkout
        </p>
        <h1 className="mt-2 font-display text-4xl tracking-wide uppercase md:text-6xl">
          Terakhir Nih
        </h1>
      </motion.div>

      <QueryState
        isLoading={isLoading}
        isError={isError}
        error={error}
        isEmpty={items.length === 0}
        onRetry={() => void refetch()}
        emptyMessage="Keranjang masih kosong, belum bisa checkout"
      >
        {cart?.hasMixedSaleTypes && (
          <div className="mt-10 border border-destructive bg-destructive p-5 text-destructive-foreground">
            <p className="text-sm font-bold">
              Ready Stock dan Pre-Order harus dipisah
            </p>
            <p className="mt-1 text-sm">
              Keranjangmu masih mencampur barang Ready Stock dan Pre-Order,{" "}
              <Link
                to="/cart"
                className="font-bold underline underline-offset-4"
              >
                kembali ke keranjang
              </Link>{" "}
              untuk memisahkannya dulu ya
            </p>
          </div>
        )}
        {checkoutPaused && (
          <div className="mt-10 border border-volt/50 bg-volt/10 p-5">
            <p className="text-sm font-bold text-foreground">
              Checkout lagi dijeda sebentar
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Toko lagi tutup pemesanan sementara, tapi tenang keranjangmu aman,
              coba lagi nanti ya
            </p>
          </div>
        )}
        <VerificationBanner
          emailUnverified={emailUnverified}
          verificationOn={verificationOn}
          myEmail={myEmail}
        />
        <form
          onSubmit={onSubmit}
          className="mt-10 grid gap-10 lg:grid-cols-[1fr_320px]"
        >
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1, ease: EASE }}
            className="flex flex-col gap-6"
          >
            <div>
              <p className="text-xs font-bold tracking-[0.2em] text-muted-foreground uppercase">
                Cara penerimaan
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {(
                  [
                    ["pickup", "Ambil di counter", "Gratis"],
                    ...(deliveryOn
                      ? [["delivery", "Diantar", "Sesuai zona"] as const]
                      : []),
                  ] as const
                ).map(([value, label, hint]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => form.setValue("shippingMethod", value)}
                    className={cn(
                      "border p-4 text-left transition-colors",
                      shippingMethod === value
                        ? "border-volt bg-volt/10"
                        : "border-border hover:border-muted-foreground",
                    )}
                  >
                    <p className="font-display tracking-wide uppercase">
                      {label}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
                  </button>
                ))}
              </div>
              {!deliveryOn && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Pengiriman lagi tutup sementara, jadi semua pesanan diambil di
                  counter dulu ya
                </p>
              )}
            </div>

            {shippingMethod === "delivery" && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                transition={{ duration: 0.4, ease: EASE }}
                className="flex flex-col gap-4 overflow-hidden"
              >
                <Field
                  label="Zona pengiriman"
                  error={form.formState.errors.deliveryZoneId?.message}
                >
                  <select
                    className={inputClass}
                    {...form.register("deliveryZoneId")}
                  >
                    <option value="">Pilih zona…</option>
                    {activeZones.map((zone) => (
                      <option key={zone.id} value={zone.id}>
                        {zone.name} — {formatIDR(zone.fee)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field
                  label="Nama penerima"
                  error={form.formState.errors.recipientName?.message}
                >
                  <input
                    autoComplete="name"
                    className={inputClass}
                    {...form.register("recipientName")}
                  />
                </Field>
                <Field
                  label="Nomor HP"
                  error={form.formState.errors.recipientPhone?.message}
                >
                  <input
                    type="tel"
                    autoComplete="tel"
                    className={inputClass}
                    {...form.register("recipientPhone")}
                  />
                </Field>
                <Field
                  label="Alamat lengkap"
                  error={form.formState.errors.address?.message}
                >
                  <textarea
                    rows={3}
                    className={inputClass}
                    {...form.register("address")}
                  />
                </Field>
              </motion.div>
            )}

            <Field
              label="Catatan (opsional)"
              error={form.formState.errors.note?.message}
            >
              <textarea
                rows={2}
                placeholder="Contoh: ambil setelah jam 14.00"
                className={inputClass}
                {...form.register("note")}
              />
            </Field>

            <Field
              label="Kode voucher (opsional)"
              error={form.formState.errors.voucherCode?.message}
            >
              <input
                autoComplete="off"
                placeholder="Contoh: HEMAT10"
                className={cn(inputClass, "uppercase")}
                {...form.register("voucherCode")}
              />
            </Field>

            <PaymentChooser
              providers={providers}
              paymentMethod={paymentMethod}
              setPaymentMethod={setPaymentMethod}
            />

            {form.formState.errors.root && (
              <p className="border border-destructive bg-destructive px-4 py-3 text-sm font-bold text-destructive-foreground">
                {form.formState.errors.root.message}
              </p>
            )}
          </motion.div>

          <OrderSummary
            items={items}
            subtotal={subtotal}
            shippingMethod={shippingMethod}
            shippingFee={shippingFee}
            total={total}
            isPending={checkout.isPending}
            submitDisabled={
              checkout.isPending ||
              checkoutPaused ||
              cart?.hasMixedSaleTypes === true ||
              cart?.hasUnavailableItems === true ||
              (emailUnverified === true && verificationOn)
            }
            ease={EASE}
          />
        </form>
      </QueryState>
    </PageContainer>
  );
}
