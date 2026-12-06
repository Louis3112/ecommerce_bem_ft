import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { OneShot } from "../../components/landing/OneShot";
import type { ProductSummary } from "../../components/landing/products";
import { Footer } from "../../components/layout/footer";
import type { useSession as sessionStore } from "../session/store";

type Session = ReturnType<typeof sessionStore.getState>;
type SessionSnapshot = Pick<
  Session,
  "accessToken" | "refreshToken" | "restored"
>;

const { useSession, useReducedMotion, useStoreStatus } = vi.hoisted(() => ({
  useSession:
    vi.fn<(selector: (state: SessionSnapshot) => boolean) => boolean>(),
  useReducedMotion: vi.fn<() => boolean>(),
  useStoreStatus: vi.fn<
    () => {
      data: {
        pickupLocation?: string | null;
        pickupHours?: string | null;
      } | null;
    }
  >(() => ({ data: null })),
}));

const product: ProductSummary = {
  id: "product-1",
  slug: "kaos-uji",
  name: "Kaos Uji",
  position: 0,
  priceFrom: 65_000,
  inStock: true,
  saleType: "ready_stock",
  preorderOpen: false,
};

vi.mock("../session/store", () => ({ useSession }));
vi.mock("../api/hooks", () => ({
  useProducts: () => ({ data: [product], isLoading: false }),
  useStoreStatus,
}));
vi.mock("../../components/landing/useMedia", () => ({
  useIsMobile: () => false,
  useReducedMotion,
}));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => (
    <a href={to}>{children}</a>
  ),
}));

const guest: SessionSnapshot = {
  accessToken: null,
  refreshToken: null,
  restored: true,
};
const cases: [string, SessionSnapshot, number, number][] = [
  ["guest", guest, 2, 1],
  [
    "active",
    { ...guest, accessToken: "access", refreshToken: "refresh" },
    0,
    0,
  ],
  ["restoring", { ...guest, refreshToken: "refresh", restored: false }, 0, 0],
  ["indeterminate", { ...guest, refreshToken: "refresh" }, 0, 0],
];

function anchorsTo(markup: string, href: string): number {
  return markup.split(`<a href="${href}"`).length - 1;
}

describe.each(cases)("%s session", (_name, snapshot, desktop, fallback) => {
  function mockSession() {
    useSession.mockImplementation((selector) => selector(snapshot));
  }

  it.each([
    ["desktop", false, desktop],
    ["static", true, fallback],
  ] as const)(
    "shows the expected %s landing links",
    (_variant, reduced, count) => {
      mockSession();
      useReducedMotion.mockReturnValue(reduced);

      const markup = renderToStaticMarkup(<OneShot />);

      expect(anchorsTo(markup, "/katalog")).toBeGreaterThan(0);
      expect(anchorsTo(markup, "/register")).toBe(count);
    },
  );

  it("shows the expected footer account links and preserves support", () => {
    mockSession();
    useStoreStatus.mockReturnValue({ data: null });
    const markup = renderToStaticMarkup(<Footer />);

    expect(markup).toContain('href="mailto:ft@unesa.ac.id"');
    expect(markup).toContain("Kampus 1 Ketintang, Surabaya 60231");
    expect(markup).toContain("Senin–Jumat 09.00–16.00");
    expect(anchorsTo(markup, "/login")).toBe(fallback);
    expect(anchorsTo(markup, "/register")).toBe(fallback);
  });
});

describe("Footer store status", () => {
  it("renders admin-configured pickup location and hours when set", () => {
    useSession.mockImplementation((selector) => selector(guest));
    useStoreStatus.mockReturnValue({
      data: {
        pickupLocation: "Gedung A1 Fakultas Teknik UNESA",
        pickupHours: "Senin–Sabtu 08.00–17.00 WIB",
      },
    });

    const markup = renderToStaticMarkup(<Footer />);

    expect(markup).toContain("Gedung A1 Fakultas Teknik UNESA");
    expect(markup).toContain("Senin–Sabtu 08.00–17.00 WIB");
    expect(markup).not.toContain("Kampus 1 Ketintang, Surabaya 60231");
  });
});
