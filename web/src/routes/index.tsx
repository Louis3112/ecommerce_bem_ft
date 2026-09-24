import { createFileRoute } from "@tanstack/react-router";
import { useProducts } from "../lib/api/hooks";
import { QueryState } from "../components/ui/QueryState";
import { formatIDR } from "../lib/format";
import { paginationSearch } from "../lib/router/pagination";

export const Route = createFileRoute("/")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { page?: number; perPage?: number } => ({
    page: typeof search.page === "number" ? search.page : undefined,
    perPage: typeof search.perPage === "number" ? search.perPage : undefined,
  }),
  component: CatalogPage,
});

function CatalogPage() {
  const search = Route.useSearch();
  const { page, perPage } = paginationSearch(search);
  const { data, isLoading, isError, refetch } = useProducts({ page, perPage });

  return (
    <div>
      <h1 className="text-2xl font-semibold">Catalog</h1>
      <QueryState
        isLoading={isLoading}
        isError={isError}
        isEmpty={!data || data.length === 0}
        onRetry={() => void refetch()}
        emptyMessage="No products yet."
      >
        <ul className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3">
          {(data ?? []).map((product) => (
            <li
              key={product.id}
              className="rounded-lg border border-zinc-200 p-4"
            >
              <p className="font-medium">{product.name}</p>
              <p className="mt-1 text-sm text-zinc-600">
                {formatIDR(product.priceFrom)}
              </p>
            </li>
          ))}
        </ul>
      </QueryState>
    </div>
  );
}
