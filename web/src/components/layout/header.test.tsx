import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { sessionKeys } from "../../lib/api/hooks/auth";
import type { useSession as sessionStore } from "../../lib/session/store";
import { Header } from "./header";

type Session = ReturnType<typeof sessionStore.getState>;
type SessionSnapshot = Pick<
  Session,
  "accessToken" | "refreshToken" | "restored"
>;

const { useSession } = vi.hoisted(() => ({
  useSession:
    vi.fn<(selector?: (state: SessionSnapshot) => unknown) => unknown>(),
}));

vi.mock("../../lib/session/store", () => ({ useSession }));
vi.mock("../../lib/api/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/api/hooks")>()),
  useCart: () => ({ data: { itemCount: 2 } }),
}));
vi.mock("./user-menu", () => ({
  UserMenu: () => <button aria-haspopup="menu">Akun uji</button>,
}));
vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    search,
    children,
  }: {
    to: string;
    search?: { returnTo?: string };
    children: ReactNode;
  }) => (
    <a
      href={
        search?.returnTo
          ? `${to}?returnTo=${encodeURIComponent(search.returnTo)}`
          : to
      }
    >
      {children}
    </a>
  ),
}));

const guest: SessionSnapshot = {
  accessToken: null,
  refreshToken: null,
  restored: true,
};
const active: SessionSnapshot = {
  accessToken: "access",
  refreshToken: "refresh",
  restored: true,
};

function renderHeader(session: SessionSnapshot, role?: string) {
  useSession.mockImplementation((selector) =>
    selector ? selector(session) : session,
  );
  const queryClient = new QueryClient();
  if (role) {
    queryClient.setQueryData(sessionKeys.me, { name: "Akun uji", role });
  }

  return renderToStaticMarkup(
    <QueryClientProvider client={queryClient}>
      <Header />
    </QueryClientProvider>,
  );
}

function expectLoading(markup: string): void {
  expect(markup).toContain('role="status"');
  expect(markup).toContain("Memuat akun");
  expect(markup).not.toContain('href="/login');
  expect(markup).not.toContain('aria-haspopup="menu"');
}

describe.each(["customer", "admin", "super_admin"])("%s", (role) => {
  it("shows Masuk after local logout with a cached profile", () => {
    const markup = renderHeader(guest, role);
    expect(markup).toContain('href="/login?returnTo=%2F"');
    expect(markup).not.toContain('aria-haspopup="menu"');
    expect(markup).not.toContain('role="status"');
  });

  it("keeps the profile menu for an active session", () => {
    const markup = renderHeader(active, role);
    expect(markup.match(/aria-haspopup="menu"/g)).toHaveLength(1);
    expect(markup).not.toContain('href="/login');
    expect(markup).not.toContain('role="status"');
  });

  it("waits for session restore even with a cached profile", () => {
    expectLoading(
      renderHeader({ ...active, accessToken: null, restored: false }, role),
    );
  });
});

it("waits for boot without tokens", () => {
  expectLoading(renderHeader({ ...guest, restored: false }));
});

it("waits for the initial profile and preserves the cart", () => {
  const markup = renderHeader(active);
  expectLoading(markup);
  expect(markup).toMatch(
    /<a href="\/cart"><span[^>]*>Keranjang<\/span><span[^>]*>2<\/span><\/a>/,
  );
});

it("shows Masuk for a settled guest with no profile", () => {
  const markup = renderHeader(guest);
  expect(markup).toContain('href="/login?returnTo=%2F"');
  expect(markup).not.toContain('role="status"');
  expect(markup).not.toContain('aria-haspopup="menu"');
});

it("keeps the existing fallback after a transient refresh failure", () => {
  const markup = renderHeader({ ...active, accessToken: null });
  expect(markup).toContain('href="/login?returnTo=%2F"');
  expect(markup).not.toContain('role="status"');
  expect(markup).not.toContain('aria-haspopup="menu"');
});
