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

describe.each(["customer", "admin", "super_admin"])("%s", (role) => {
  it("shows Masuk after local logout with a cached profile", () => {
    const markup = renderHeader(guest, role);
    expect(markup).toContain('href="/login?returnTo=%2F"');
    expect(markup).not.toContain('aria-haspopup="menu"');
  });

  it("keeps the profile menu for an active session", () => {
    const markup = renderHeader(active, role);
    expect(markup.match(/aria-haspopup="menu"/g)).toHaveLength(1);
    expect(markup).not.toContain('href="/login');
  });
});

it("does not use a cached profile with only a refresh token", () => {
  const markup = renderHeader(
    { ...active, accessToken: null, restored: false },
    "customer",
  );
  expect(markup).not.toContain('aria-haspopup="menu"');
  expect(markup).toContain('href="/login?returnTo=%2F"');
});

it("preserves the fallback and cart when the profile is unavailable", () => {
  const markup = renderHeader(active);
  expect(markup).toContain('href="/login?returnTo=%2F"');
  expect(markup).toMatch(
    /<a href="\/cart"><span[^>]*>Keranjang<\/span><span[^>]*>2<\/span><\/a>/,
  );
});
