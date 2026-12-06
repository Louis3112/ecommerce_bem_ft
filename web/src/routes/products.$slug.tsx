import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { motion } from "framer-motion";
import { useAddItem, useProduct } from "../lib/api/hooks";
import { QueryState } from "../components/ui/QueryState";
import { PageContainer } from "../components/ui/PageContainer";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { imageUrl } from "../lib/api/images";
import { ApiError } from "../lib/api/client";
import { friendlyError } from "../lib/errors";
import { formatDateTime, formatIDR } from "../lib/format";
import { useToasts } from "../components/ui/Toasts";
import { VariantSelector } from "../components/products/VariantSelector";
import { pickDefaultVariant } from "../components/products/variant-selection";
import { cn } from "../lib/utils";

export const Route = createFileRoute("/products/$slug")({
  component: ProductPage,
});

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function addToCartMessage(err: unknown): string {
  if (err instanceof ApiError && err.status === 409) {
    const backend = err.message ?? "";
    if (backend.includes("This product is not available")) {
      return friendlyError(err, {
        409: "Produk ini lagi tidak tersedia. Lihat yang lain ya.",
      });
    }
    if (backend.includes("Pre-order for")) {
      return friendlyError(err, {
        409: "Periode pre-order produk ini sedang ditutup atau belum dibuka.",
      });
    }
    if (backend.includes("Maximum ")) {
      return friendlyError(err, {
        409: "Jumlah maksimal per varian adalah 99.",
      });
    }
    if (backend.includes("is out of stock")) {
      return friendlyError(err, {
        409: "Stok produk ini lagi habis. Coba lagi nanti ya.",
      });
    }
    if (backend.includes("Only ") && backend.includes("left of")) {
      return friendlyError(err, {
        409: "Sisa stok tidak cukup. Kurangi jumlahnya ya.",
      });
    }
    return friendlyError(err, {
      409: "Stok produk ini berubah. Coba lagi ya.",
    });
  }
  return friendlyError(err);
}

