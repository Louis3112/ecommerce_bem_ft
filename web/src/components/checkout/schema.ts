import { z } from "zod";

export const checkoutSchema = z
  .object({
    shippingMethod: z.enum(["pickup", "delivery"]),
    deliveryZoneId: z.string().optional(),
    recipientName: z.string().optional(),
    recipientPhone: z.string().optional(),
    address: z.string().optional(),
    note: z.string().max(500).optional(),
    voucherCode: z.string().max(64).optional(),
  })
  .superRefine((values, ctx) => {
    if (values.shippingMethod !== "delivery") {
      return;
    }
    if (!values.deliveryZoneId) {
      ctx.addIssue({
        code: "custom",
        path: ["deliveryZoneId"],
        message: "Pilih zona pengiriman",
      });
    }
    if (!values.recipientName || values.recipientName.length < 2) {
      ctx.addIssue({
        code: "custom",
        path: ["recipientName"],
        message: "Nama penerima wajib diisi",
      });
    }
    if (!values.recipientPhone || values.recipientPhone.length < 8) {
      ctx.addIssue({
        code: "custom",
        path: ["recipientPhone"],
        message: "Nomor HP wajib diisi",
      });
    }
    if (!values.address || values.address.length < 10) {
      ctx.addIssue({
        code: "custom",
        path: ["address"],
        message: "Alamat lengkap wajib diisi",
      });
    }
  });

export type CheckoutValues = z.infer<typeof checkoutSchema>;
