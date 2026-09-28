import { useQuery } from "@tanstack/react-query";
import { api } from "../fetch";
import { unwrap } from "../envelope";
import type { components } from "../schema";

type CategoryList = components["schemas"]["CategoryDto"][];

export const categoryKeys = {
  all: ["categories"] as const,
};

export function useCategories() {
  return useQuery({
    queryKey: categoryKeys.all,
    queryFn: () => unwrap<CategoryList>(api.GET("/categories")),
    staleTime: 300_000,
  });
}
