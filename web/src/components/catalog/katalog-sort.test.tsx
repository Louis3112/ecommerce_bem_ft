import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { Route } from "../../routes/katalog";
import { useProducts } from "../../lib/api/hooks";

vi.mock("../../lib/api/hooks", () => ({
  useCategories: () => ({ data: [] }),
  useProducts: vi.fn(() => ({ data: [], isLoading: false, isError: false })),
}));

afterEach(() => vi.restoreAllMocks());

it("renders the labeled sort select and requests newest products", async () => {
  vi.spyOn(Route, "useSearch").mockReturnValue({});
  vi.spyOn(Route, "useNavigate").mockReturnValue(vi.fn());
  const Catalog = Route.options.component;
  expect(Catalog).toBeDefined();
  if (!Catalog) return;
  await Catalog.preload?.();

  const markup = renderToStaticMarkup(<Catalog />);
  expect(markup).toMatch(
    /<label\b[^>]*for="catalog-sort"[^>]*class="sr-only"[^>]*>Urutkan produk<\/label>/,
  );
  expect(markup).toMatch(
    /<svg\b[^>]*lucide-arrow-down-up[^>]*aria-hidden="true"/,
  );
  const triggers = markup.match(
    /<button\b[^>]*id="catalog-sort"[^>]*>.*?<\/button>/g,
  );
  expect(triggers).toHaveLength(1);
  expect(triggers?.[0]).toContain('role="combobox"');
  expect(triggers?.[0]).toContain('aria-expanded="false"');
  expect(triggers?.[0]).toContain(">Terbaru</span>");
  expect(useProducts).toHaveBeenCalledWith(
    expect.objectContaining({ sort: "newest" }),
  );
});
