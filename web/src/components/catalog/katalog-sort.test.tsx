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
    /<label\b[^>]*for="catalog-sort"[^>]*>Urutkan produk<\/label>/,
  );
  const selects = markup.match(
    /<select\b[^>]*id="catalog-sort"[^>]*>.*?<\/select>/g,
  );
  expect(selects).toHaveLength(1);
  const options = Array.from(
    (selects?.[0] ?? "").matchAll(/<option\b([^>]*)>([^<]*)<\/option>/g),
    ([, attributes, label]) => ({
      label,
      value: attributes.match(/\bvalue="([^"]*)"/)?.[1],
      selected: /\sselected(?:\s|=|$)/.test(attributes),
    }),
  );
  expect(options).toEqual([
    { label: "Terbaru", value: "newest", selected: true },
    { label: "Termurah", value: "price_asc", selected: false },
    { label: "Termahal", value: "price_desc", selected: false },
    { label: "Nama", value: "name", selected: false },
  ]);
  expect(useProducts).toHaveBeenCalledWith(
    expect.objectContaining({ sort: "newest" }),
  );
});
