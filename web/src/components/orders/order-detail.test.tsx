import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OrderDetail } from "./order-detail";
import { useOrder } from "../../lib/api/hooks";

vi.mock("../../lib/api/hooks", () => ({
  useOrder: vi.fn(),
  useStoreStatus: () => ({ data: null }),
  useUploadReceipt: () => ({
    mutate: vi.fn(),
    reset: vi.fn(),
    isPending: false,
    isError: false,
  }),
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
  receiptUploadedAt: null,
  paidAt: null,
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

  it("shows the receipt picker prompt when no receipt has been uploaded yet", () => {
    vi.mocked(useOrder).mockReturnValue({
      data: {
        ...BASE_ORDER,
        paymentInstructions: null,
        receiptUrl: null,
        receiptUploadedAt: null,
      },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as never);

    const markup = renderToStaticMarkup(<OrderDetail id="order-1" />);
    expect(markup).toContain("Belum diunggah");
    expect(markup).toContain("Pilih bukti pembayaran");
    expect(markup).not.toContain("Menunggu verifikasi admin");
  });

  it("shows waiting-for-admin verification status once a receipt is uploaded", () => {
    vi.mocked(useOrder).mockReturnValue({
      data: {
        ...BASE_ORDER,
        paymentInstructions: null,
        receiptUrl: "http://localhost:3000/uploads/receipts/bukti.png",
        receiptUploadedAt: "2026-12-06T10:00:00.000Z",
      },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as never);

    const markup = renderToStaticMarkup(<OrderDetail id="order-1" />);
    expect(markup).toContain("Menunggu verifikasi admin");
    expect(markup).toContain("Bukti pembayaran sudah terkirim ke admin");
    expect(markup).toContain("Ganti bukti pembayaran");
  });

  it("shows admin confirmation banner once payment is confirmed", () => {
    vi.mocked(useOrder).mockReturnValue({
      data: {
        ...BASE_ORDER,
        status: "paid",
        paymentInstructions: null,
        receiptUrl: "http://localhost:3000/uploads/receipts/bukti.png",
        paidAt: "2026-12-06T10:30:00.000Z",
        pickupCode: "A3F9K2",
      },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as never);

    const markup = renderToStaticMarkup(<OrderDetail id="order-1" />);
    expect(markup).toContain("Pembayaran diterima admin");
    expect(markup).toContain("A3F9K2");
    expect(markup).not.toContain("Ganti bukti pembayaran");
  });

  it("hides pickup code and shows refund notice when a paid order is cancelled", () => {
    vi.mocked(useOrder).mockReturnValue({
      data: {
        ...BASE_ORDER,
        status: "cancelled",
        paymentInstructions: null,
        paidAt: "2026-12-06T10:30:00.000Z",
        cancelledReason: "Barang rusak saat dikemas",
        pickupCode: "A3F9K2",
      },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as never);

    const markup = renderToStaticMarkup(<OrderDetail id="order-1" />);
    expect(markup).toContain("Barang rusak saat dikemas");
    expect(markup).toContain("pengembalian dana");
    expect(markup).not.toContain("Kode ambil di counter");
    expect(markup).not.toContain("A3F9K2");
  });
});
