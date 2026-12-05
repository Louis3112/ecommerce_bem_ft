import { useQuery } from "@tanstack/react-query";
import { api } from "../../fetch";
import { unwrap, type PathBody } from "../../envelope";
import type { components } from "../../schema";
import { adminKeys, useAdminMutation } from "./shared";

type CreateCategoryBody = PathBody<"/admin/categories", "post">;
type UpdateCategoryBody = PathBody<"/admin/categories/{id}", "patch">;
type CreateZoneBody = PathBody<"/admin/delivery-zones", "post">;
type UpdateZoneBody = PathBody<"/admin/delivery-zones/{id}", "patch">;
type CreateVoucherBody = PathBody<"/admin/vouchers", "post">;
type UpdateVoucherBody = PathBody<"/admin/vouchers/{id}", "patch">;
type SettingsBody = PathBody<"/admin/settings", "patch">;

type Category = components["schemas"]["CategoryDto"];
type DeliveryZone = components["schemas"]["DeliveryZoneDto"];
type Voucher = components["schemas"]["VoucherDto"];
type StoreSettings = components["schemas"]["StoreSettingsDto"];

export function useAdminCategories(enabled: boolean) {
  return useQuery({
    queryKey: adminKeys.categories,
    queryFn: () => unwrap<Category[]>(api.GET("/categories")),
    enabled,
    staleTime: 60_000,
  });
}

export function useCreateCategory() {
  return useAdminMutation((body: CreateCategoryBody) =>
    unwrap(api.POST("/admin/categories", { body })),
  );
}

export function useUpdateCategory(id: string) {
  return useAdminMutation((body: UpdateCategoryBody) =>
    unwrap(
      api.PATCH("/admin/categories/{id}", { params: { path: { id } }, body }),
    ),
  );
}

export function useDeleteCategory(id: string) {
  return useAdminMutation(async () => {
    const { error } = await api.DELETE("/admin/categories/{id}", {
      params: { path: { id } },
    });
    if (error) throw error;
  });
}

export function useAdminZones(enabled: boolean) {
  return useQuery({
    queryKey: adminKeys.zones,
    queryFn: () => unwrap<DeliveryZone[]>(api.GET("/admin/delivery-zones")),
    enabled,
    staleTime: 60_000,
  });
}

export function useCreateZone() {
  return useAdminMutation((body: CreateZoneBody) =>
    unwrap(api.POST("/admin/delivery-zones", { body })),
  );
}

export function useUpdateZone(id: string) {
  return useAdminMutation((body: UpdateZoneBody) =>
    unwrap(
      api.PATCH("/admin/delivery-zones/{id}", {
        params: { path: { id } },
        body,
      }),
    ),
  );
}

export function useDeleteZone(id: string) {
  return useAdminMutation(async () => {
    const { error } = await api.DELETE("/admin/delivery-zones/{id}", {
      params: { path: { id } },
    });
    if (error) throw error;
  });
}

export function useAdminVouchers(enabled: boolean) {
  return useQuery({
    queryKey: adminKeys.vouchers,
    queryFn: () => unwrap<Voucher[]>(api.GET("/admin/vouchers")),
    enabled,
    staleTime: 30_000,
  });
}

export function useCreateVoucher() {
  return useAdminMutation((body: CreateVoucherBody) =>
    unwrap(api.POST("/admin/vouchers", { body })),
  );
}

export function useUpdateVoucher(id: string) {
  return useAdminMutation((body: UpdateVoucherBody) =>
    unwrap(
      api.PATCH("/admin/vouchers/{id}", { params: { path: { id } }, body }),
    ),
  );
}

export function useDeleteVoucher(id: string) {
  return useAdminMutation(async () => {
    const { error } = await api.DELETE("/admin/vouchers/{id}", {
      params: { path: { id } },
    });
    if (error) throw error;
  });
}

export function useAdminSettings(enabled: boolean) {
  return useQuery({
    queryKey: adminKeys.settings,
    queryFn: () => unwrap<StoreSettings>(api.GET("/admin/settings")),
    enabled,
    staleTime: 60_000,
  });
}

export function useUpdateSettings() {
  return useAdminMutation((body: SettingsBody) =>
    unwrap(api.PATCH("/admin/settings", { body })),
  );
}

export function useUploadQris() {
  return useAdminMutation((file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return unwrap<StoreSettings>(
      api.POST("/admin/settings/qris", {
        body: formData as never,
      }),
    );
  });
}

export function useDeleteQris() {
  return useAdminMutation(() =>
    unwrap<StoreSettings>(api.DELETE("/admin/settings/qris")),
  );
}
