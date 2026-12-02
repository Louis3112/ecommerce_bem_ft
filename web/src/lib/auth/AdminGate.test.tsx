import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { AdminGate } from "./AdminGate";

const { useMe } = vi.hoisted(() => ({
  useMe: vi.fn<
    (enabled: boolean) => {
      data: { role: string } | undefined;
      isLoading: boolean;
    }
  >(),
}));

vi.mock("../api/hooks", () => ({ useMe }));

function renderGate(role: string | undefined, isLoading = false): string {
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

it("waits for the current user", () => {
  const html = renderGate(undefined, true);
  expect(html).not.toContain("Dasbor Toko");
  expect(html).not.toContain("Area khusus pengelola");
});
