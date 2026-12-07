import { useQuery } from "@tanstack/react-query";
import { api } from "../../fetch";
import { unwrap, type PathBody } from "../../envelope";
import type { components } from "../../schema";
import { adminKeys, useAdminMutation, type AdminOrdersQuery } from "./shared";

type AdminOrderItem = components["schemas"]["OrderSummaryDto"];
type AdminOrderList = AdminOrderItem[];
type AdminOrderDetail = components["schemas"]["OrderDto"];
type BulkProcessResult = components["schemas"]["BulkProcessOrdersResultDto"];
type UpdateStatusBody = PathBody<"/admin/orders/{id}/status", "patch">;
type VerifyPickupBody = PathBody<"/admin/orders/verify-pickup", "post">;

export function useAdminOrders(enabled: boolean, params?: AdminOrdersQuery) {
  return useQuery({
    queryKey: adminKeys.orders(params),
    queryFn: () =>
      unwrap<AdminOrderList>(
        api.GET("/admin/orders", { params: { query: params } }),
      ),
    enabled,
    staleTime: 30_000,
  });
}

export function useAdminOrder(id: string, enabled: boolean) {
  return useQuery({
    queryKey: adminKeys.order(id),
    queryFn: () =>
      unwrap<AdminOrderDetail>(
        api.GET("/admin/orders/{id}", { params: { path: { id } } }),
      ),
    enabled: enabled && id.length > 0,
    staleTime: 15_000,
  });
}

export function useConfirmPayment(id: string) {
  return useAdminMutation(() =>
    unwrap(
      api.POST("/admin/orders/{id}/confirm-payment", {
        params: { path: { id } },
      }),
    ),
  );
}

export function useUpdateOrderStatus(id: string) {
  return useAdminMutation((body: UpdateStatusBody) =>
    unwrap(
      api.PATCH("/admin/orders/{id}/status", {
        params: { path: { id } },
        body,
      }),
    ),
  );
}

export function useCancelOrderAdmin(id: string) {
  return useAdminMutation((body: { reason: string }) =>
    unwrap(
      api.POST("/admin/orders/{id}/cancel", { params: { path: { id } }, body }),
    ),
  );
}

export function useVerifyPickup() {
  return useAdminMutation((body: VerifyPickupBody) =>
    unwrap(api.POST("/admin/orders/verify-pickup", { body })),
  );
}

export function useProcessAllPaidOrders() {
  return useAdminMutation(() =>
    unwrap<BulkProcessResult>(api.POST("/admin/orders/process-all-paid")),
  );
}
