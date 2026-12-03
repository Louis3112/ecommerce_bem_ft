import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { Route } from "../../routes/katalog";
import { useProducts } from "../../lib/api/hooks";

vi.mock("../../lib/api/hooks", () => ({
  useCategories: () => ({ data: [] }),
  useProducts: vi.fn(() => ({ data: [], isLoading: false, isError: false })),
}));

afterEach(() => vi.restoreAllMocks());

it("marks only the default sort button and requests newest products", async () => {
  vi.spyOn(Route, "useSearch").mockReturnValue({});
  vi.spyOn(Route, "useNavigate").mockReturnValue(vi.fn());
  const Catalog = Route.options.component;
  expect(Catalog).toBeDefined();
  if (!Catalog) return;
  await Catalog.preload?.();

  const markup = renderToStaticMarkup(<Catalog />);
  const group = markup.match(
    /<div[^>]*role="group"[^>]*aria-label="Urutan produk"[^>]*>(.*?)<\/div>/,
  )?.[1];
  expect(group).toBeDefined();
  const buttons = group?.match(/<button\b.*?<\/button>/g) ?? [];
  expect(buttons).toHaveLength(4);
  expect(
    buttons.filter((button) => button.includes('aria-pressed="false"')),
  ).toHaveLength(3);
  const active = buttons.filter((button) =>
    button.includes('aria-pressed="true"'),
  );
  expect(active).toHaveLength(1);
  expect(active[0]).toMatch(/Terbaru<\/button>$/);
  expect(active[0]).toMatch(/aria-hidden="true"[^>]*><svg[^>]*lucide-check/);
  expect(buttons.filter((button) => button.includes("<svg"))).toEqual(active);
  expect(useProducts).toHaveBeenCalledWith(
    expect.objectContaining({ sort: "newest" }),
  );
});
