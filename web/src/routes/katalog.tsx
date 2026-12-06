import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDownUp, ArrowRight, Check, ChevronDown } from "lucide-react";
import { Select } from "radix-ui";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useCategories, useProducts } from "../lib/api/hooks";
import { QueryState } from "../components/ui/QueryState";
import { PageContainer } from "../components/ui/PageContainer";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { imageUrl } from "../lib/api/images";
import { formatDateTime, formatIDR } from "../lib/format";
import { cn } from "../lib/utils";

export const Route = createFileRoute("/katalog")({
  validateSearch: (search: Record<string, unknown>): { category?: string } => ({
    category: typeof search.category === "string" ? search.category : undefined,
  }),
  component: KatalogPage,
});

const SORTS = [
  { value: "newest", label: "Terbaru" },
  { value: "position", label: "Urutan Toko" },
  { value: "price_asc", label: "Termurah" },
  { value: "price_desc", label: "Termahal" },
  { value: "name", label: "Nama" },
] as const;

type SortValue = (typeof SORTS)[number]["value"];

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function KatalogPage() {
  const { category } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [sort, setSort] = useState<SortValue>("newest");
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedQuery(query), 300);
    return () => clearTimeout(timeout);
  }, [query]);

  const { data: categories } = useCategories();
  const { data, isLoading, isError, error, refetch } = useProducts({
    category,
    search: debouncedQuery || undefined,
    sort,
  });

  const setCategory = (slug: string | undefined) =>
    navigate({ search: slug ? { category: slug } : {} });

  return (
    <section className="bg-secondary text-secondary-foreground">
      <PageContainer>
        <motion.div
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: EASE }}
          className="flex flex-wrap items-end justify-between gap-4"
        >
          <div>
            <p className="text-xs font-bold tracking-[0.3em] text-destructive uppercase">
              Katalog
            </p>
            <h1 className="mt-2 font-display text-4xl tracking-wide uppercase md:text-6xl">
              Semua Barang
            </h1>
          </div>
          <p className="max-w-xs text-sm text-ink">
            Harga sudah termasuk semua biaya, dan stok baru berkurang setelah
            pembayaran dikonfirmasi
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1, ease: EASE }}
          className="mt-10 flex flex-col gap-4 md:flex-row md:items-center"
        >
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari hoodie, kaos…"
            className="w-full border border-input bg-card px-4 py-2.5 text-sm text-card-foreground outline-none placeholder:text-placeholder focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 md:max-w-xs"
          />
          <div className="flex min-w-0 flex-1 flex-wrap gap-2">
            <Button
              variant={category ? "outline" : "default"}
              size="sm"
              onClick={() => setCategory(undefined)}
            >
              Semua
            </Button>
            {(categories ?? []).map((item) => (
              <Button
                key={item.slug}
                variant={category === item.slug ? "default" : "outline"}
                size="sm"
                onClick={() => setCategory(item.slug)}
              >
                {item.name}
              </Button>
            ))}
          </div>
          <div className="w-full md:ml-auto md:w-auto md:shrink-0">
            <label htmlFor="catalog-sort" className="sr-only">
              Urutkan produk
            </label>
            <Select.Root
              value={sort}
              onValueChange={(value) => {
                const option = SORTS.find((item) => item.value === value);
                if (option) setSort(option.value);
              }}
            >
              <Select.Trigger
                id="catalog-sort"
                className="flex min-h-11 w-full items-center gap-2 border border-border bg-secondary px-3 text-sm text-secondary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-background focus-visible:outline-solid"
              >
                <ArrowDownUp aria-hidden="true" className="size-4 shrink-0" />
                <Select.Value>
                  {SORTS.find((option) => option.value === sort)?.label}
                </Select.Value>
                <Select.Icon asChild>
                  <ChevronDown className="ml-auto size-4 shrink-0" />
                </Select.Icon>
              </Select.Trigger>
              <Select.Portal>
                <Select.Content
                  position="popper"
                  align="end"
                  sideOffset={4}
                  className="z-50 w-(--radix-select-trigger-width) border border-border bg-secondary text-sm text-secondary-foreground"
                >
                  <Select.Viewport className="max-h-(--radix-select-content-available-height)">
                    <Select.Group>
                      {SORTS.map((option) => (
                        <Select.Item
                          key={option.value}
                          value={option.value}
                          className="relative flex min-h-11 cursor-pointer items-center py-2 pr-3 pl-9 outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
                        >
                          <Select.ItemIndicator className="absolute left-3">
                            <Check aria-hidden="true" className="size-4" />
                          </Select.ItemIndicator>
                          <Select.ItemText>{option.label}</Select.ItemText>
                        </Select.Item>
                      ))}
                    </Select.Group>
                  </Select.Viewport>
                </Select.Content>
              </Select.Portal>
            </Select.Root>
          </div>
        </motion.div>

        <QueryState
          isLoading={isLoading}
          isError={isError}
          error={error}
          isEmpty={!data || data.length === 0}
          onRetry={() => void refetch()}
          emptyMessage="Belum ada produk di kategori ini"
          skeleton="cards"
        >
          <ol className="mt-14 flex flex-col gap-20">
            {(data ?? []).map((product, index) => {
              const src = imageUrl(
                typeof product.primaryImageUrl === "string"
                  ? product.primaryImageUrl
                  : undefined,
              );
              const flip = index % 2 === 1;

              return (
                <motion.li
                  key={product.id}
                  initial={{ opacity: 0, y: 48 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-60px" }}
                  transition={{ duration: 0.7, ease: EASE }}
                >
                  <Link
                    to="/products/$slug"
                    params={{ slug: product.slug }}
                    className="group grid gap-6 md:grid-cols-2 md:gap-12"
                  >
                    <div
                      className={cn(
                        "relative overflow-hidden bg-muted",
                        flip && "md:order-2",
                      )}
                    >
                      {src ? (
                        <img
                          src={src}
                          alt={product.name}
                          loading="lazy"
                          className="aspect-[4/3] w-full object-contain transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                        />
                      ) : (
                        <div className="flex aspect-[4/3] w-full items-center justify-center text-sm text-ink">
                          Foto menyusul
                        </div>
                      )}
                      {product.saleType === "preorder" ? (
                        product.preorderOpen ? (
                          <span className="absolute top-3 left-3 bg-volt px-3 py-1 text-[10px] font-bold tracking-[0.2em] text-volt-foreground uppercase">
                            Pre-Order
                          </span>
                        ) : (
                          <span className="absolute top-3 left-3 bg-destructive px-3 py-1 text-[10px] font-bold tracking-[0.2em] text-destructive-foreground uppercase">
                            PO Ditutup
                          </span>
                        )
                      ) : (
                        !product.inStock && (
                          <span className="absolute top-3 left-3 bg-destructive px-3 py-1 text-[10px] font-bold tracking-[0.2em] text-destructive-foreground uppercase">
                            Habis
                          </span>
                        )
                      )}
                      <span className="absolute right-0 bottom-0 inline-flex translate-y-full items-center gap-1.5 bg-volt px-4 py-2 text-xs font-bold tracking-widest text-volt-foreground uppercase transition-transform duration-300 group-hover:translate-y-0">
                        Lihat detail
                        <ArrowRight className="size-3.5" strokeWidth={2.5} />
                      </span>
                    </div>
                    <div className="flex flex-col justify-center">
                      <p className="text-sm font-bold tracking-[0.2em] text-ink uppercase">
                        {String(index + 1).padStart(2, "0")} /{" "}
                        {typeof product.categoryName === "string"
                          ? product.categoryName
                          : "Merchandise"}
                      </p>
                      <h3 className="mt-3 font-display text-3xl tracking-wide uppercase transition-colors group-hover:text-destructive md:text-4xl">
                        {product.name}
                      </h3>
                      <p className="mt-4 text-xl font-bold">
                        {formatIDR(product.priceFrom)}
                      </p>
                      <div className="mt-5 flex flex-wrap items-center gap-2">
                        {product.saleType === "preorder" ? (
                          product.preorderOpen ? (
                            <>
                              <Badge className="bg-volt text-volt-foreground">
                                Pre-Order
                              </Badge>
                              {typeof product.preorderEndsAt === "string" &&
                                product.preorderEndsAt.length > 0 && (
                                  <span className="text-xs font-medium text-ink">
                                    Sampai{" "}
                                    {formatDateTime(product.preorderEndsAt)}
                                  </span>
                                )}
                            </>
                          ) : (
                            <Badge variant="destructive">
                              Pre-Order ditutup
                            </Badge>
                          )
                        ) : product.inStock ? (
                          <Badge>Stok tersedia</Badge>
                        ) : (
                          <Badge variant="destructive">Stok habis</Badge>
                        )}
                      </div>
                    </div>
                  </Link>
                </motion.li>
              );
            })}
          </ol>
        </QueryState>
      </PageContainer>
    </section>
  );
}
