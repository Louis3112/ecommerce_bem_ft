import { useQuery } from "@tanstack/react-query";
import { api } from "../../fetch";
import { unwrap, type PathBody } from "../../envelope";
import type { components } from "../../schema";
import { adminKeys, useAdminMutation } from "./shared";

type AdminUserList = components["schemas"]["ManagedUserDto"][];
type UpdateRoleBody = PathBody<"/admin/users/{id}/role", "patch">;

export function useAdminUsers(enabled: boolean) {
  return useQuery({
    queryKey: adminKeys.users,
    queryFn: () => unwrap<AdminUserList>(api.GET("/admin/users")),
    enabled,
    staleTime: 60_000,
  });
}

export function useUpdateUserRole(id: string) {
  return useAdminMutation((body: UpdateRoleBody) =>
    unwrap(
      api.PATCH("/admin/users/{id}/role", { params: { path: { id } }, body }),
    ),
  );
}

export function useDisableUser(id: string) {
  return useAdminMutation(() =>
    unwrap(api.POST("/admin/users/{id}/disable", { params: { path: { id } } })),
  );
}

export function useEnableUser(id: string) {
  return useAdminMutation(() =>
    unwrap(api.POST("/admin/users/{id}/enable", { params: { path: { id } } })),
  );
}

export function useDeleteUser(id: string) {
  return useAdminMutation(async () => {
    const { error } = await api.DELETE("/admin/users/{id}", {
      params: { path: { id } },
    });
    if (error) throw error;
  });
}
