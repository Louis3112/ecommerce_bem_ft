import { describe, expect, it } from "vitest";
import {
  buildBulkImagePayload,
  buildBulkVariantPayload,
  fromServerPhotos,
  fromServerVariants,
  isPhotosDirty,
  isVariantsDirty,
  swapItems,
  validateDraftVariants,
  type DraftPhoto,
  type DraftVariant,
} from "./draft";
import {
  fromDatetimeLocal,
  toDatetimeLocal,
  validatePreorderWindow,
  type ProductPhoto,
  type Variant,
} from "./shared";

const SERVER_VARIANTS: Variant[] = [
  {
    id: "v-1",
    sku: "WS-L",
    size: "L",
    color: "Hitam",
    model: "Male",
    price: 100000,
    stock: 10,
    available: true,
    position: 0,
  },
  {
    id: "v-2",
    sku: "WS-S",
    size: "S",
    color: "Hitam",
    model: "Male",
    price: 100000,
    stock: 5,
    available: true,
    position: 1,
  },
];

const SERVER_PHOTOS: ProductPhoto[] = [
  {
    id: "img-1",
    url: "https://cdn.example.com/1.webp",
    alt: "Depan",
    position: 0,
  },
  {
    id: "img-2",
    url: "https://cdn.example.com/2.webp",
    alt: "Belakang",
    position: 1,
  },
];

describe("admin product draft helpers", () => {
  it("never sends stock when only reordering variants", () => {
    const initial = fromServerVariants(SERVER_VARIANTS);
    const swapped = swapItems(initial, 1, -1); // Move S above L

    expect(isVariantsDirty(swapped, [])).toBe(true);
    const payload = buildBulkVariantPayload(swapped, []);

    expect(payload).toEqual({
      updateVariants: [
        { id: "v-2", position: 0 },
        { id: "v-1", position: 1 },
      ],
    });
  });

  it("sends only dirty fields on existing variants plus created and deleted items", () => {
    const initial = fromServerVariants(SERVER_VARIANTS);
    const edited: DraftVariant[] = [
      { ...initial[0]!, priceRaw: "110000" },
      {
        kind: "new",
        clientId: "tmp-1",
        sku: "",
        size: "M",
        color: "Hitam",
        model: "Male",
        priceRaw: "",
        stockText: "7",
      },
    ];

    const payload = buildBulkVariantPayload(edited, ["v-2"]);
    expect(payload).toEqual({
      createVariants: [
        { size: "M", color: "Hitam", model: "Male", stock: 7, position: 1 },
      ],
      updateVariants: [{ id: "v-1", price: 110000, position: 0 }],
      deleteVariantIds: ["v-2"],
    });
  });

  it("rejects duplicate (size, color, model) combinations client-side", () => {
    const initial = fromServerVariants(SERVER_VARIANTS);
    const dup: DraftVariant[] = [
      ...initial,
      {
        kind: "new",
        clientId: "tmp-dup",
        sku: "",
        size: "s",
        color: "hitam",
        model: "MALE",
        priceRaw: "",
        stockText: "3",
      },
    ];

    expect(validateDraftVariants(dup)).toContain("duplikat");
  });

  it("builds image diff with reordered existing, uploaded file, url, and deleted ids", () => {
    const existing = fromServerPhotos(SERVER_PHOTOS);
    const file = new File(["bytes"], "new.png", { type: "image/png" });
    const photos: DraftPhoto[] = [
      {
        kind: "file",
        clientId: "f-1",
        file,
        previewUrl: "blob:1",
        alt: "Baru",
      },
      { ...existing[1]!, alt: "Belakang v2" },
      {
        kind: "url",
        clientId: "u-1",
        url: "https://cdn.example.com/3.webp",
        alt: "Detail",
      },
    ];

    expect(isPhotosDirty(photos, ["img-1"])).toBe(true);
    const uploadedMap = new Map([["f-1", "img-uploaded"]]);
    const payload = buildBulkImagePayload(photos, uploadedMap, ["img-1"]);

    expect(payload).toEqual({
      createImages: [
        { url: "https://cdn.example.com/3.webp", alt: "Detail", position: 2 },
      ],
      updateImages: [
        { id: "img-uploaded", alt: "Baru", position: 0 },
        { id: "img-2", alt: "Belakang v2", position: 1 },
      ],
      deleteImageIds: ["img-1"],
    });
  });

  it("validates pre-order window boundaries and round-trips datetime-local values", () => {
    expect(validatePreorderWindow("", "")).toBeNull();
    expect(validatePreorderWindow("2026-12-01T08:00", "")).toBeNull();
    expect(
      validatePreorderWindow("2026-12-01T08:00", "2026-12-10T23:59"),
    ).toBeNull();
    expect(
      validatePreorderWindow("2026-12-10T10:00", "2026-12-10T10:00"),
    ).toContain("setelah");
    expect(
      validatePreorderWindow("2026-12-11T10:00", "2026-12-10T10:00"),
    ).toContain("setelah");

    const iso = fromDatetimeLocal("2026-12-05T14:30");
    expect(iso).not.toBeNull();
    expect(toDatetimeLocal(iso)).toBe("2026-12-05T14:30");
    expect(fromDatetimeLocal("")).toBeNull();
    expect(toDatetimeLocal(null)).toBe("");
  });
});
