import { useState, type FormEvent } from "react";
import { formatRupiahInput } from "../../../lib/rupiah-input";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import {
  LABEL,
  PANEL,
  SectionTitle,
  parseRupiah,
  parseStock,
  type ProductSaleType,
} from "./shared";
import { swapItems, variantComboKey, type DraftVariant } from "./draft";

export function DraftVariantsSection({
  variants,
  onChange,
  onDeleteExisting,
  saleType = "ready_stock",
  disabled,
}: {
  variants: readonly DraftVariant[];
  onChange: (next: DraftVariant[]) => void;
  onDeleteExisting?: (id: string) => void;
  saleType?: ProductSaleType;
  disabled?: boolean;
}) {
  const isPreorder = saleType === "preorder";
  const [adding, setAdding] = useState(false);
  const [sku, setSku] = useState("");
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [model, setModel] = useState("");
  const [priceRaw, setPriceRaw] = useState("");
  const [stockText, setStockText] = useState("0");
  const [addError, setAddError] = useState<string | null>(null);

  const addDraft = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const stock = isPreorder ? 0 : parseStock(stockText);
    if (stock === null) {
      setAddError("Stok harus berupa angka 0 atau lebih");
      return;
    }
    const priceValue = priceRaw === "" ? null : parseRupiah(priceRaw);
    if (priceRaw !== "" && priceValue === null) {
      setAddError(
        "Harga harus berupa angka rupiah lebih dari 0, atau kosongkan",
      );
      return;
    }

    const nextKey = variantComboKey({ size, color, model });
    if (variants.some((item) => variantComboKey(item) === nextKey)) {
      setAddError("Kombinasi ukuran, warna, dan model ini sudah ada di daftar");
      return;
    }

    setAddError(null);
    onChange([
      ...variants,
      {
        kind: "new",
        clientId: crypto.randomUUID(),
        sku: sku.trim(),
        size: size.trim(),
        color: color.trim(),
        model: model.trim(),
        priceRaw: priceValue !== null ? String(priceValue) : "",
        stockText: String(stock),
      },
    ]);
    setSku("");
    setSize("");
    setColor("");
    setModel("");
    setPriceRaw("");
    setStockText("0");
    setAdding(false);
  };

  const updateRow = (
    clientId: string,
    patch: Partial<Pick<DraftVariant, "priceRaw" | "stockText">>,
  ) => {
    onChange(
      variants.map((item) =>
        item.clientId === clientId ? { ...item, ...patch } : item,
      ),
    );
  };

  const removeRow = (item: DraftVariant) => {
    if (item.kind === "existing") {
      onDeleteExisting?.(item.id);
    }
    onChange(variants.filter((row) => row.clientId !== item.clientId));
  };

  return (
    <div className={PANEL}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SectionTitle>Varian ({variants.length})</SectionTitle>
        <p className="text-xs text-muted-foreground">
          {isPreorder
            ? "Mode Pre-Order: stok tidak membatasi pesanan, geser urutan pakai ↑ ↓"
            : "Geser urutan pakai ↑ ↓, perubahan baru tersimpan saat klik Simpan"}
        </p>
      </div>

      {variants.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">
          Belum ada varian, tambahkan ukuran, warna, atau model di bawah (kalau
          kosong, sistem otomatis bikin satu varian standar)
        </p>
      ) : (
        <ul className="mt-3 flex flex-col gap-2">
          {variants.map((item, index) => {
            const stock = parseStock(item.stockText) ?? 0;
            const available =
              item.kind === "existing" &&
              item.stockText === item.original.stockText
                ? item.available
                : stock > 0;
            const label =
              item.kind === "existing"
                ? item.sku
                : item.sku || "SKU otomatis saat disimpan";

            return (
              <li
                key={item.clientId}
                className="border border-border bg-background px-4 py-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold tracking-[0.15em] text-muted-foreground uppercase">
                      Urutan {index + 1}/{variants.length}
                    </span>
                    <p className="font-mono text-xs font-bold tracking-wider">
                      {label}
                    </p>
                    {item.kind === "new" && (
                      <Badge
                        variant="outline"
                        className="rounded-none border-volt text-[10px] font-bold tracking-[0.15em] text-volt uppercase"
                      >
                        Baru
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {[item.size || "—", item.color || "—", item.model || null]
                      .filter((part) => part !== null)
                      .join(" · ")}
                  </p>
                  {isPreorder ? (
                    <Badge className="rounded-none bg-volt text-[10px] font-bold tracking-[0.15em] text-volt-foreground uppercase">
                      Pre-Order
                    </Badge>
                  ) : available ? (
                    <Badge className="rounded-none text-[10px] font-bold tracking-[0.15em] uppercase">
                      Tersedia
                    </Badge>
                  ) : (
                    <Badge
                      variant="destructive"
                      className="rounded-none text-[10px] font-bold tracking-[0.15em] uppercase"
                    >
                      Kosong
                    </Badge>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap items-end gap-3">
                  <div className="w-36">
                    <label
                      className="mb-1 block text-[10px] font-bold tracking-[0.2em] text-muted-foreground uppercase"
                      htmlFor={`harga-${item.clientId}`}
                    >
                      Harga (Rp)
                    </label>
                    <Input
                      id={`harga-${item.clientId}`}
                      aria-label={`Harga ${label}`}
                      className="h-9 min-w-0 rounded-none"
                      inputMode="numeric"
                      disabled={disabled}
                      value={formatRupiahInput(item.priceRaw)}
                      onChange={(event) =>
                        updateRow(item.clientId, {
                          priceRaw: event.target.value.replace(/[^0-9]/g, ""),
                        })
                      }
                      placeholder="Ikut harga dasar"
                    />
                  </div>
                  {!isPreorder && (
                    <div className="w-24">
                      <label
                        className="mb-1 block text-[10px] font-bold tracking-[0.2em] text-muted-foreground uppercase"
                        htmlFor={`stok-${item.clientId}`}
                      >
                        Stok
                      </label>
                      <Input
                        id={`stok-${item.clientId}`}
                        aria-label={`Stok ${label}`}
                        className="h-9 min-w-0 rounded-none"
                        inputMode="numeric"
                        disabled={disabled}
                        value={item.stockText}
                        onChange={(event) =>
                          updateRow(item.clientId, {
                            stockText: event.target.value,
                          })
                        }
                      />
                    </div>
                  )}
                  <div className="ml-auto flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onChange(swapItems(variants, index, -1))}
                      disabled={index === 0 || disabled}
                      aria-label={`Naikkan posisi ${label}`}
                      className="border border-border px-2.5 py-1.5 text-xs leading-none font-bold text-muted-foreground transition-colors hover:border-volt hover:text-volt disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => onChange(swapItems(variants, index, 1))}
                      disabled={index === variants.length - 1 || disabled}
                      aria-label={`Turunkan posisi ${label}`}
                      className="border border-border px-2.5 py-1.5 text-xs leading-none font-bold text-muted-foreground transition-colors hover:border-volt hover:text-volt disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      ↓
                    </button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={disabled}
                      onClick={() => removeRow(item)}
                      className="rounded-none text-xs font-bold tracking-widest text-danger uppercase"
                    >
                      Hapus
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {!adding ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled}
          onClick={() => setAdding(true)}
          className="mt-3 rounded-none text-xs font-bold tracking-widest uppercase"
        >
          + Tambah varian
        </Button>
      ) : (
        <form
          onSubmit={addDraft}
          className="mt-3 border border-dashed border-border p-4"
        >
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] font-bold tracking-[0.2em] text-muted-foreground uppercase">
              Tambah varian ke draft
            </p>
            <button
              type="button"
              onClick={() => {
                setAdding(false);
                setAddError(null);
              }}
              className="text-[11px] font-bold tracking-widest text-muted-foreground uppercase transition-colors hover:text-foreground"
            >
              Tutup
            </button>
          </div>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className={LABEL} htmlFor="draft-var-sku">
                SKU
              </label>
              <Input
                id="draft-var-sku"
                className="min-w-0 rounded-none"
                value={sku}
                onChange={(event) => setSku(event.target.value)}
                placeholder="Kosongkan = otomatis"
              />
            </div>
            <div>
              <label className={LABEL} htmlFor="draft-var-size">
                Ukuran
              </label>
              <Input
                id="draft-var-size"
                className="min-w-0 rounded-none"
                value={size}
                onChange={(event) => setSize(event.target.value)}
                placeholder="L"
              />
            </div>
            <div>
              <label className={LABEL} htmlFor="draft-var-color">
                Warna
              </label>
              <Input
                id="draft-var-color"
                className="min-w-0 rounded-none"
                value={color}
                onChange={(event) => setColor(event.target.value)}
                placeholder="Hitam"
              />
            </div>
            <div>
              <label className={LABEL} htmlFor="draft-var-model">
                Model
              </label>
              <Input
                id="draft-var-model"
                className="min-w-0 rounded-none"
                value={model}
                onChange={(event) => setModel(event.target.value)}
                placeholder="Oversized"
              />
            </div>
            <div>
              <label className={LABEL} htmlFor="draft-var-price">
                Harga (Rp)
              </label>
              <Input
                id="draft-var-price"
                className="min-w-0 rounded-none"
                inputMode="numeric"
                value={formatRupiahInput(priceRaw)}
                onChange={(event) =>
                  setPriceRaw(event.target.value.replace(/[^0-9]/g, ""))
                }
                placeholder="Ikut harga dasar"
              />
            </div>
            {!isPreorder && (
              <div>
                <label className={LABEL} htmlFor="draft-var-stock">
                  Stok
                </label>
                <Input
                  id="draft-var-stock"
                  className="min-w-0 rounded-none"
                  inputMode="numeric"
                  value={stockText}
                  onChange={(event) => setStockText(event.target.value)}
                  placeholder="0"
                />
              </div>
            )}
          </div>
          {addError && <p className="mt-2 text-sm text-danger">{addError}</p>}
          <Button
            type="submit"
            size="sm"
            className="mt-4 rounded-none bg-volt font-bold tracking-widest text-volt-foreground uppercase hover:bg-volt/90"
          >
            Tambahkan ke daftar
          </Button>
        </form>
      )}
    </div>
  );
}
