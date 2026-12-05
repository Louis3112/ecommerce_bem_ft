export type ProductVariant = {
  id: string;
  sku: string;
  size?: string | null;
  color?: string | null;
  model?: string | null;
  price: number;
  stock: number;
  available: boolean;
};

export type VariantAttribute = "color" | "model" | "size";

export type VariantSelection = {
  color: string | null;
  model: string | null;
  size: string | null;
};

export type VariantOptionGroups = {
  colors: string[];
  models: string[];
  sizes: string[];
};

export function normalizeAttr(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

/** Extracts unique non-empty attribute values in backend display order. */
export function extractVariantOptions(
  variants: readonly ProductVariant[],
): VariantOptionGroups {
  const colors: string[] = [];
  const models: string[] = [];
  const sizes: string[] = [];
  const seenColors = new Set<string>();
  const seenModels = new Set<string>();
  const seenSizes = new Set<string>();

  for (const variant of variants) {
    const color = normalizeAttr(variant.color);
    if (color && !seenColors.has(color)) {
      seenColors.add(color);
      colors.push(color);
    }

    const model = normalizeAttr(variant.model);
    if (model && !seenModels.has(model)) {
      seenModels.add(model);
      models.push(model);
    }

    const size = normalizeAttr(variant.size);
    if (size && !seenSizes.has(size)) {
      seenSizes.add(size);
      sizes.push(size);
    }
  }

  return { colors, models, sizes };
}

/** Returns the first in-stock variant, falling back to the first variant overall. */
export function pickDefaultVariant(
  variants: readonly ProductVariant[],
): ProductVariant | null {
  return variants.find((variant) => variant.available) ?? variants[0] ?? null;
}

/** Finds the single variant matching the exact (color, model, size) tuple. */
export function findExactVariant(
  variants: readonly ProductVariant[],
  selection: VariantSelection,
): ProductVariant | null {
  const color = normalizeAttr(selection.color);
  const model = normalizeAttr(selection.model);
  const size = normalizeAttr(selection.size);

  return (
    variants.find(
      (variant) =>
        normalizeAttr(variant.color) === color &&
        normalizeAttr(variant.model) === model &&
        normalizeAttr(variant.size) === size,
    ) ?? null
  );
}

export function selectionOf(variant: ProductVariant | null): VariantSelection {
  return {
    color: normalizeAttr(variant?.color),
    model: normalizeAttr(variant?.model),
    size: normalizeAttr(variant?.size),
  };
}

/**
 * Resolves the target variant when a buyer selects one attribute value.
 * Prefers the exact (color, model, size) match; falls back to the closest
 * available variant for sparse matrices so selection never becomes orphaned.
 */
export function resolveVariantChange(
  variants: readonly ProductVariant[],
  current: VariantSelection,
  attribute: VariantAttribute,
  value: string,
): ProductVariant | null {
  const target: VariantSelection = {
    ...current,
    [attribute]: value,
  };

  const exact = findExactVariant(variants, target);
  if (exact?.available) {
    return exact;
  }

  if (attribute === "size") {
    return exact;
  }

  const matchingAttr = variants.filter(
    (variant) => normalizeAttr(variant[attribute]) === value,
  );
  const availableMatching = matchingAttr.filter((variant) => variant.available);

  if (attribute === "color") {
    const keepModel = availableMatching.find(
      (variant) =>
        normalizeAttr(variant.model) === normalizeAttr(current.model),
    );
    if (keepModel) {
      return keepModel;
    }
    const keepSize = availableMatching.find(
      (variant) => normalizeAttr(variant.size) === normalizeAttr(current.size),
    );
    if (keepSize) {
      return keepSize;
    }
  }

  if (attribute === "model") {
    const keepColor = availableMatching.find(
      (variant) =>
        normalizeAttr(variant.color) === normalizeAttr(current.color),
    );
    if (keepColor) {
      return keepColor;
    }
    const keepSize = availableMatching.find(
      (variant) => normalizeAttr(variant.size) === normalizeAttr(current.size),
    );
    if (keepSize) {
      return keepSize;
    }
  }

  return availableMatching[0] ?? exact ?? matchingAttr[0] ?? null;
}

/** Checks whether a color option has at least one available variant. */
export function isColorAvailable(
  variants: readonly ProductVariant[],
  color: string,
): boolean {
  return variants.some(
    (variant) => normalizeAttr(variant.color) === color && variant.available,
  );
}

/** Checks whether a model option is available for the currently selected color. */
export function isModelAvailable(
  variants: readonly ProductVariant[],
  currentColor: string | null,
  model: string,
): boolean {
  const color = normalizeAttr(currentColor);
  return variants.some(
    (variant) =>
      (color === null || normalizeAttr(variant.color) === color) &&
      normalizeAttr(variant.model) === model &&
      variant.available,
  );
}
