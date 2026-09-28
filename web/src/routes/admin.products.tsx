import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useAdminProducts } from "../lib/api/hooks";
import { useIsAdmin } from "../lib/auth/guard";
import { QueryState } from "../components/ui/QueryState";
import { Dialog } from "../components/ui/Dialog";
import { Button } from "../components/ui/button";
import { CreateProductForm } from "../components/admin/products/create-product-form";
import { EditPanel } from "../components/admin/products/edit-panel";
import { ProductRow } from "../components/admin/products/product-row";

export const Route = createFileRoute("/admin/products")({
  component: AdminProducts,
});

function AdminProducts() {
  const isAdmin = useIsAdmin();
  const list = useAdminProducts(isAdmin);
  const [createOpen, setCreateOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const products = list.data ?? [];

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
            Klik produk untuk mengubah harga, varian, dan foto.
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
          emptyMessage="Belum ada produk."
          skeleton="list"
        >
          <ul className="flex flex-col gap-2">
            {products.map((product) => (
              <ProductRow
                key={product.id}
                product={product}
                onSelect={() => setEditingId(product.id)}
              />
            ))}
          </ul>
        </QueryState>
      </div>

      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        eyebrow="Kelola"
        title="Produk baru"
      >
        <CreateProductForm
          onCancel={() => setCreateOpen(false)}
          onCreated={(id) => {
            setCreateOpen(false);
            setEditingId(id);
          }}
        />
      </Dialog>

      <Dialog
        open={editingId !== null}
        onClose={() => setEditingId(null)}
        eyebrow="Kelola"
        title="Ubah produk"
        size="xl"
      >
        {editingId ? <EditPanel key={editingId} productId={editingId} /> : null}
      </Dialog>
    </div>
  );
}
