import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import type { useSession as sessionStore } from "../session/store";
import { AdminGate } from "./AdminGate";

type GateSession = Pick<
  ReturnType<typeof sessionStore.getState>,
  "accessToken" | "refreshToken" | "restored"
>;

const { useMe, useSession } = vi.hoisted(() => ({
  useMe: vi.fn<
    (enabled: boolean) => {
      data: { role: string } | undefined;
      isLoading: boolean;
    }
  >(),
  useSession: vi.fn<() => GateSession>(),
}));

vi.mock("../api/hooks", () => ({ useMe }));
vi.mock("../session/store", () => ({ useSession }));

const ready: GateSession = {
  refreshToken: "refresh",
  accessToken: "access",
  restored: true,
};
const restoring: GateSession = { ...ready, accessToken: null, restored: false };

function renderGate(
  role: string | undefined,
  isLoading = false,
  session = ready,
): string {
  useSession.mockReturnValue(session);
  useMe.mockReturnValue({
    data: role === undefined ? undefined : { role },
    isLoading,
  });
  return renderToStaticMarkup(
    <AdminGate>
      <h1>Dasbor Toko</h1>
    </AdminGate>,
  );
}

it.each(["admin", "super_admin"])("renders the dashboard for %s", (role) => {
  const html = renderGate(role);
  expect(html).toContain("Dasbor Toko");
  expect(html).not.toContain("Area khusus pengelola");
});

it.each(["customer", "unknown", undefined])("denies access for %s", (role) => {
  const html = renderGate(role);
  expect(html).toContain("Area khusus pengelola");
  expect(html).not.toContain("Dasbor Toko");
});

function expectLoading(html: string) {
  expect(html).toContain("animate-pulse");
  expect(html).not.toContain("Area khusus pengelola");
  expect(html).not.toContain("Dasbor Toko");
}

it("waits for the current user", () => {
  expectLoading(renderGate(undefined, true));
});

it.each(["admin", "super_admin"])("opens for %s after both stages", (role) => {
  expectLoading(renderGate(undefined, false, restoring));
  expectLoading(renderGate(undefined, true, ready));
  const html = renderGate(role, false, ready);
  expect(html).toContain("Dasbor Toko");
  expect(html).not.toContain("Area khusus pengelola");
  expect(html).not.toContain("animate-pulse");
});

it("loading wins over a cached admin role during restore", () => {
  expectLoading(renderGate("admin", false, restoring));
});

it.each([
  {
    name: "transient refresh failure",
    role: undefined,
    refreshToken: "refresh",
  },
  {
    name: "unauthorized refresh after route entry",
    role: "admin",
    refreshToken: null,
  },
  {
    name: "transient refresh failure with cached admin",
    role: "admin",
    refreshToken: "refresh",
  },
])("stops loading and denies access after $name", ({ role, refreshToken }) => {
  const html = renderGate(role, false, {
    refreshToken,
    accessToken: null,
    restored: true,
  });
  expect(html).not.toContain("animate-pulse");
  expect(html).not.toContain("Dasbor Toko");
  expect(html).toContain("Area khusus pengelola");
});