function ProductPage() {
  const { slug } = Route.useParams();
  const { data, isLoading, isError, error, refetch } = useProduct(slug);
  const addItem = useAddItem();
  const { push } = useToasts();
  const [variantId, setVariantId] = useState<string | null>(null);

  const variants =
    data && "variants" in data && Array.isArray(data.variants)
      ? data.variants
      : [];
  const images =
    data && "images" in data && Array.isArray(data.images) ? data.images : [];
  const selected =
    variants.find((item) => item.id === variantId) ??
    pickDefaultVariant(variants);
  const [activeImage, setActiveImage] = useState<string | null>(null);
  const heroSrc = imageUrl(
    activeImage ??
      (typeof images[0] === "object" &&
      images[0] !== null &&
      "url" in images[0] &&
      typeof images[0].url === "string"
        ? images[0].url
        : undefined),
  );

  const onAdd = () => {
    if (!selected) {
      return;
    }
    const guest =
      data && "name" in data && "slug" in data
        ? {
            sku: selected.sku,
            productName: String(data.name),
            productSlug: String(data.slug),
            size: typeof selected.size === "string" ? selected.size : undefined,
            color:
              typeof selected.color === "string" ? selected.color : undefined,
            model:
              typeof selected.model === "string" ? selected.model : undefined,
            imageUrl:
              heroSrc && !/example\.com/.test(heroSrc) ? heroSrc : undefined,
          }
        : undefined;

    addItem.mutate(
      { variantId: selected.id, quantity: 1, guest },
      {
        onSuccess: () => push({ kind: "success", message: "Masuk keranjang." }),
        onError: (err) =>
          push({ kind: "error", message: addToCartMessage(err) }),
      },
    );
  };

  return (
    <QueryState
      isLoading={isLoading}
      isError={isError}
      error={error}
      isEmpty={!data}
      onRetry={() => void refetch()}
      emptyMessage="Produk tidak ditemukan."
      skeleton="detail"
    >
      {data && (
        <div className="texture-dots">
          <PageContainer>
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: EASE }}
            >
              <Link
                to="/katalog"
                search={{}}
                className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-muted-foreground uppercase transition-colors hover:text-volt"
              >
                <ArrowLeft className="size-3.5" strokeWidth={2.5} aria-hidden />
                Kembali ke katalog
              </Link>
            </motion.div>

            <div className="mt-8 grid gap-10 md:grid-cols-2 md:gap-12">
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, ease: EASE }}
              >
                <div className="group relative overflow-hidden rounded-none border border-border bg-muted">
                  {heroSrc ? (
                    <img
                      src={heroSrc}
                      alt={data.name}
                      className="aspect-[4/3] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                    />
                  ) : (
                    <div className="flex aspect-[4/3] w-full items-center justify-center text-sm text-muted-foreground">
                      Foto menyusul
                    </div>
                  )}
                  {data.saleType === "preorder" ? (
                    data.preorderOpen ? (
                      <span className="absolute top-3 left-3 bg-volt px-3 py-1 text-[10px] font-bold tracking-[0.2em] text-volt-foreground uppercase">
                        Pre-Order
                      </span>
                    ) : (
                      <span className="absolute top-3 left-3 bg-destructive px-3 py-1 text-[10px] font-bold tracking-[0.2em] text-destructive-foreground uppercase">
                        PO Ditutup
                      </span>
                    )
                  ) : (
                    !data.inStock && (
                      <span className="absolute top-3 left-3 bg-destructive px-3 py-1 text-[10px] font-bold tracking-[0.2em] text-destructive-foreground uppercase">
                        Habis
                      </span>
                    )
                  )}
                </div>
                {images.length > 1 && (
                  <div className="mt-3 flex gap-2">
                    {images.map((image, index) => {
                      const url =
                        typeof image === "object" &&
                        image !== null &&
                        "url" in image &&
                        typeof image.url === "string"
                          ? image.url
                          : undefined;
                      const thumb = imageUrl(url);
                      const isActive =
                        (activeImage ?? undefined) === url ||
                        (!activeImage && index === 0);

                      return thumb ? (
                        <button
                          key={index}
                          type="button"
                          onClick={() => setActiveImage(url ?? null)}
                          aria-label={`Lihat foto ${index + 1}`}
                          className={cn(
                            "overflow-hidden rounded-none border-2 transition-colors",
                            isActive
                              ? "border-volt"
                              : "border-border hover:border-muted-foreground",
                          )}
                        >
                          <img
                            src={thumb}
                            alt=""
                            className="h-16 w-20 object-cover"
                          />
                        </button>
                      ) : null;
                    })}
                  </div>
                )}
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.1, ease: EASE }}
              >
                {"categoryName" in data &&
                typeof data.categoryName === "string" &&
                data.categoryName ? (
                  <p className="text-xs font-bold tracking-[0.3em] text-volt uppercase">
                    {data.categoryName}
                  </p>
                ) : (
                  <p className="text-xs font-bold tracking-[0.3em] text-volt uppercase">
                    FT Supply
                  </p>
                )}
                <h1 className="mt-3 font-display text-4xl tracking-wide uppercase md:text-5xl md:leading-[0.95]">
                  {data.name}
                </h1>
                <p className="mt-4 text-2xl font-bold text-volt md:text-3xl">
                  {formatIDR(selected?.price ?? data.priceFrom)}
                </p>
                <div className="mt-4">
                  {data.saleType === "preorder" ? (
                    data.preorderOpen ? (
                      <Badge className="rounded-none bg-volt text-[11px] font-bold tracking-[0.2em] text-volt-foreground uppercase">
                        Pre-Order dibuka
                      </Badge>
                    ) : (
                      <Badge
                        variant="destructive"
                        className="rounded-none text-[11px] font-bold tracking-[0.2em] uppercase"
                      >
                        Pre-Order ditutup
                      </Badge>
                    )
                  ) : data.inStock ? (
                    <Badge className="rounded-none text-[11px] font-bold tracking-[0.2em] uppercase">
                      Stok tersedia
                    </Badge>
                  ) : (
                    <Badge
                      variant="secondary"
                      className="rounded-none text-[11px] font-bold tracking-[0.2em] uppercase"
                    >
                      Stok habis
                    </Badge>
                  )}
                </div>
                {data.saleType === "preorder" && (
                  <div className="mt-4 flex flex-col gap-1 border border-volt/40 bg-volt/5 px-4 py-3 text-xs text-muted-foreground">
                    <p className="font-bold tracking-[0.15em] text-volt uppercase">
                      Info Pre-Order
                    </p>
                    {data.preorderOpen ? (
                      <p>
                        Produk ini dipesan tanpa batas stok gudang selama
                        periode PO berlangsung.
                      </p>
                    ) : typeof data.preorderStartsAt === "string" &&
                      new Date(data.preorderStartsAt) > new Date() ? (
                      <p>
                        Pre-order dibuka pada{" "}
                        <span className="font-bold text-foreground">
                          {formatDateTime(data.preorderStartsAt)}
                        </span>
                        .
                      </p>
                    ) : (
                      <p>Periode pre-order untuk produk ini sudah ditutup.</p>
                    )}
                    {typeof data.preorderEndsAt === "string" &&
                      data.preorderEndsAt.length > 0 && (
                        <p>
                          Batas pemesanan:{" "}
                          <span className="font-bold text-foreground">
                            {formatDateTime(data.preorderEndsAt)}
                          </span>
                        </p>
                      )}
                    {typeof data.preorderNote === "string" &&
                      data.preorderNote.length > 0 && (
                        <p className="text-foreground">{data.preorderNote}</p>
                      )}
                  </div>
                )}
                {typeof data.description === "string" && data.description && (
                  <p className="mt-5 leading-relaxed text-muted-foreground">
                    {data.description}
                  </p>
                )}
                <VariantSelector
                  variants={variants}
                  selected={selected}
                  basePrice={data.priceFrom}
                  onSelect={setVariantId}
                />
                <Button
                  className="mt-8 w-full rounded-none px-8 font-bold tracking-[0.2em] uppercase transition-transform hover:-translate-y-0.5 md:w-auto"
                  size="lg"
                  disabled={!selected?.available || addItem.isPending}
                  onClick={onAdd}
                >
                  {addItem.isPending
                    ? "Menambahkan…"
                    : data.saleType === "preorder"
                      ? "Pre-Order sekarang"
                      : "Tambah ke keranjang"}
                </Button>
                {!selected?.available && (
                  <p className="mt-3 text-sm font-medium text-danger">
                    {data.saleType === "preorder"
                      ? "Periode pre-order sedang ditutup."
                      : "Varian ini sedang habis."}
                  </p>
                )}
              </motion.div>
            </div>
          </PageContainer>
        </div>
      )}
    </QueryState>
  );
}
