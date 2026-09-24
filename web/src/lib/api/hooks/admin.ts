import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../fetch";
import { unwrap } from "../envelope";
import type { components } from "../schema";

type AdminOrderItem = components["schemas"]["OrderSummaryDto"];
type AdminOrderList = AdminOrderItem[];
type AdminUserList = components["schemas"]["ManagedUserDto"][];

export const adminKeys = {
  orders: ["admin", "orders"] as const,
  users: ["admin", "users"] as const,
};

export function useAdminOrders(enabled: boolean) {
  return useQuery({
    queryKey: adminKeys.orders,
    queryFn: () => unwrap<AdminOrderList>(api.GET("/admin/orders")),
    enabled,
    staleTime: 30_000,
  });
}

export function useAdminUsers(enabled: boolean) {
  return useQuery({
    queryKey: adminKeys.users,
    queryFn: () => unwrap<AdminUserList>(api.GET("/admin/users")),
    enabled,
    staleTime: 60_000,
  });
}

export function useInvalidateAdmin() {
  const queryClient = useQueryClient();

  return () => {
    queryClient.invalidateQueries({ queryKey: ["admin"] });
  };
}
