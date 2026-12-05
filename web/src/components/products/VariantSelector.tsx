import { Button } from "../ui/button";
import { formatIDR } from "../../lib/format";
import {
  extractVariantOptions,
  findExactVariant,
  isColorAvailable,
  isModelAvailable,
  resolveVariantChange,
  selectionOf,
  type ProductVariant,
  type VariantAttribute,
} from "./variant-selection";

type VariantSelectorProps = {
  variants: readonly ProductVariant[];
  selected: ProductVariant | null;
  basePrice: number;
  onSelect: (variantId: string) => void;
};

function priceDeltaLabel(
  variant: ProductVariant | null,
  basePrice: number,
  showPriceDelta: boolean,
): string | null {
  if (!showPriceDelta || !variant) {
    return null;
  }
  const diff = variant.price - basePrice;
  if (diff === 0) {
    return null;
  }
  const sign = diff > 0 ? "+" : "-";
  return `${sign}${formatIDR(Math.abs(diff))}`;
}

export function VariantSelector({
  variants,
  selected,
  basePrice,
  onSelect,
}: VariantSelectorProps) {
  if (variants.length === 0) {
    return null;
  }

  const { colors, models, sizes } = extractVariantOptions(variants);
  const current = selectionOf(selected);
  const hasAttributes =
    colors.length > 0 || models.length > 0 || sizes.length > 0;
  const hasMultiplePrices =
    new Set(variants.map((variant) => variant.price)).size > 1;

  const leafAttribute: VariantAttribute | null =
    sizes.length > 0
      ? "size"
      : models.length > 0
        ? "model"
        : colors.length > 0
          ? "color"
          : null;

  const handlePick = (attribute: VariantAttribute, value: string) => {
    const next = resolveVariantChange(variants, current, attribute, value);
    if (next) {
      onSelect(next.id);
    }
  };

  if (!hasAttributes) {
    return (
      <div className="mt-6 border-t border-border pt-6">
        <p className="text-xs font-bold tracking-[0.3em] text-volt uppercase">
          Varian
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {variants.map((item) => {
            const delta = priceDeltaLabel(item, basePrice, hasMultiplePrices);
            return (
              <Button
                key={item.id}
                type="button"
                variant={selected?.id === item.id ? "default" : "outline"}
                size="sm"
                disabled={!item.available}
                onClick={() => onSelect(item.id)}
                className="rounded-none font-bold tracking-wider uppercase"
              >
                <span>{item.sku}</span>
                {delta && (
                  <span className="ml-1.5 text-[10px] font-semibold opacity-80">
                    ({delta})
                  </span>
                )}
              </Button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-5 border-t border-border pt-6">
      {colors.length > 0 && (
        <div role="group" aria-label="Warna">
          <p className="text-xs font-bold tracking-[0.3em] text-volt uppercase">
            Warna
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {colors.map((color) => {
              const isSelected = current.color === color;
              const available = isColorAvailable(variants, color);
              const leafMatch =
                leafAttribute === "color"
                  ? findExactVariant(variants, { ...current, color })
                  : null;
              const delta = priceDeltaLabel(
                leafMatch,
                basePrice,
                hasMultiplePrices && leafAttribute === "color",
              );

              return (
                <Button
                  key={color}
                  type="button"
                  variant={isSelected ? "default" : "outline"}
                  size="sm"
                  aria-pressed={isSelected}
                  disabled={!available}
                  onClick={() => handlePick("color", color)}
                  className="rounded-none font-bold tracking-wider uppercase"
                >
                  <span>{color}</span>
                  {delta && (
                    <span className="ml-1.5 text-[10px] font-semibold opacity-80">
                      ({delta})
                    </span>
                  )}
                </Button>
              );
            })}
          </div>
        </div>
      )}

      {models.length > 0 && (
        <div role="group" aria-label="Model">
          <p className="text-xs font-bold tracking-[0.3em] text-volt uppercase">
            Model
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {models.map((model) => {
              const isSelected = current.model === model;
              const available = isModelAvailable(
                variants,
                colors.length > 0 ? current.color : null,
                model,
              );
              const leafMatch =
                leafAttribute === "model"
                  ? findExactVariant(variants, { ...current, model })
                  : null;
              const delta = priceDeltaLabel(
                leafMatch,
                basePrice,
                hasMultiplePrices && leafAttribute === "model",
              );

              return (
                <Button
                  key={model}
                  type="button"
                  variant={isSelected ? "default" : "outline"}
                  size="sm"
                  aria-pressed={isSelected}
                  disabled={!available}
                  onClick={() => handlePick("model", model)}
                  className="rounded-none font-bold tracking-wider uppercase"
                >
                  <span>{model}</span>
                  {delta && (
                    <span className="ml-1.5 text-[10px] font-semibold opacity-80">
                      ({delta})
                    </span>
                  )}
                </Button>
              );
            })}
          </div>
        </div>
      )}

      {sizes.length > 0 && (
        <div role="group" aria-label="Ukuran">
          <p className="text-xs font-bold tracking-[0.3em] text-volt uppercase">
            Ukuran
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {sizes.map((size) => {
              const isSelected = current.size === size;
              const exact = findExactVariant(variants, {
                color: colors.length > 0 ? current.color : null,
                model: models.length > 0 ? current.model : null,
                size,
              });
              const available = Boolean(exact?.available);
              const delta = priceDeltaLabel(
                exact,
                basePrice,
                hasMultiplePrices,
              );

              return (
                <Button
                  key={size}
                  type="button"
                  variant={isSelected ? "default" : "outline"}
                  size="sm"
                  aria-pressed={isSelected}
                  disabled={!available}
                  onClick={() => handlePick("size", size)}
                  className="rounded-none font-bold tracking-wider uppercase"
                >
                  <span>{size}</span>
                  {delta && (
                    <span className="ml-1.5 text-[10px] font-semibold opacity-80">
                      ({delta})
                    </span>
                  )}
                </Button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
