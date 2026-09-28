import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  useDeleteProductImage,
  useUpdateProductImage,
} from "../../../lib/api/hooks";
import { imageUrl } from "../../../lib/api/images";
import { useToasts } from "../../ui/Toasts";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { photoError, refreshProducts, text, type ProductPhoto } from "./shared";

export function ProductPhotoItem({
  productId,
  photo,
  index,
  total,
  neighbor,
}: {
  productId: string;
  photo: ProductPhoto;
  index: number;
  total: number;
  neighbor: (dir: -1 | 1) => ProductPhoto | null;
}) {
  const queryClient = useQueryClient();
  const { push } = useToasts();
  const deleteMut = useDeleteProductImage(productId, photo.id);
  const updateMut = useUpdateProductImage(productId, photo.id);
  const src = imageUrl(photo.url);
  const alt = text(photo.alt) ?? "";
  const [altText, setAltText] = useState(alt);
  const altDirty = altText.trim() !== alt;

  const saveAlt = () => {
    if (!altDirty) return;
    const value = altText.trim();
    updateMut.mutate(
      {
        alt: (value === "" ? null : value) as unknown as Record<
          string,
          never
        > | null,
      },
      {
        onSuccess: () => {
          refreshProducts(queryClient);
          push({ kind: "success", message: "Teks alternatif foto disimpan." });
        },
        onError: (err) => push({ kind: "error", message: photoError(err) }),
      },
    );
  };

  const move = (dir: -1 | 1) => {
    const target = neighbor(dir);
    if (!target) return;
    updateMut.mutate(
      { position: target.position },
      {
        onSuccess: () => {
          refreshProducts(queryClient);
          push({ kind: "success", message: "Urutan foto diperbarui." });
        },
        onError: (err) => push({ kind: "error", message: photoError(err) }),
      },
    );
  };

  const remove = () => {
    if (!window.confirm("Hapus foto ini dari produk?")) return;
    deleteMut.mutate(undefined, {
      onSuccess: () => {
        refreshProducts(queryClient);
        push({ kind: "success", message: "Foto produk dihapus." });
      },
      onError: (err) => push({ kind: "error", message: photoError(err) }),
    });
  };

  return (
    <li className="grid grid-cols-[56px_auto_1fr_auto] items-center gap-3 border border-border bg-background px-3 py-2.5 sm:grid-cols-[64px_96px_1fr_auto]">
      <div className="h-14 w-14 border border-border sm:h-16 sm:w-16">
        {src ? (
          <img
            src={src}
            alt=""
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[10px] text-muted-foreground">
            Rusak
          </div>
        )}
      </div>
      <span className="text-[11px] font-bold tracking-[0.15em] text-muted-foreground uppercase">
        Urutan {index + 1}/{total}
      </span>
      <div className="flex min-w-0 items-center gap-2">
        <Input
          aria-label={`Teks alternatif foto ${index + 1}`}
          className="h-8 min-w-0 flex-1 rounded-none"
          value={altText}
          onChange={(event) => setAltText(event.target.value)}
          placeholder="Teks alternatif (alt)"
        />
        <Button
          size="sm"
          disabled={!altDirty || updateMut.isPending}
          onClick={saveAlt}
          className="rounded-none bg-volt text-xs font-bold tracking-widest text-volt-foreground uppercase hover:bg-volt/90"
        >
          {updateMut.isPending ? "…" : "Simpan"}
        </Button>
      </div>
      <span className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => move(-1)}
          disabled={index === 0 || updateMut.isPending}
          aria-label="Naikkan posisi"
          className="border border-border px-2 py-1.5 text-xs font-bold leading-none text-muted-foreground transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
        >
          ↑
        </button>
        <button
          type="button"
          onClick={() => move(1)}
          disabled={index === total - 1 || updateMut.isPending}
          aria-label="Turunkan posisi"
          className="border border-border px-2 py-1.5 text-xs font-bold leading-none text-muted-foreground transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
        >
          ↓
        </button>
        <Button
          size="sm"
          variant="outline"
          disabled={deleteMut.isPending}
          onClick={remove}
          className="rounded-none text-xs font-bold tracking-widest text-danger uppercase"
        >
          Hapus
        </Button>
      </span>
    </li>
  );
}
