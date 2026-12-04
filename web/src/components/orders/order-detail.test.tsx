import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OrderDetail } from "./order-detail";
import { useOrder } from "../../lib/api/hooks";

vi.mock("../../lib/api/hooks", () => ({
  useOrder: vi.fn(),
  useStoreStatus: () => ({ data: null }),
  useUploadReceipt: () => ({ mutate: vi.fn(), isPending: false }),
  useCancelOrder: () => ({ mutate: vi.fn(), isPending: false }),
}));

vi.mock("../ui/Toasts", () => ({
  useToasts: () => ({ push: vi.fn() }),
}));

const BASE_ORDER = {
  id: "order-1",
  orderNumber: "INV-202612-0001",
  status: "pending_payment",
  shippingMethod: "pickup",
  paymentMethod: "manual",
  subtotal: 150000,
  discountAmount: 0,
  shippingFee: 0,
  gatewayFee: 0,
  total: 150000,
  items: [
    {
      productName: "Workshirt",
      productSlug: "workshirt",
      variantSku: "WS-L",
      size: "L",
      color: "Hitam",
      model: "Male",
      unitPrice: 150000,
      quantity: 1,
      lineTotal: 150000,
    },
  ],
  paymentAction: null,
  pickupCode: null,
  receiptUrl: null,
};

afterEach(() => vi.restoreAllMocks());

describe("OrderDetail payment instructions", () => {
  it("shows QRIS and hides the missing-bank notice when only QRIS is configured", () => {
    vi.mocked(useOrder).mockReturnValue({
      data: {
        ...BASE_ORDER,
        paymentInstructions: {
          qrisImageUrl: "http://localhost:3000/uploads/settings/qris-1.png",
        },
      },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as never);

    const markup = renderToStaticMarkup(<OrderDetail id="order-1" />);
    expect(markup).toContain("Scan QRIS");
    expect(markup).toContain("/uploads/settings/qris-1.png");
    expect(markup).toContain("Buka gambar QRIS");
    expect(markup).not.toContain('target="_blank"');
    expect(markup).not.toContain("Rekening toko belum tersedia");
  });

  it("shows bank details and hides the missing-bank notice when only bank is configured", () => {
    vi.mocked(useOrder).mockReturnValue({
      data: {
        ...BASE_ORDER,
        paymentInstructions: {
          bankName: "BCA",
          accountNumber: "8212345678",
          accountName: "FT UNESA Store",
        },
      },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as never);

    const markup = renderToStaticMarkup(<OrderDetail id="order-1" />);
    expect(markup).toContain("BCA");
    expect(markup).toContain("8212345678");
    expect(markup).not.toContain("Scan QRIS");
    expect(markup).not.toContain("Rekening toko belum tersedia");
  });

  it("shows both bank details and QRIS when both are configured", () => {
    vi.mocked(useOrder).mockReturnValue({
      data: {
        ...BASE_ORDER,
        paymentInstructions: {
          bankName: "BCA",
          accountNumber: "8212345678",
          accountName: "FT UNESA Store",
          qrisImageUrl: "http://localhost:3000/uploads/settings/qris-1.png",
        },
      },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as never);

    const markup = renderToStaticMarkup(<OrderDetail id="order-1" />);
    expect(markup).toContain("BCA");
    expect(markup).toContain("Scan QRIS");
    expect(markup).not.toContain("Rekening toko belum tersedia");
  });

  it("shows the missing-bank notice only when neither QRIS nor bank details exist", () => {
    vi.mocked(useOrder).mockReturnValue({
      data: {
        ...BASE_ORDER,
        paymentInstructions: null,
      },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as never);

    const markup = renderToStaticMarkup(<OrderDetail id="order-1" />);
    expect(markup).toContain("Rekening toko belum tersedia");
    expect(markup).not.toContain("Scan QRIS");
  });
});
