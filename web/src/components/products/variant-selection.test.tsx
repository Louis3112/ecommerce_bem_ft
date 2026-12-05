import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { VariantSelector } from "./VariantSelector";
import {
  extractVariantOptions,
  findExactVariant,
  pickDefaultVariant,
  resolveVariantChange,
  selectionOf,
  type ProductVariant,
} from "./variant-selection";

const MATRIX: ProductVariant[] = [
  {
    id: "v-hitam-male-s",
    sku: "WS-HITAM-MALE-S",
    color: "Hitam",
    model: "Male",
    size: "S",
    price: 150000,
    stock: 5,
    available: true,
  },
  {
    id: "v-hitam-male-2xl",
    sku: "WS-HITAM-MALE-2XL",
    color: "Hitam",
    model: "Male",
    size: "2XL",
    price: 165000,
    stock: 3,
    available: true,
  },
  {
    id: "v-hitam-female-s",
    sku: "WS-HITAM-FEMALE-S",
    color: "Hitam",
    model: "Female",
    size: "S",
    price: 150000,
    stock: 0,
    available: false,
  },
  {
    id: "v-hitam-female-m",
    sku: "WS-HITAM-FEMALE-M",
    color: "Hitam",
    model: "Female",
    size: "M",
    price: 150000,
    stock: 4,
    available: true,
  },
  {
    id: "v-putih-male-s",
    sku: "WS-PUTIH-MALE-S",
    color: "Putih",
    model: "Male",
    size: "S",
    price: 150000,
    stock: 2,
    available: true,
  },
];

describe("variant-selection", () => {
  it("extracts distinct colors, models, and sizes in order", () => {
    expect(extractVariantOptions(MATRIX)).toEqual({
      colors: ["Hitam", "Putih"],
      models: ["Male", "Female"],
      sizes: ["S", "2XL", "M"],
    });
  });

  it("finds the exact product_variant by color, model, and size", () => {
    expect(
      findExactVariant(MATRIX, {
        color: "Hitam",
        model: "Male",
        size: "2XL",
      })?.id,
    ).toBe("v-hitam-male-2xl");

    expect(
      findExactVariant(MATRIX, {
        color: "Putih",
        model: "Male",
        size: "2XL",
      }),
    ).toBeNull();
  });

  it("falls back to the closest available variant on sparse combinations", () => {
    const current = selectionOf(MATRIX[1]!); // Hitam / Male / 2XL
    const next = resolveVariantChange(MATRIX, current, "color", "Putih");
    expect(next?.id).toBe("v-putih-male-s");
  });

  it("switches to an available size when the exact model+size is sold out", () => {
    const current = selectionOf(MATRIX[0]!); // Hitam / Male / S
    const next = resolveVariantChange(MATRIX, current, "model", "Female");
    expect(next?.id).toBe("v-hitam-female-m");
  });

  it("picks the first available variant by default", () => {
    const firstSoldOut: ProductVariant[] = [
      { ...MATRIX[2]! },
      { ...MATRIX[0]! },
    ];
    expect(pickDefaultVariant(firstSoldOut)?.id).toBe("v-hitam-male-s");
  });
});

describe("VariantSelector", () => {
  it("renders separate Warna, Model, and Ukuran groups with price surcharge on 2XL", () => {
    const markup = renderToStaticMarkup(
      <VariantSelector
        variants={MATRIX}
        selected={MATRIX[0]!}
        basePrice={150000}
        onSelect={() => {}}
      />,
    );

    expect(markup).toContain('aria-label="Warna"');
    expect(markup).toContain('aria-label="Model"');
    expect(markup).toContain('aria-label="Ukuran"');
    expect(markup).toContain(">Hitam<");
    expect(markup).toContain(">Male<");
    expect(markup).toContain(">2XL<");
    expect(markup).toContain("15.000");
    // Combined slash labels should no longer appear.
    expect(markup).not.toContain("S / Hitam / Male");
  });

  it("omits empty attribute rows for single-attribute products", () => {
    const stickers: ProductVariant[] = [
      {
        id: "st-1",
        sku: "ST-HIJAU",
        color: "Hijau",
        model: null,
        size: null,
        price: 10000,
        stock: 10,
        available: true,
      },
    ];

    const markup = renderToStaticMarkup(
      <VariantSelector
        variants={stickers}
        selected={stickers[0]!}
        basePrice={10000}
        onSelect={() => {}}
      />,
    );

    expect(markup).toContain('aria-label="Warna"');
    expect(markup).not.toContain('aria-label="Model"');
    expect(markup).not.toContain('aria-label="Ukuran"');
  });
});
