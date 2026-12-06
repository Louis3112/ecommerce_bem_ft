import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useAdminProducts, useReorderProducts } from "../lib/api/hooks";
import { useIsAdmin } from "../lib/auth/guard";
import { friendlyError } from "../lib/errors";
import { QueryState } from "../components/ui/QueryState";
import { Dialog } from "../components/ui/Dialog";
import { confirmAction } from "../components/ui/confirm";
import { Button } from "../components/ui/button";
import { useToasts } from "../components/ui/Toasts";
import { CreateProductForm } from "../components/admin/products/create-product-form";
import { swapItems } from "../components/admin/products/draft";
import { EditPanel } from "../components/admin/products/edit-panel";
import { ProductRow } from "../components/admin/products/product-row";

const ADMIN_PRODUCT_LIST_PARAMS = { sort: "position", perPage: 100 } as const;

export const Route = createFileRoute("/admin/products")({
  component: AdminProducts,
});

function AdminProducts() {
  const isAdmin = useIsAdmin();
  const { push } = useToasts();
  const list = useAdminProducts(isAdmin, ADMIN_PRODUCT_LIST_PARAMS);
  const reorder = useReorderProducts(ADMIN_PRODUCT_LIST_PARAMS);
  const [createOpen, setCreateOpen] = useState(false);
  const [createDirty, setCreateDirty] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDirty, setEditDirty] = useState(false);
  const products = list.data ?? [];

  const moveProduct = (index: number, delta: -1 | 1) => {
    const next = swapItems(products, index, delta);
    if (next === products) return;
    reorder.mutate(
      { productIds: next.map((item) => item.id) },
      {
        onError: (err) => push({ kind: "error", message: friendlyError(err) }),
      },
    );
  };

  const closeCreate = async () => {
    if (createDirty) {
      const ok = await confirmAction({
        title: "Buang draft produk?",
        message: "Ada isian produk baru yang belum disimpan",
        confirmLabel: "Buang draft",
      });
      if (!ok) return;
    }
    setCreateDirty(false);
    setCreateOpen(false);
  };

  const closeEdit = async () => {
    if (editDirty) {
      const ok = await confirmAction({
        title: "Buang perubahan?",
        message: "Ada perubahan produk yang belum disimpan",
        confirmLabel: "Buang perubahan",
      });
      if (!ok) return;
    }
    setEditDirty(false);
    setEditingId(null);
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.3em] text-volt uppercase">
            Kelola
          </p>
          <h2 className="mt-1 font-display text-2xl tracking-wide uppercase sm:text-3xl">
            Produk
            {products.length > 0 && (
              <span className="text-muted-foreground">
                {" "}
                ({products.length})
              </span>
            )}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Klik produk untuk ubah detail, atau pakai ↑ ↓ untuk atur urutan
            tampil di beranda
          </p>
        </div>
        <Button
          onClick={() => setCreateOpen(true)}
          className="rounded-none bg-volt font-bold tracking-widest text-volt-foreground uppercase hover:bg-volt/90"
        >
          Produk baru
        </Button>
      </div>

      <div className="mt-6">
        <QueryState
          isLoading={list.isLoading}
          isError={list.isError}
          error={list.error}
          isEmpty={products.length === 0}
          onRetry={() => void list.refetch()}
          emptyMessage="Belum ada produk"
          skeleton="list"
        >
          <ul className="flex flex-col gap-2">
            {products.map((product, index) => (
              <ProductRow
                key={product.id}
                product={product}
                index={index}
                total={products.length}
                reordering={reorder.isPending}
                onSelect={() => setEditingId(product.id)}
                onMove={(delta) => moveProduct(index, delta)}
              />
            ))}
          </ul>
        </QueryState>
      </div>

      <Dialog
        open={createOpen}
        onClose={() => void closeCreate()}
        eyebrow="Kelola"
        title="Produk baru"
        size="xl"
      >
        <CreateProductForm
          onCancel={() => void closeCreate()}
          onDirtyChange={setCreateDirty}
          onCreated={() => {
            setCreateDirty(false);
            setCreateOpen(false);
          }}
        />
      </Dialog>

      <Dialog
        open={editingId !== null}
        onClose={() => void closeEdit()}
        eyebrow="Kelola"
        title="Ubah produk"
        size="xl"
      >
        {editingId ? (
          <EditPanel
            key={editingId}
            productId={editingId}
            onDirtyChange={setEditDirty}
          />
        ) : null}
      </Dialog>
    </div>
  );
}
