import { useMemo } from "react";
import { useQueries } from "@tanstack/react-query";
import { api } from "../api/fetch";
import { unwrap } from "../api/envelope";
import { catalogKeys } from "../api/hooks/catalog";
import type { components } from "../api/schema";
import { useGuestCart } from "./guestCart";

type ProductDetailData = components["schemas"]["ProductDetailDto"];
type CartItemDto = components["schemas"]["CartItemDto"];
type CartDto = components["schemas"]["CartDto"];

/**
 * Resolve a guest cart (localStorage) into the same CartDto shape the backend
 * returns, by re-fetching each product's variants from the catalog. Price and
 * stock come from live data, so they never go stale the way an add-time snapshot
 * would. Display metadata (name, image, size, color) comes from the snapshot
 * taken at add-time.
 */
export function useGuestResolvedCart() {
  const items = useGuestCart((state) => state.items);
  const lines = useMemo(() => Object.values(items), [items]);

  const slugs = useMemo(
    () => [...new Set(lines.map((line) => line.productSlug))],
    [lines],
  );

  const productQueries = useQueries({
    queries: slugs.map((slug) => ({
      queryKey: catalogKeys.detail(slug),
      queryFn: () =>
        unwrap<ProductDetailData>(
          api.GET("/products/{slug}", { params: { path: { slug } } }),
        ),
      staleTime: 60_000,
    })),
  });

  const isLoading = productQueries.some((q) => q.isLoading);
  const isError = productQueries.some((q) => q.isError);
  const error = productQueries.find((q) => q.isError)?.error ?? null;
  const refetch = () =>
    Promise.all(productQueries.map((q) => q.refetch())).then(() => undefined);

  const cart = useMemo<CartDto>(() => {
    const productsBySlug = new Map<string, ProductDetailData>();
    slugs.forEach((slug, index) => {
      const data = productQueries[index]?.data;
      if (data) productsBySlug.set(slug, data);
    });

    const resolvedItems: CartItemDto[] = lines.map((line) => {
      const product = productsBySlug.get(line.productSlug);
      const variants = Array.isArray(product?.variants) ? product.variants : [];
      const variant = variants.find((v) => v.id === line.variantId);

      const unitPrice = variant?.price ?? product?.basePrice ?? 0;
      const stock = variant?.stock ?? 0;
      const saleType = product?.saleType ?? "ready_stock";
      const available =
        saleType === "preorder"
          ? Boolean(product?.preorderOpen && variant)
          : (variant?.available ?? false) && stock >= line.quantity;

      return {
        variantId: line.variantId,
        sku: variant?.sku ?? line.sku,
        productName: product?.name ?? line.productName,
        productSlug: line.productSlug,
        size: (line.size ?? null) as CartItemDto["size"],
        color: (line.color ?? null) as CartItemDto["color"],
        model: (variant?.model ?? line.model ?? null) as CartItemDto["model"],
        imageUrl: (line.imageUrl ?? null) as CartItemDto["imageUrl"],
        quantity: line.quantity,
        unitPrice,
        lineTotal: unitPrice * line.quantity,
        stock,
        available,
        saleType,
        preorderEndsAt: product?.preorderEndsAt ?? null,
        preorderNote: product?.preorderNote ?? null,
      };
    });

    const subtotal = resolvedItems.reduce((sum, i) => sum + i.lineTotal, 0);
    const itemCount = resolvedItems.reduce((sum, i) => sum + i.quantity, 0);
    const hasMixedSaleTypes =
      new Set(resolvedItems.map((i) => i.saleType)).size > 1;

    return {
      items: resolvedItems,
      subtotal,
      itemCount,
      hasUnavailableItems: resolvedItems.some((i) => !i.available),
      hasMixedSaleTypes,
    };
  }, [lines, slugs, productQueries]);

  return { data: cart, isLoading, isError, error, refetch };
}
