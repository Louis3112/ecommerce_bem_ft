import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../fetch";
import { unwrap, type PathBody } from "../../envelope";
import type { components } from "../../schema";
import { adminKeys, useAdminMutation, type AdminProductsQuery } from "./shared";

type ProductDetail = components["schemas"]["ProductDetailDto"];
type ProductSummary = components["schemas"]["ProductSummaryDto"];
type CreateProductBody = PathBody<"/admin/products", "post">;
type UpdateProductBody = PathBody<"/admin/products/{id}", "patch">;
type ReorderProductsBody = PathBody<"/admin/products/reorder", "patch">;
type CreateVariantBody = PathBody<"/admin/products/{id}/variants", "post">;
type UpdateVariantBody = PathBody<
  "/admin/products/{id}/variants/{variantId}",
  "patch"
>;
type ReorderVariantsBody = PathBody<
  "/admin/products/{id}/variants/reorder",
  "patch"
>;
type BulkSaveProductBody = PathBody<"/admin/products/{id}/bulk", "patch">;
type CreateImageBody = PathBody<"/admin/products/{id}/images", "post">;
type UpdateImageBody = PathBody<
  "/admin/products/{id}/images/{imageId}",
  "patch"
>;

export function useAdminProducts(
  enabled: boolean,
  params?: AdminProductsQuery,
) {
  return useQuery({
    queryKey: adminKeys.products(params),
    queryFn: () =>
      unwrap<ProductSummary[]>(
        api.GET("/admin/products", { params: { query: params } }),
      ),
    enabled,
    staleTime: 30_000,
  });
}

export function useAdminProduct(id: string, enabled: boolean) {
  return useQuery({
    queryKey: adminKeys.product(id),
    queryFn: () =>
      unwrap<ProductDetail>(
        api.GET("/admin/products/{id}", { params: { path: { id } } }),
      ),
    enabled: enabled && id.length > 0,
    staleTime: 15_000,
  });
}

export function useCreateProduct() {
  return useAdminMutation((body: CreateProductBody) =>
    unwrap<ProductDetail>(api.POST("/admin/products", { body })),
  );
}

export function useUpdateProduct(id: string) {
  return useAdminMutation((body: UpdateProductBody) =>
    unwrap<ProductDetail>(
      api.PATCH("/admin/products/{id}", { params: { path: { id } }, body }),
    ),
  );
}

export function useSaveProductBulk(id: string) {
  return useAdminMutation((body: BulkSaveProductBody) =>
    unwrap<ProductDetail>(
      api.PATCH("/admin/products/{id}/bulk", {
        params: { path: { id } },
        body,
      }),
    ),
  );
}

export function useReorderProducts(listParams?: AdminProductsQuery) {
  const queryClient = useQueryClient();
  const listKey = adminKeys.products(listParams);

  return useMutation({
    mutationFn: async (body: ReorderProductsBody) => {
      const { error } = await api.PATCH("/admin/products/reorder", { body });
      if (error) throw error;
    },
    onMutate: async (body) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueryData<ProductSummary[]>(listKey);
      if (previous) {
        const byId = new Map(previous.map((item) => [item.id, item]));
        const next: ProductSummary[] = [];
        const seen = new Set<string>();
        for (const id of body.productIds) {
          const item = byId.get(id);
          if (item && !seen.has(id)) {
            next.push({ ...item, position: next.length });
            seen.add(id);
          }
        }
        for (const item of previous) {
          if (!seen.has(item.id)) {
            next.push({ ...item, position: next.length });
          }
        }
        queryClient.setQueryData<ProductSummary[]>(listKey, next);
      }
      return { previous };
    },
    onError: (_err, _body, context) => {
      if (context?.previous) {
        queryClient.setQueryData(listKey, context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["admin"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });
}

export function useCreateVariant(productId: string) {
  return useAdminMutation((body: CreateVariantBody) =>
    unwrap(
      api.POST("/admin/products/{id}/variants", {
        params: { path: { id: productId } },
        body,
      }),
    ),
  );
}

export function useUpdateVariant(productId: string, variantId: string) {
  return useAdminMutation((body: UpdateVariantBody) =>
    unwrap(
      api.PATCH("/admin/products/{id}/variants/{variantId}", {
        params: { path: { id: productId, variantId } },
        body,
      }),
    ),
  );
}

export function useReorderVariants(productId: string) {
  return useAdminMutation((body: ReorderVariantsBody) =>
    unwrap<ProductDetail>(
      api.PATCH("/admin/products/{id}/variants/reorder", {
        params: { path: { id: productId } },
        body,
      }),
    ),
  );
}

export function useDeleteVariant(productId: string, variantId: string) {
  return useAdminMutation(async () => {
    const { error } = await api.DELETE(
      "/admin/products/{id}/variants/{variantId}",
      { params: { path: { id: productId, variantId } } },
    );
    if (error) throw error;
  });
}

export function useUploadProductImage(productId: string) {
  return useAdminMutation((formData: FormData) =>
    unwrap<ProductDetail>(
      api.POST("/admin/products/{id}/images/upload", {
        params: { path: { id: productId } },
        body: formData as never,
      }),
    ),
  );
}

export function useCreateProductImage(productId: string) {
  return useAdminMutation((body: CreateImageBody) =>
    unwrap<ProductDetail>(
      api.POST("/admin/products/{id}/images", {
        params: { path: { id: productId } },
        body,
      }),
    ),
  );
}

export function useUpdateProductImage(productId: string, imageId: string) {
  return useAdminMutation((body: UpdateImageBody) =>
    unwrap<ProductDetail>(
      api.PATCH("/admin/products/{id}/images/{imageId}", {
        params: { path: { id: productId, imageId } },
        body,
      }),
    ),
  );
}

export function useDeleteProductImage(productId: string, imageId: string) {
  return useAdminMutation(async () => {
    const { error } = await api.DELETE(
      "/admin/products/{id}/images/{imageId}",
      { params: { path: { id: productId, imageId } } },
    );
    if (error) throw error;
  });
}
