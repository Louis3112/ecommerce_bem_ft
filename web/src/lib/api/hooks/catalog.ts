import { useQuery } from "@tanstack/react-query";
import { api } from "../fetch";
import { unwrap, type PathQuery } from "../envelope";
import type { components } from "../schema";

type ProductListParams = PathQuery<"/products">;
type ProductListData = components["schemas"]["ProductSummaryDto"][];
type ProductDetailData = components["schemas"]["ProductDetailDto"];
type ZoneListData = components["schemas"]["DeliveryZoneDto"][];

export const catalogKeys = {
  list: (params?: ProductListParams) => ["products", params ?? {}] as const,
  detail: (slug: string) => ["products", slug] as const,
  zones: ["delivery-zones"] as const,
};

export function useProducts(params?: ProductListParams) {
  return useQuery({
    queryKey: catalogKeys.list(params),
    queryFn: () =>
      unwrap<ProductListData>(
        api.GET("/products", { params: { query: params } }),
      ),
    staleTime: 60_000,
  });
}

export function useProduct(slug: string) {
  return useQuery({
    queryKey: catalogKeys.detail(slug),
    queryFn: () =>
      unwrap<ProductDetailData>(
        api.GET("/products/{slug}", { params: { path: { slug } } }),
      ),
    enabled: slug.length > 0,
    staleTime: 60_000,
  });
}

export function useDeliveryZones() {
  return useQuery({
    queryKey: catalogKeys.zones,
    queryFn: () => unwrap<ZoneListData>(api.GET("/delivery-zones")),
    staleTime: 300_000,
  });
}
