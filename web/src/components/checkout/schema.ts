import { z } from "zod";

export const checkoutSchema = z.object({
  note: z.string().max(500).optional(),
  voucherCode: z.string().max(64).optional(),
});

export type CheckoutValues = z.infer<typeof checkoutSchema>;
