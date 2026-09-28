import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { PathQuery } from "../../envelope";

export type AdminOrdersQuery = PathQuery<"/admin/orders">;
export type AdminProductsQuery = PathQuery<"/admin/products">;

export const adminKeys = {
  orders: (params?: AdminOrdersQuery) =>
    ["admin", "orders", params ?? {}] as const,
  order: (id: string) => ["admin", "orders", id] as const,
  users: ["admin", "users"] as const,
  products: (params?: AdminProductsQuery) =>
    ["admin", "products", params ?? {}] as const,
  product: (id: string) => ["admin", "products", id] as const,
  categories: ["admin", "categories"] as const,
  zones: ["admin", "delivery-zones"] as const,
  vouchers: ["admin", "vouchers"] as const,
  settings: ["admin", "settings"] as const,
};

export function useInvalidateAdmin() {
  const queryClient = useQueryClient();

  return () => {
    queryClient.invalidateQueries({ queryKey: ["admin"] });
  };
}

export function useAdminMutation<TBody, TResult>(
  fn: (body: TBody) => Promise<TResult>,
) {
  const invalidate = useInvalidateAdmin();
  return useMutation({
    mutationFn: fn,
    onSuccess: invalidate,
  });
}
