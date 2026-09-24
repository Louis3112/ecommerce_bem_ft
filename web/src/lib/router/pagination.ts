import { getRouteApi } from "@tanstack/react-router";
import type { RegisteredRouter, RouteIds } from "@tanstack/react-router";

const DEFAULT_PAGE = 1;
const DEFAULT_PER_PAGE = 20;

export interface PaginationSearch {
  page?: number;
  perPage?: number;
}

export function paginationSearch(
  search: Record<string, unknown>,
): Required<PaginationSearch> {
  const page =
    typeof search.page === "number" && search.page >= 1
      ? Math.floor(search.page)
      : DEFAULT_PAGE;
  const perPage =
    typeof search.perPage === "number" &&
    search.perPage >= 1 &&
    search.perPage <= 100
      ? Math.floor(search.perPage)
      : DEFAULT_PER_PAGE;

  return { page, perPage };
}

export function usePagination(
  routeId: RouteIds<RegisteredRouter["routeTree"]>,
) {
  const routeApi = getRouteApi(routeId);
  const search = routeApi.useSearch();
  const navigate = routeApi.useNavigate();

  const { page, perPage } = paginationSearch(search as Record<string, unknown>);

  const setPage = (next: number) =>
    navigate({ search: (prev) => ({ ...prev, page: next }) });

  return { page, perPage, setPage };
}
