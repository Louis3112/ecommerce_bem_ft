import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../fetch";
import { cartKeys } from "./cart";
import { unwrap, type MultipartBody, type PathBody } from "../envelope";
import type { components } from "../schema";

type OrderData = components["schemas"]["OrderDto"];
type OrderListData = components["schemas"]["OrderSummaryDto"][];
type CheckoutBody = PathBody<"/orders", "post">;
type CheckoutData = components["schemas"]["OrderDto"];
type CancelBody = PathBody<"/orders/{id}/cancel", "post">;

export const orderKeys = {
  list: ["orders"] as const,
  detail: (id: string) => ["orders", id] as const,
};

export function useOrders() {
  return useQuery({
    queryKey: orderKeys.list,
    queryFn: () => unwrap<OrderListData>(api.GET("/orders")),
    staleTime: 30_000,
  });
}

export function useOrder(id: string) {
  return useQuery({
    queryKey: orderKeys.detail(id),
    queryFn: () =>
      unwrap<OrderData>(api.GET("/orders/{id}", { params: { path: { id } } })),
    enabled: id.length > 0,
    staleTime: 30_000,
  });
}

export function useCheckout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: CheckoutBody & { idempotencyKey: string }) =>
      unwrap<CheckoutData>(
        api.POST("/orders", {
          body,
          params: { header: { "idempotency-key": body.idempotencyKey } },
        }),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cartKeys.all });
      queryClient.invalidateQueries({ queryKey: orderKeys.list });
    },
  });
}

export function useCancelOrder(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: CancelBody) =>
      unwrap<OrderData>(
        api.POST("/orders/{id}/cancel", {
          params: { path: { id } },
          body,
        }),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orderKeys.list });
      queryClient.invalidateQueries({ queryKey: orderKeys.detail(id) });
    },
  });
}

export function useUploadReceipt(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      return unwrap<OrderData>(
        api.POST("/orders/{id}/receipt", {
          params: { path: { id } },
          body: formData as unknown as MultipartBody<
            "/orders/{id}/receipt",
            "post"
          >,
        }),
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orderKeys.list });
      queryClient.invalidateQueries({ queryKey: orderKeys.detail(id) });
    },
  });
}
