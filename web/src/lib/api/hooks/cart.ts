import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../fetch";
import { unwrap, type PathBody } from "../envelope";
import type { components } from "../schema";

type CartData = components["schemas"]["CartDto"];
type AddItemBody = PathBody<"/cart/items", "post">;
type UpdateItemBody = PathBody<"/cart/items/{variantId}", "patch">;

export const cartKeys = {
  all: ["cart"] as const,
};

export function useCart(enabled: boolean) {
  return useQuery({
    queryKey: cartKeys.all,
    queryFn: () => unwrap<CartData>(api.GET("/cart")),
    enabled,
    staleTime: 0,
  });
}

function invalidateCart(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: cartKeys.all });
}

export function useAddItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: AddItemBody) =>
      unwrap<CartData>(api.POST("/cart/items", { body })),
    onSuccess: () => invalidateCart(queryClient),
  });
}

export function useUpdateItem(variantId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: UpdateItemBody) =>
      unwrap<CartData>(
        api.PATCH("/cart/items/{variantId}", {
          params: { path: { variantId } },
          body,
        }),
      ),
    onSuccess: () => invalidateCart(queryClient),
  });
}

export function useRemoveItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variantId: string) =>
      unwrap<CartData>(
        api.DELETE("/cart/items/{variantId}", {
          params: { path: { variantId } },
        }),
      ),
    onSuccess: () => invalidateCart(queryClient),
  });
}

export function useClearCart() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => api.DELETE("/cart").then(() => undefined as void),
    onSuccess: () => invalidateCart(queryClient),
  });
}
